'use strict';

/*
 * MODEL
 * Laporan adalah kelas abstrak. Setiap jenis masalah punya subkelas sendiri
 * yang menentukan label, instansi tujuan, dan bobot bahayanya (polimorfisme).
 * Status, riwayat, dukungan, dan komentar disimpan sebagai field privat (#)
 * sehingga hanya bisa diubah lewat method (enkapsulasi).
 */

const STATUS = ['Dilaporkan', 'Diproses', 'Selesai'];


class Laporan {
  #status;
  #riwayat;
  #dukungan;
  #didukung;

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
    this.dibuat = data.dibuat ?? Date.now();
    this.#status = data.status ?? 0;
    this.#riwayat = data.riwayat ?? [{ status: 0, waktu: this.dibuat }];
    this.#dukungan = data.dukungan ?? 0;
    this.#didukung = !!data.didukung;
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
