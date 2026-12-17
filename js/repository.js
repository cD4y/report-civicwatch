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
