'use strict';

/*
 * TAMPILAN
 * Kelas Aplikasi menghubungkan halaman (daftar, peta, dialog) dengan
 * LaporanRepository. Aturan status, prioritas, dan instansi ada di model.
 */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const tombolAksi = s => $('[data-act="' + s + '"]');
const KATEGORI = Object.keys(WARNA_KATEGORI);

const tanggal = t => new Date(t).toLocaleString('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

function waktuLalu(t) {
  const n = Math.max(0, Math.floor((Date.now() - t) / 60000));
  if (n < 1) return 'Baru saja';
  if (n < 60) return n + ' mnt lalu';
  if (n < 1440) return Math.floor(n / 60) + ' jam lalu';
  if (n < 10080) return Math.floor(n / 1440) + ' hari lalu';
  return new Date(t).toLocaleString('id-ID', { month: 'short', day: 'numeric' });
}

class Aplikasi {
  #repo;
  #peta;
  #pemilih = null;          // peta kecil di formulir
  #terlihat = [];
  #saring = { kategori: '', status: '', urutan: 'Terbaru', periode: 0, contoh: true, wilayah: '' };
  #punyaSaya = false;
  #petugas = false;
  #menuAktif = null;
  #detailId = null;
  #timerToast;
  #timerCari;

  constructor(repo) {
    this.#repo = repo;
    this.modal = $('#modal');
    this.drop = $('#dropdown');
    this.feed = $('#feed');
    this.query = $('#query');
    this.main = $('main');
    this.mobile = matchMedia('(max-width:640px)');
    this.#saring.contoh = localStorage.getItem('laporkita.contoh') !== 'off';
    this.#petugas = localStorage.getItem('laporkita.petugas') === 'on';

    for (const i of $$('[data-ico]')) i.outerHTML = icon(i.dataset.ico);
    $('#webfont').media = 'all';
    this.#peta = new CityMap($('#map'));
    $('.profile').classList.toggle('admin', this.#petugas);

    this.#pasangEvent();
    this.#tampilPeta(false);
    this.tampilkan(true, true);
  }

  // ================= daftar & peta =================
  tampilkan(gulirKeAtas = true, pasPeta = false) {
    const { status, kategori, urutan, periode, contoh, wilayah } = this.#saring;
    const kata = this.query.value;
    const semua = this.#repo.semua();

    this.#terlihat = semua.filter(r =>
      (!this.#punyaSaya || r.milikSaya) &&
      (contoh || !r.isContoh) &&
      (!wilayah || r.wilayah === wilayah) &&
      (!kategori || r.kategori === kategori) &&
      (status === '' || String(r.status) === status) &&
      (!periode || Date.now() - r.dibuat <= periode * 86400000) &&
      r.cocok(kata)
    );
    this.#terlihat.sort((a, b) => b.dibuat - a.dibuat);
    if (urutan === 'Terlama') this.#terlihat.reverse();
    if (urutan === 'Terpopuler') this.#terlihat.sort((a, b) => b.dukungan - a.dukungan);

    const v = this.#terlihat;
    $('h1').textContent = this.#punyaSaya ? 'Laporan Saya' : 'Laporan Warga';
    $('nav [data-act=mine]').classList.toggle('active', this.#punyaSaya);
    $('nav [data-act=all]').classList.toggle('active', !this.#punyaSaya);
    $('#count').textContent = v.length + (v.length && v.every(r => r.isContoh) ? ' contoh' : '');
    $('.sort span').textContent = urutan;

    for (const [nama, label] of [['category', kategori ? WARNA_KATEGORI[kategori][0] : 'Kategori'], ['status', STATUS[status] || 'Status']]) {
      const b = tombolAksi(nama);
      b.querySelector('span').textContent = label;
      b.classList.toggle('on', (nama === 'category' ? kategori : status) !== '');
      b.title = label;
    }
    tombolAksi('filter').classList.toggle('on', !!periode || !contoh);

    const namaWilayah = wilayah || (kata || this.#punyaSaya || v.some(r => !r.isContoh) ? 'Semua wilayah' : 'Bandar Lampung');
    $('.city span').textContent = namaWilayah.split(',')[0];
    $('.sample').textContent = v.some(r => r.isContoh) ? (v.every(r => r.isContoh) ? 'Data contoh' : 'Termasuk data contoh') : '';
    $('.legend').innerHTML = KATEGORI.map(k =>
      '<button data-cat="' + k + '" aria-pressed="' + (k === kategori) + '" class="' + (kategori === k ? 'on' : kategori ? 'dim' : '') + '">' +
      '<span class="dot" style="--color:' + WARNA_KATEGORI[k][1] + '"></span>' + WARNA_KATEGORI[k][0] + '</button>').join('');

    const posisi = this.feed.scrollTop;
    this.feed.innerHTML = v.length ? v.map(r => this.#kartu(r)).join('') : this.#kosong(semua);
    this.feed.scrollTop = gulirKeAtas ? 0 : posisi;
    this.#peta.update(v);
    if (pasPeta) this.#pasPeta();
  }

  #kosong(semua) {
    const belumPunya = this.#punyaSaya && !semua.some(r => r.milikSaya);
    const belumAda = !semua.some(r => this.#saring.contoh || !r.isContoh);
    return '<div class="empty">' + icon(belumPunya || belumAda ? 'file' : 'search', 38) +
      '<h3>' + (belumPunya ? 'Belum ada laporan Anda' : belumAda ? 'Belum ada laporan warga' : 'Laporan tidak ditemukan') + '</h3>' +
      (belumPunya ? 'Laporan yang dikirim dari browser ini akan muncul di sini.' : belumAda ? 'Laporkan masalah pertama di lingkungan Anda.' : 'Coba kata kunci lain atau atur ulang filter.') + '<br>' +
      (belumPunya || belumAda
        ? '<button class="primary" data-act="new">' + icon('plus') + 'Buat Laporan</button>'
        : '<button class="secondary" data-act="reset">Atur ulang filter</button>') + '</div>';
  }

  #labelKategori(k) {
    return '<span class="cat" style="--tone:' + WARNA_KATEGORI[k][2] + '">' + icon(k, 16, 2.2) + WARNA_KATEGORI[k][0] + '</span>';
  }

  #lencanaStatus(i) {
    return '<span class="badge s' + i + '">' + STATUS[i] + '</span>';
  }

  #gambar(r) {
    if (r.isContoh) {
      return '<div role="img" aria-label="Ilustrasi ' + r.label + '" class="photo sprite" style="--pos:' + (r.contoh % 3) * 50 + '% ' + Math.floor(r.contoh / 3) * 100 + '%"></div>';
    }
    if (r.foto) return '<img class="photo" loading="lazy" alt="Foto laporan" src="' + r.foto + '">';
    return '<div class="photo" style="--tone:' + WARNA_KATEGORI[r.kategori][1] + '">' + icon(r.kategori, 37) + '</div>';
  }

  #kartu(r) {
    const tandaContoh = r.isContoh && this.#terlihat.some(x => !x.isContoh) ? '<span>Contoh</span>' : '';
    return '<article class="report" data-id="' + r.id + '">' +
      '<div class="wrapimg">' + this.#gambar(r) + tandaContoh + '</div>' +
      '<div class="copy"><div class="info">' + this.#labelKategori(r.kategori) +
      '<time title="' + tanggal(r.dibuat) + '">' + waktuLalu(r.dibuat) + '</time></div>' +
      '<button class="title">' + esc(r.judul) + '</button>' +
      '<span class="place">' + icon('pin', 15) + '<span class="one">' + esc(r.wilayah) + '</span></span>' +
      '<div class="meta">' + this.#lencanaStatus(r.status) + '<div class="line">' +
      '<button data-act="vote" class="mini ' + (r.didukung ? 'voted' : '') + '" aria-label="' + (r.didukung ? 'Batalkan dukungan' : 'Dukung laporan') + '" aria-pressed="' + r.didukung + '">' + icon('like', 16) + r.dukungan + '</button>' +
      '<button class="mini" data-act="comments" aria-label="Lihat ' + r.komentar.length + ' komentar">' + icon('chat', 16) + r.komentar.length + '</button>' +
      '</div></div></div></article>';
  }

  #pasPeta() {
    const peta = this.#peta, v = this.#terlihat;
    if (!peta.el.clientWidth) return;
    if (!v.length) { peta.go(); return; }
    if (v.length === 1) { peta.go([v[0].lat, v[0].lng], 15); return; }
    if (v.every(r => Math.abs(r.lat - HOME[0]) < .057 && Math.abs(r.lng - HOME[1]) < .072) && !this.#saring.wilayah && !this.#punyaSaya && !this.query.value) {
      peta.go(); return;
    }
    const lats = v.map(r => r.lat), lngs = v.map(r => r.lng);
    const a = Math.min(...lats), b = Math.max(...lats), c = Math.min(...lngs), d = Math.max(...lngs);
    const zoom = Math.log2(360 / 256 * Math.min((peta.el.clientWidth - 90) / Math.max(.005, d - c), (peta.el.clientHeight - 180) / Math.max(.005, b - a)));
    peta.go([(a + b) / 2, (c + d) / 2], Math.min(15, zoom));
  }

  #aturUlangSaring() {
    Object.assign(this.#saring, { kategori: '', status: '', periode: 0, wilayah: '', urutan: 'Terbaru' });
    this.query.value = '';
  }

  #tampilPeta(on) {
    this.main.classList.toggle('showmap', on);
    tombolAksi('switch').innerHTML = on ? icon('list', 18) + 'Lihat Daftar' : icon('map', 18) + 'Lihat Peta';
    if (on) this.#pasPeta();
  }

  #perluas(on) {
    this.main.classList.toggle('expanded', on);
    const b = tombolAksi('expand');
    b.innerHTML = icon(on ? 'shrink' : 'expand');
    const teks = on ? 'Tampilkan daftar' : 'Perluas peta';
    b.title = teks;
    b.setAttribute('aria-label', teks);
  }

  #beranda(punyaSaya = false) {
    this.#punyaSaya = punyaSaya;
    this.#aturUlangSaring();
    this.#perluas(false);
    this.#tampilPeta(false);
    this.tampilkan(true, true);
  }

  // ================= menu tarik-turun =================
  #tutupMenu() {
    if (this.#menuAktif) this.#menuAktif.setAttribute('aria-expanded', 'false');
    this.#menuAktif = null;
    this.drop.hidden = true;
  }

  #menu(jangkar, judul, opsi, pilihan, jalankan) {
    this.#menuAktif = jangkar;
    jangkar.setAttribute('aria-expanded', 'true');
    this.drop.innerHTML = (judul ? '<b>' + judul + '</b>' : '') + opsi.map(([id, label, ico], i) =>
      '<button data-key="' + i + '" class="' + (pilihan === id ? 'chosen' : '') + '">' + (ico ? icon(ico, 17) : '') + esc(label) + (pilihan === id ? icon('check', 17) : '') + '</button>').join('');
    this.drop.hidden = false;
    const rect = jangkar.getBoundingClientRect(), w = this.drop.offsetWidth, h = this.drop.offsetHeight;
    this.drop.style.left = Math.max(8, Math.min(innerWidth - w - 10, rect.left)) + 'px';
    this.drop.style.top = Math.max(6, Math.min(innerHeight - h - 8, rect.bottom + 7)) + 'px';
    this.drop.onclick = ev => {
      const b = ev.target.closest('[data-key]');
      if (!b) return;
      this.#tutupMenu();
      jangkar.focus({ preventScroll: true });
      try { jalankan(opsi[+b.dataset.key][0]); } catch (e) { this.toast(e.message); }
    };
  }

  #bukaMenu(k, b) {
    if (k === 'profile') {
      return this.#menu(b, this.#petugas ? 'Mode petugas' : 'Mode warga', [
        ['mine', 'Laporan Saya', 'file'],
        ['help', 'Panduan', 'help'],
        ['settings', 'Filter lainnya', 'filter'],
        ['petugas', this.#petugas ? 'Keluar mode petugas' : 'Masuk mode petugas', 'shield'],
        ['reset', 'Kembalikan data awal', 'layers'],
      ], null, v => {
        if (v === 'mine') this.#beranda(true);
        else if (v === 'help') this.#panduan();
        else if (v === 'settings') this.#dialogFilter();
        else if (v === 'reset') this.#dialogReset();
        else {
          this.#petugas = !this.#petugas;
          localStorage.setItem('laporkita.petugas', this.#petugas ? 'on' : 'off');
          $('.profile').classList.toggle('admin', this.#petugas);
          this.toast(this.#petugas ? 'Mode petugas aktif. Buka laporan untuk mengubah status.' : 'Anda keluar dari mode petugas.');
        }
      });
    }
    if (k === 'city') {
      const daftarWilayah = [...new Set(this.#repo.semua()
        .filter(r => (!this.#punyaSaya || r.milikSaya) && (this.#saring.contoh || !r.isContoh))
        .map(r => r.wilayah))].sort();
      return this.#menu(b, 'Pilih wilayah', [['', 'Semua wilayah', 'map'], ['@', 'Pusat Bandar Lampung', 'pin'], ...daftarWilayah.map(a => [a, a])], this.#saring.wilayah, v => {
        this.#saring.wilayah = v === '@' ? '' : v;
        this.tampilkan(true, true);
        if (v === '@') this.#peta.go();
      });
    }
    if (k === 'layers') {
      return this.#menu(b, 'Tampilan peta', [['normal', 'Berwarna', 'layers'], ['mono', 'Monokrom', 'map']],
        this.#peta.el.classList.contains('mono') ? 'mono' : 'normal', v => this.#peta.el.classList.toggle('mono', v === 'mono'));
    }
    const opsi = {
      category: [['', 'Semua Kategori', 'grid'], ...KATEGORI.map(x => [x, WARNA_KATEGORI[x][0], x])],
      status: [['', 'Semua Status'], ...STATUS.map((s, i) => [String(i), s])],
      sort: ['Terbaru', 'Terlama', 'Terpopuler'].map(x => [x, x]),
    }[k];
    const kunci = { category: 'kategori', status: 'status', sort: 'urutan' }[k];
    this.#menu(b, '', opsi, this.#saring[kunci], val => {
      this.#saring[kunci] = val;
      this.tampilkan(true, k !== 'sort');
    });
  }

  // ================= dialog =================
  #bersihkanDialog() {
    if (this.#pemilih) this.#pemilih.destroy();
    this.#pemilih = null;
    this.#detailId = null;
    const t = $('#toast');
    if (t && this.modal.contains(t)) { document.body.append(t); t.hidden = true; }
  }

  #dialog(judul, isi, kaki = '', besar = false) {
    this.#bersihkanDialog();
    this.#tutupMenu();
    this.modal.classList.toggle('large', besar);
    this.modal.innerHTML = '<div class="details-head"><h2 id="dialogtitle">' + judul + '</h2><button data-act="close" class="x" aria-label="Tutup">' + icon('close') + '</button></div>' +
      '<div class="dbody">' + isi + '</div>' + (kaki ? '<div class="dialog-footer">' + kaki + '</div>' : '');
    if (!this.modal.open) this.modal.showModal();
    $('.dbody').scrollTop = 0;
  }

  #tombolKirim(teks, id = 'form') {
    return '<button class="secondary" data-act="close">Batal</button><button type="submit" class="primary" form="' + id + '">' + teks + '</button>';
  }

  #jaga(form, fn) {
    form.onsubmit = async e => {
      e.preventDefault();
      const tombol = $('[form="' + form.id + '"]') || form.querySelector('[type=submit]');
      if (tombol && tombol.disabled) return;
      if (tombol) tombol.disabled = true;
      try {
        await fn(new FormData(form));
      } catch (err) {
        const el = form.querySelector('.error');
        if (el) { el.textContent = err.message; el.scrollIntoView({ block: 'nearest' }); }
        else this.toast(err.message);
      } finally {
        if (tombol) tombol.disabled = false;
      }
    };
  }

  toast(teks) {
    const el = $('#toast');
    clearTimeout(this.#timerToast);
    if (this.modal.open) this.modal.append(el); else document.body.append(el);
    el.textContent = teks;
    el.hidden = false;
    this.#timerToast = setTimeout(() => (el.hidden = true), 3800);
  }

  #dialogFilter() {
    const opsiWaktu = [[0, 'Semua waktu'], [1, '24 jam terakhir'], [7, '7 hari terakhir'], [30, '30 hari terakhir']]
      .map(([v, t]) => '<option value="' + v + '" ' + (+this.#saring.periode === v ? 'selected' : '') + '>' + t + '</option>').join('');
    this.#dialog('Filter lainnya',
      '<form id="form"><label class="field">Waktu laporan<select name="period">' + opsiWaktu + '</select></label>' +
      '<label class="checkrow"><input type="checkbox" name="examples" ' + (this.#saring.contoh ? 'checked' : '') + '>Tampilkan data contoh</label>' +
      '<p class="muted">Laporan contoh memakai lokasi dan foto ilustratif. Nonaktifkan untuk melihat hanya laporan yang dikirim warga.</p></form>',
      this.#tombolKirim('Terapkan'));
    this.#jaga($('#form'), fd => {
      this.#saring.periode = +fd.get('period');
      this.#saring.contoh = fd.has('examples');
      localStorage.setItem('laporkita.contoh', this.#saring.contoh ? 'on' : 'off');
      this.modal.close();
      this.tampilkan(true, true);
    });
  }

  #dialogReset() {
    this.#dialog('Kembalikan data awal',
      '<p>Semua laporan, dukungan, dan komentar yang tersimpan di browser ini akan dihapus, lalu data contoh dimuat ulang.</p>',
      '<button class="secondary" data-act="close">Batal</button><button class="primary" id="yakinReset">Hapus dan muat ulang</button>');
    $('#yakinReset').onclick = () => {
      this.#repo.reset();
      this.modal.close();
      this.#beranda();
      this.toast('Data contoh dimuat ulang.');
    };
  }

  #panduan() {
    this.#dialog('Panduan LaporKita', '<div class="help">' +
      '<h3>' + icon('map') + 'Temukan laporan</h3><p>Cari judul, lokasi, atau nomor laporan. Pilih penanda peta atau foto untuk melihat rinciannya. Jika masalahnya sama, beri dukungan atau tambahkan komentar.</p>' +
      '<h3>' + icon('plus') + 'Buat laporan</h3><p>Pilih kategori dan tulis kondisi yang terlihat. Tandai lokasi kejadian di peta atau isi koordinat. Foto bersifat opsional. Hindari menampilkan data pribadi.</p>' +
      '<h3>' + icon('building') + 'Diteruskan ke instansi</h3><p>Setiap kategori punya instansi tujuan: banjir ke BPBD, jalan rusak ke Dinas PU, sampah ke Dinas Lingkungan Hidup, fasilitas publik ke Dinas Perkim, dan rawan kecelakaan ke Dinas Perhubungan.</p>' +
      '<h3>' + icon('status') + 'Arti status</h3><p>Dilaporkan berarti laporan tersimpan. Diproses berarti petugas sedang menindaklanjuti. Selesai berarti petugas menandainya tuntas.</p>' +
      '<h3>' + icon('help') + 'Tentang data</h3><p>Data tersimpan di browser ini saja. Matikan data contoh lewat Filter lainnya untuk melihat laporan warga saja.</p>' +
      '</div>', '<button class="primary" data-act="close">Mengerti</button>');
  }

  #tombolDukung(r) {
    return '<button class="secondary ' + (r.didukung ? 'voted' : '') + '" data-act="dv" id="dv" aria-pressed="' + r.didukung + '">' + icon('like', 18) + (r.didukung ? 'Didukung' : 'Dukung') + ' (' + r.dukungan + ')</button>';
  }

  #detail(id, fokusKomentar = false) {
    const r = this.#repo.cari(id);
    if (!r) return;
    const prioritas = r.prioritas();
    this.#dialog('Detail laporan',
      (r.isContoh ? '<div class="notice">Data contoh dengan foto ilustrasi. Kejadian ini fiktif.</div>' : '') +
      '<div class="between">' + this.#labelKategori(r.kategori) + this.#lencanaStatus(r.status) + '</div>' +
      '<h2>' + esc(r.judul) + '</h2><p class="muted">' + r.id + ' · ' + tanggal(r.dibuat) + '</p>' +
      (r.isContoh || r.foto ? this.#gambar(r) : '') +
      '<p style="white-space:pre-line;margin-top:12px">' + esc(r.deskripsi) + '</p>' +
      '<h3>Lokasi kejadian</h3><p>' + esc(r.alamat) + ' · ' + esc(r.wilayah) + '</p><p class="muted">' + r.lat.toFixed(6) + ', ' + r.lng.toFixed(6) + '</p>' +
      '<h3>Tindak lanjut</h3><p>Diteruskan ke <b>' + r.instansi + '</b> · Prioritas <b>' + prioritas + '</b></p>' +
      '<div class="actions">' + this.#tombolDukung(r) + '<button class="secondary" data-act="see">' + icon('map', 18) + 'Lihat di peta</button></div>' +
      '<h3>Riwayat status</h3><div class="timeline">' + r.riwayat.map(h => '<div class="event">' + STATUS[h.status] + '<span class="muted">' + tanggal(h.waktu) + '</span></div>').join('') + '</div>' +
      (this.#petugas
        ? '<form id="update" class="adminbox"><label class="field">Ubah status<div class="line"><select name="status">' +
          STATUS.map((s, i) => '<option value="' + i + '" ' + (r.status === i ? 'selected' : '') + '>' + s + '</option>').join('') +
          '</select><button type="submit" class="primary">Simpan</button></div></label></form>'
        : '') +
      '<h3>Komentar (' + r.komentar.length + ')</h3><div class="comments">' +
      r.komentar.map(c => '<div><strong>' + esc(c.oleh) + '</strong><time>' + waktuLalu(c.waktu) + '</time><p>' + esc(c.pesan) + '</p></div>').join('') + '</div>' +
      '<form id="comment" class="line"><input class="input" name="msg" placeholder="Tulis komentar..." aria-label="Tulis komentar" maxlength="500" required><button type="submit" class="primary">Kirim</button></form>');
    this.#detailId = id;

    if (fokusKomentar) {
      $('#comment input').focus();
      $('.dbody').scrollTop = $('.dbody').scrollHeight;
    }
    this.#jaga($('#comment'), fd => {
      r.tambahKomentar(fd.get('msg'));
      this.#repo.simpan();
      this.tampilkan(false);
      this.#detail(id, true);
    });
    if (this.#petugas) {
      this.#jaga($('#update'), fd => {
        const berubah = r.ubahStatus(+fd.get('status'));
        this.#repo.simpan();
        this.tampilkan(false);
        this.#detail(id);
        this.toast(berubah ? 'Status disimpan.' : 'Status tidak berubah.');
      });
    }
  }

  #dukung(id) {
    const r = this.#repo.cari(id);
    if (!r) return;
    r.toggleDukungan();
    this.#repo.simpan();
    this.tampilkan(false);
    if (this.#detailId === id) {
      const b = $('#dv');
      if (b) b.outerHTML = this.#tombolDukung(r);
    }
  }

  // ================= formulir laporan baru =================
  #gps() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('GPS tidak tersedia. Pilih titik di peta.'));
      navigator.geolocation.getCurrentPosition(
        p => resolve([p.coords.latitude, p.coords.longitude]),
        () => reject(new Error('Lokasi tidak tersedia. Periksa izin GPS atau pilih titik di peta.')),
        { timeout: 12000, enableHighAccuracy: true });
    });
  }

  // Foto diperkecil agar muat di penyimpanan browser.
  async #kompres(file) {
    if (!file) return null;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      throw new Error('Pilih JPG, PNG, atau WebP hingga 10 MB.');
    }
    const bmp = await createImageBitmap(file).catch(() => { throw new Error('Foto tidak bisa dibaca. Pilih gambar lain.'); });
    const canvas = document.createElement('canvas');
    const s = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
    canvas.width = Math.max(1, Math.round(bmp.width * s));
    canvas.height = Math.max(1, Math.round(bmp.height * s));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return canvas.toDataURL('image/jpeg', .72);
  }

  #formulir() {
    const opsiKategori = KATEGORI.map(k => '<option value="' + k + '" ' + (this.#saring.kategori === k ? 'selected' : '') + '>' + WARNA_KATEGORI[k][0] + '</option>').join('');
    this.#dialog('Buat laporan', `<form id="form" novalidate>
      <label class="field">Kategori masalah<select name="kategori" required><option value="">Pilih kategori</option>${opsiKategori}</select></label>
      <label class="field">Judul laporan<input required name="judul" minlength="5" maxlength="90" placeholder="Contoh, jalan berlubang dekat pasar"></label>
      <label class="field">Deskripsi<textarea name="deskripsi" required minlength="10" maxlength="1500" rows="3" placeholder="Ceritakan kondisi, waktu kejadian, dan dampaknya."></textarea></label>
      <div class="fieldrow"><label class="field">Kecamatan dan kota<input name="wilayah" required minlength="3" maxlength="85" placeholder="Kedaton, Bandar Lampung"></label>
      <label class="field">Alamat atau patokan<input name="alamat" required minlength="5" maxlength="180" placeholder="Jl. Teuku Umar, dekat halte"></label></div>
      <div class="gpsline"><b>Titik kejadian</b><button type="button" id="loc">${icon('locate', 17)}Gunakan lokasi saya</button></div>
      <div class="picker"><div id="pick" class="map" tabindex="0" aria-label="Pilih titik kejadian, tekan Enter untuk menandai bagian tengah peta"></div>
      <div class="paired float"><button type="button" aria-label="Perbesar peta" data-act="pin">${icon('plus')}</button><button type="button" aria-label="Perkecil peta" data-act="pout">${icon('minus')}</button></div></div>
      <span class="muted" id="guidance">Klik lokasi kejadian di peta atau isi koordinat di bawah.</span>
      <div class="fieldrow coords"><label class="field">Lintang<input type="number" name="lat" min="-85" max="85" required step="any" placeholder="-5.410800"></label>
      <label class="field">Bujur<input name="lng" type="number" required min="-180" max="180" step="any" placeholder="105.263700"></label></div>
      <label class="dropzone">${icon('upload')}<input type="file" accept="image/jpeg,image/png,image/webp" id="upload"><img id="thumb" hidden alt="Pratinjau foto"><span id="uploadlabel">Tambahkan foto (opsional)<span class="muted">JPG, PNG, atau WebP hingga 10 MB</span></span></label>
      <button type="button" class="link" hidden id="rmphoto">Hapus foto</button>
      <p class="muted" style="margin-top:12px">Hindari mencantumkan data pribadi pada laporan, foto, dan komentar.</p><div class="error" role="alert"></div></form>`,
      this.#tombolKirim('Kirim Laporan'), true);

    const form = $('#form'), lat = form.elements.lat, lng = form.elements.lng, loc = $('#loc');
    const pm = this.#pemilih = new CityMap($('#pick'), p => {
      if (!pm.loaded) { $('#guidance').textContent = 'Peta jalan belum tersedia. Gunakan GPS atau isi koordinat.'; return; }
      pilih(p);
    });
    const pilih = pos => {
      if (this.#pemilih !== pm) return;
      lat.value = pos[0].toFixed(6);
      lng.value = pos[1].toFixed(6);
      pm.selected = pos;
      pm.position();
      $('#guidance').textContent = 'Titik dipilih. Periksa kembali koordinat sebelum mengirim.';
    };
    pm.go(this.#peta.center, Math.max(12, this.#peta.zoom));

    loc.onclick = async () => {
      loc.disabled = true;
      try { const p = await this.#gps(); if (this.#pemilih === pm) { pm.go(p, 16); pilih(p); } }
      catch (err) { if (this.#pemilih === pm) $('#guidance').textContent = err.message; }
      finally { loc.disabled = false; }
    };
    lat.onchange = lng.onchange = () => {
      if (lat.validity.valid && lng.validity.valid && lat.value && lng.value) {
        const p = [lat.valueAsNumber, lng.valueAsNumber];
        pm.go(p, Math.max(pm.zoom, 14));
        pilih(p);
      }
    };

    const upload = $('#upload'), thumb = $('#thumb'), hapus = $('#rmphoto'), kirim = $('[form=form]');
    let foto = null, antre = 0;
    const kosongkan = () => {
      ++antre; upload.value = ''; foto = null; hapus.hidden = thumb.hidden = true;
      $('#uploadlabel').innerHTML = 'Tambahkan foto (opsional)<span class="muted">JPG, PNG, atau WebP hingga 10 MB</span>';
      kirim.disabled = false;
    };
    hapus.onclick = kosongkan;
    upload.onchange = async () => {
      const i = ++antre;
      kirim.disabled = true;
      $('.error').textContent = '';
      try {
        const src = await this.#kompres(upload.files[0]);
        if (i !== antre || this.#pemilih !== pm) return;
        if (!src) { kosongkan(); return; }
        foto = src; thumb.src = src; thumb.hidden = hapus.hidden = false;
        $('#uploadlabel').textContent = 'Ganti foto';
      } catch (e) {
        if (this.#pemilih === pm) { kosongkan(); $('.error').textContent = e.message; }
      } finally {
        if (i === antre) kirim.disabled = false;
      }
    };

    this.#jaga(form, fd => {
      const data = Object.fromEntries(fd);
      for (const k of ['judul', 'deskripsi', 'wilayah', 'alamat']) data[k] = String(data[k] || '').trim();
      data.lat = data.lat === '' ? NaN : +data.lat;
      data.lng = data.lng === '' ? NaN : +data.lng;
      data.foto = foto;
      const salah = Laporan.periksa(data);
      if (salah) throw new Error(salah);

      const r = this.#repo.tambah(data);
      this.#dialog('Laporan tersimpan',
        '<div class="success">' + icon('status', 58) + '<h2>Terima kasih sudah melapor!</h2>' +
        '<p>Laporan Anda diteruskan ke <b>' + r.instansi + '</b> dengan prioritas <b>' + r.prioritas().toLowerCase() + '</b>. Simpan nomor ini untuk mengecek perkembangannya.</p>' +
        '<button id="copy" class="code">' + r.id + icon('copy', 17) + '</button></div>',
        '<button data-act="close" class="secondary">Tutup</button><button id="open" class="primary">Lihat Laporan</button>');
      $('#copy').onclick = async () => {
        try { await navigator.clipboard.writeText(r.id); this.toast('Nomor laporan disalin.'); }
        catch (e) { this.toast('Nomor laporan Anda ' + r.id); }
      };
      $('#open').onclick = () => this.#detail(r.id);
      this.#aturUlangSaring();
      this.#punyaSaya = true;
      this.#tampilPeta(false);
      this.#perluas(false);
      this.tampilkan(true, true);
    });
  }

  // ================= event =================
  #sorot(el, on) {
    const id = el.dataset.id;
    const penanda = el.classList.contains('marker');
    const lain = penanda ? $('.report[data-id="' + id + '"]') : $('.marker[data-id="' + id + '"]');
    if (lain) lain.classList.toggle(penanda ? 'highlight' : 'hot', on);
  }

  async #klik(e) {
    if (this.drop.contains(e.target)) return;
    const b = e.target.closest('[data-act]'), sama = b && b === this.#menuAktif;
    this.#tutupMenu();
    if (sama) return;
    const id = e.target.closest('[data-id]')?.dataset.id;
    const k = b?.dataset.act;

    if (['profile', 'city', 'layers', 'sort', 'category', 'status'].includes(k)) { this.#bukaMenu(k, b); return; }
    if (k === 'all') this.#beranda();
    else if (k === 'mine') this.#beranda(true);
    else if (k === 'help') this.#panduan();
    else if (k === 'new') this.#formulir();
    else if (k === 'close') this.modal.close();
    else if (k === 'switch') this.#tampilPeta(!this.main.classList.contains('showmap'));
    else if (k === 'expand') this.#perluas(!this.main.classList.contains('expanded'));
    else if (k === 'filter') this.#dialogFilter();
    else if (k === 'reset') { this.#aturUlangSaring(); this.tampilkan(true, true); }
    else if (k === 'gps') {
      b.disabled = true;
      try { const p = await this.#gps(); this.#peta.you = p; this.#peta.go(p, 15); $('.city span').textContent = 'Lokasi saya'; }
      finally { b.disabled = false; }
    }
    else if (k === 'in' || k === 'out') this.#peta.scale(k === 'in' ? 1 : -1);
    else if (k === 'pin' || k === 'pout') this.#pemilih?.scale(k === 'pin' ? 1 : -1);
    else if (k === 'see') {
      const r = this.#repo.cari(this.#detailId);
      this.modal.close();
      if (this.mobile.matches) this.#tampilPeta(true);
      if (!this.#terlihat.some(x => x.id === r.id)) {
        this.#punyaSaya = false; this.#aturUlangSaring(); this.#saring.contoh = true; this.tampilkan();
      }
      this.#peta.go([r.lat, r.lng], 16);
      $('.marker[data-id="' + r.id + '"]')?.focus({ preventScroll: true });
    }
    else if (k === 'vote' || k === 'dv') this.#dukung(id || this.#detailId);
    else if (id) this.#detail(id, k === 'comments');
    else if (e.target.closest('[data-cat]')) {
      const c = e.target.closest('[data-cat]').dataset.cat;
      this.#saring.kategori = this.#saring.kategori === c ? '' : c;
      this.tampilkan(true, true);
    }
  }

  #pasangEvent() {
    this.modal.addEventListener('close', () => { if (!this.modal.open) this.#bersihkanDialog(); });
    for (const nama of ['mouseover', 'mouseout']) {
      this.main.addEventListener(nama, e => {
        const el = e.target.closest('[data-id]');
        if (el && !el.contains(e.relatedTarget)) this.#sorot(el, nama === 'mouseover');
      });
    }
    document.addEventListener('click', ev => this.#klik(ev).catch(err => this.toast(err.message)));
    document.addEventListener('keydown', e => {
      if (this.modal.open) return;
      if (e.key === 'Escape') {
        if (this.#menuAktif) this.#tutupMenu();
        else if (this.main.classList.contains('expanded')) this.#perluas(false);
        else if (this.main.classList.contains('showmap')) this.#tampilPeta(false);
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && e.target !== this.query && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
        e.preventDefault(); this.#perluas(false); this.#tampilPeta(false); this.query.focus();
      }
    });
    this.query.addEventListener('input', () => {
      clearTimeout(this.#timerCari);
      this.#timerCari = setTimeout(() => this.tampilkan(true, true), 180);
    });
    this.mobile.addEventListener('change', () => {
      this.#perluas(false); this.#tampilPeta(false); requestAnimationFrame(() => this.#pasPeta());
    });
    window.addEventListener('resize', () => this.#tutupMenu());
  }
}

new Aplikasi(new LaporanRepository());
