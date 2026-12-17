'use strict';

/*
 * MODEL
 * Laporan adalah kelas abstrak. Setiap jenis masalah punya subkelas sendiri
 * yang menentukan label, instansi tujuan, dan bobot bahayanya (polimorfisme).
 * Status, riwayat, dukungan, dan komentar disimpan sebagai field privat (#)
 * sehingga hanya bisa diubah lewat method (enkapsulasi).
 */

const STATUS = ['Dilaporkan', 'Diproses', 'Selesai'];

class Komentar {
  constructor({ pesan, waktu = Date.now(), oleh = 'Warga' }) {
    this.pesan = pesan;
    this.waktu = waktu;
    this.oleh = oleh;
  }
}

class Laporan {
  #status;
  #riwayat;
  #dukungan;
  #didukung;
  #komentar;

  constructor(data) {
    if (new.target === Laporan) {
      throw new Error('Laporan bersifat abstrak. Gunakan subkelasnya, misalnya LaporanBanjir.');
    }
    this.id = data.id;
    this.judul = data.judul;
    this.deskripsi = data.deskripsi;
    this.wilayah = data.wilayah;
    this.alamat = data.alamat;
    this.lat = data.lat;
    this.lng = data.lng;
    this.foto = data.foto ?? null;        // data URL foto unggahan
    this.contoh = data.contoh ?? null;    // indeks foto ilustrasi untuk data contoh
    this.milikSaya = !!data.milikSaya;
    this.dibuat = data.dibuat ?? Date.now();
    this.#status = data.status ?? 0;
    this.#riwayat = data.riwayat ?? [{ status: 0, waktu: this.dibuat }];
    this.#dukungan = data.dukungan ?? 0;
    this.#didukung = !!data.didukung;
    this.#komentar = (data.komentar ?? []).map(k => new Komentar(k));
  }

  // ---- wajib di-override subkelas ----
  get kategori() { throw new Error('kategori belum didefinisikan'); }
  get label() { throw new Error('label belum didefinisikan'); }
  get instansi() { throw new Error('instansi belum didefinisikan'); }
  bobotBahaya() { return 0; }

  // ---- getter untuk field privat ----
  get status() { return this.#status; }
  get namaStatus() { return STATUS[this.#status]; }
  get dukungan() { return this.#dukungan + (this.#didukung ? 1 : 0); }
  get didukung() { return this.#didukung; }
  get riwayat() { return this.#riwayat.map(r => ({ ...r })); }
  get komentar() { return [...this.#komentar]; }
  get isContoh() { return this.contoh !== null; }

  // Prioritas = bobot bahaya jenis masalah + banyaknya warga yang mendukung.
  prioritas() {
    const skor = this.bobotBahaya() + Math.min(this.dukungan, 20) / 4;
    if (skor >= 10) return 'Tinggi';
    if (skor >= 6) return 'Sedang';
    return 'Rendah';
  }

  ubahStatus(baru) {
    if (!Number.isInteger(baru) || STATUS[baru] === undefined) throw new Error('Status tidak dikenal.');
    if (baru === this.#status) return false;
    this.#status = baru;
    this.#riwayat.push({ status: baru, waktu: Date.now() });
    return true;
  }

  toggleDukungan() {
    this.#didukung = !this.#didukung;
    return this.#didukung;
  }

  tambahKomentar(pesan) {
    pesan = String(pesan || '').trim();
    if (pesan.length < 1 || pesan.length > 500) throw new Error('Komentar 1 sampai 500 karakter.');
    const k = new Komentar({ pesan, oleh: 'Anda' });
    this.#komentar.push(k);
    return k;
  }

  cocok(kata) {
    const teks = [this.id, this.judul, this.wilayah, this.alamat, this.label].join(' ').toLowerCase();
    return teks.includes(kata.trim().toLowerCase().replace(/^#/, ''));
  }

  toJSON() {
    return {
      kategori: this.kategori, id: this.id, judul: this.judul, deskripsi: this.deskripsi,
      wilayah: this.wilayah, alamat: this.alamat, lat: this.lat, lng: this.lng,
      foto: this.foto, contoh: this.contoh, milikSaya: this.milikSaya, dibuat: this.dibuat,
      status: this.#status, riwayat: this.#riwayat, dukungan: this.#dukungan,
      didukung: this.#didukung, komentar: this.#komentar,
    };
  }

  // Validasi data formulir sebelum laporan dibuat.
  static periksa(d) {
    if (!JENIS_LAPORAN[d.kategori]) return 'Pilih kategori masalah.';
    if (!d.judul || d.judul.length < 5) return 'Judul minimal 5 karakter.';
    if (!d.deskripsi || d.deskripsi.length < 10) return 'Deskripsi minimal 10 karakter.';
    if (!d.wilayah || d.wilayah.length < 3) return 'Isi kecamatan dan kota.';
    if (!d.alamat || d.alamat.length < 5) return 'Isi alamat atau patokan, minimal 5 karakter.';
    if (!Number.isFinite(d.lat) || !Number.isFinite(d.lng) || Math.abs(d.lat) > 85 || Math.abs(d.lng) > 180) {
      return 'Pilih titik kejadian di peta atau isi koordinat.';
    }
    return null;
  }
}

class LaporanBanjir extends Laporan {
  get kategori() { return 'banjir'; }
  get label() { return 'Banjir'; }
  get instansi() { return 'BPBD Kota Bandar Lampung'; }
  bobotBahaya() { return 8; }
}

class LaporanJalanRusak extends Laporan {
  get kategori() { return 'jalan'; }
  get label() { return 'Jalan Rusak'; }
  get instansi() { return 'Dinas Pekerjaan Umum'; }
  bobotBahaya() { return 5; }
}

class LaporanSampah extends Laporan {
  get kategori() { return 'sampah'; }
  get label() { return 'Sampah'; }
  get instansi() { return 'Dinas Lingkungan Hidup'; }
  bobotBahaya() { return 3; }
}

class LaporanFasilitasPublik extends Laporan {
  get kategori() { return 'fasilitas'; }
  get label() { return 'Fasilitas Publik'; }
  get instansi() { return 'Dinas Perumahan dan Permukiman'; }
  bobotBahaya() { return 3; }
}

class LaporanRawanKecelakaan extends Laporan {
  get kategori() { return 'rawan'; }
  get label() { return 'Rawan Kecelakaan'; }
  get instansi() { return 'Dinas Perhubungan dan Satlantas'; }
  bobotBahaya() { return 8; }
}

// Factory: memilih subkelas yang tepat berdasarkan kategori.
const JENIS_LAPORAN = {
  banjir: LaporanBanjir,
  jalan: LaporanJalanRusak,
  sampah: LaporanSampah,
  fasilitas: LaporanFasilitasPublik,
  rawan: LaporanRawanKecelakaan,
};

function buatLaporan(data) {
  const Kelas = JENIS_LAPORAN[data.kategori];
  if (!Kelas) throw new Error('Kategori tidak dikenal: ' + data.kategori);
  return new Kelas(data);
}
