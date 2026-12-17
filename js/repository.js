'use strict';

/*
 * REPOSITORY
 * Menyimpan dan memuat laporan di localStorage browser,
 * jadi aplikasi tidak butuh server maupun database.
 */

class LaporanRepository {
  #kunci;
  #daftar = [];

  constructor(kunci = 'laporkita.v2') {
    this.#kunci = kunci;
    this.#muat();
  }

  #muat() {
    let data = null;
    try {
      data = JSON.parse(localStorage.getItem(this.#kunci));
    } catch (e) {
      data = null;
    }
    if (!Array.isArray(data)) data = contohLaporan();
    this.#daftar = data.map(buatLaporan);
    try { this.simpan(); } catch (e) { /* tetap jalan walau tidak bisa menyimpan */ }
  }

  simpan() {
    try {
      localStorage.setItem(this.#kunci, JSON.stringify(this.#daftar));
    } catch (e) {
      throw new Error('Penyimpanan browser penuh. Coba kirim tanpa foto atau hapus beberapa laporan.');
    }
  }

  semua() {
    return [...this.#daftar];
  }

  cari(id) {
    return this.#daftar.find(l => l.id === id);
  }

  tambah(data) {
    const laporan = buatLaporan({ ...data, id: this.#nomorBaru(), dibuat: Date.now(), milikSaya: true });
    this.#daftar.unshift(laporan);
    try {
      this.simpan();
    } catch (e) {
      this.#daftar.shift();
      throw e;
    }
    return laporan;
  }

  reset() {
    localStorage.removeItem(this.#kunci);
    this.#muat();
  }

  #nomorBaru() {
    const terbesar = this.#daftar.reduce((m, l) => Math.max(m, parseInt(l.id.slice(3), 10) || 0), 0);
    return 'LK-' + String(terbesar + 1).padStart(4, '0');
  }
}

// Data contoh fiktif, dipakai saat aplikasi pertama kali dibuka.
function contohLaporan() {
  const contoh = [
    // kategori, judul, kecamatan, alamat, lat, lng, umur (menit), status, dukungan, foto ilustrasi, deskripsi
    ['banjir', 'Banjir di Jl. ZA Pagar Alam', 'Rajabasa', 'Jl. ZA Pagar Alam, dekat pertigaan kampus', -5.3701, 105.2397, 12, 0, 24, 0, 'Air menggenangi jalan dan halaman rumah setelah hujan deras. Saluran di sisi jalan tampak tersumbat.'],
    ['jalan', 'Jalan berlubang di Kedaton', 'Kedaton', 'Jl. Teuku Umar, Kedaton', -5.3873, 105.2586, 35, 1, 18, 1, 'Ada lubang cukup dalam di jalur kendaraan menuju pusat kota. Saat hujan lubang tertutup air dan sulit terlihat.'],
    ['sampah', 'Sampah menumpuk di pasar', 'Tanjung Karang Pusat', 'Jl. Imam Bonjol, dekat pasar', -5.4086, 105.2512, 60, 0, 32, 2, 'Tumpukan sampah di tepi pasar mulai menutup jalur pejalan kaki. Bau sampah tercium sampai ke pertokoan.'],
    ['fasilitas', 'Lampu jalan mati di Enggal', 'Enggal', 'Jl. Sriwijaya, dekat lapangan', -5.4218, 105.2668, 126, 2, 15, 3, 'Dua lampu di sisi jalan tidak menyala selama beberapa malam. Jalur pejalan kaki menjadi gelap.'],
    ['rawan', 'Tikungan tajam tanpa rambu', 'Kemiling', 'Jl. Raden Imba Kesuma, Kemiling', -5.4102, 105.2088, 188, 1, 27, 4, 'Pandangan pengendara di tikungan terhalang pepohonan. Mohon peninjauan kebutuhan rambu dan cermin jalan.'],
    ['fasilitas', 'Trotoar retak dan ambles', 'Teluk Betung Utara', 'Jl. Wolter Monginsidi', -5.4354, 105.2472, 252, 0, 9, 5, 'Paving di trotoar lepas dan meninggalkan celah di dekat saluran air.'],
    ['sampah', 'Sampah di tepi saluran air', 'Sukarame', 'Jl. Pulau Damar', -5.3825, 105.3038, 324, 1, 19, 2, 'Kantong sampah menutup saluran air dekat permukiman.'],
    ['jalan', 'Aspal terkelupas setelah hujan', 'Tanjung Senang', 'Jl. Ratu Dibalau', -5.3592, 105.2782, 412, 0, 6, 1, 'Aspal terkelupas sepanjang beberapa meter di ruas jalan menuju perumahan.'],
    ['banjir', 'Genangan di permukiman', 'Way Halim', 'Jl. Sultan Agung', -5.3995, 105.2829, 486, 1, 16, 0, 'Genangan air masuk ke gang permukiman dan belum surut sejak pagi.'],
    ['rawan', 'Rambu terhalang pepohonan', 'Sukabumi', 'Jl. Pangeran Tirtayasa', -5.4175, 105.3104, 630, 0, 13, 4, 'Cabang pohon menutupi rambu peringatan sebelum persimpangan.'],
    ['sampah', 'Sampah di pinggir jalan', 'Teluk Betung Timur', 'Jl. Laksamana R.E. Martadinata', -5.4584, 105.2341, 720, 2, 21, 2, 'Tumpukan sampah di tikungan sudah melebar sampai badan jalan.'],
    ['fasilitas', 'Penerangan halte padam', 'Langkapura', 'Jl. Imam Bonjol, Langkapura', -5.3905, 105.2207, 845, 1, 7, 3, 'Lampu di area tunggu penumpang tidak berfungsi pada malam hari.'],
    ['jalan', 'Lubang di jalur angkutan', 'Bumi Waras', 'Jl. Yos Sudarso', -5.4455, 105.2901, 1110, 0, 10, 1, 'Lubang di sisi kiri jalan membuat kendaraan beralih jalur mendadak.'],
    ['banjir', 'Limpasan air dari selokan', 'Tanjung Karang Barat', 'Jl. Cut Nyak Dien', -5.4239, 105.2279, 1450, 2, 17, 0, 'Air dari selokan meluap ke area depan rumah warga.'],
    ['rawan', 'Marka jalan mulai pudar', 'Labuhan Ratu', 'Jl. Soekarno Hatta, dekat simpang', -5.3652, 105.2568, 1640, 1, 22, 4, 'Marka mendekati persimpangan sudah hampir tidak terlihat.'],
    ['banjir', 'Akses jalan tergenang', 'Panjang', 'Jl. Soekarno Hatta, Panjang', -5.4531, 105.3249, 2210, 1, 29, 0, 'Jalan penghubung menuju kawasan pergudangan sering tergenang saat hujan lebat.'],
    ['jalan', 'Jalan rusak dekat sekolah', 'Kemiling', 'Jl. Teuku Cik Ditiro', -5.3767, 105.2017, 2980, 2, 11, 1, 'Permukaan aspal berlubang di dekat pintu masuk sekolah.'],
    ['fasilitas', 'Jalur pedestrian rusak', 'Sukabumi', 'Jl. Pulau Sebesi', -5.3994, 105.3285, 3355, 0, 8, 5, 'Banyak paving terangkat dan menyulitkan pengguna kursi roda.'],
  ];
  const tanggapan = [
    'Saya juga melihat kondisi ini pagi tadi.',
    'Terima kasih sudah melaporkan. Semoga segera ditangani.',
    'Lokasinya dekat jalur yang sering dilewati warga.',
    'Saya mendukung usulan perbaikan di sini.',
  ];
  const sekarang = Date.now();

  return contoh.map(([kategori, judul, wilayah, alamat, lat, lng, umur, status, dukungan, foto, deskripsi], i) => {
    const dibuat = sekarang - umur * 60000;
    const riwayat = [{ status: 0, waktu: dibuat }];
    for (let s = 1; s <= status; s++) riwayat.push({ status: s, waktu: dibuat + s * umur * 23000 });
    const komentar = tanggapan.slice(0, [4, 2, 3, 1][i % 4])
      .map((pesan, k) => ({ pesan, waktu: dibuat + 45000 * (k + 1), oleh: 'Warga (contoh)' }));
    return {
      id: 'LK-' + String(contoh.length - i).padStart(4, '0'),
      kategori, judul, wilayah: wilayah + ', Bandar Lampung', alamat, lat, lng,
      dibuat, status, riwayat, dukungan, contoh: foto, deskripsi, komentar,
    };
  });
}
