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

}
