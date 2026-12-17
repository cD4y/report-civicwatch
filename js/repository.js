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
