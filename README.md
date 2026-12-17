# LaporKita

Platform laporan warga berbasis web untuk masalah lingkungan dan infrastruktur: banjir, jalan rusak, sampah, fasilitas publik, dan titik rawan kecelakaan.

## Cara menjalankan

Dobel klik `index.html`. Tidak perlu Node.js, server, atau instalasi apa pun. Data tersimpan di `localStorage` browser.

Peta jalan (OpenStreetMap) dan font Inter butuh internet. Tanpa internet aplikasi tetap jalan, peta memakai skema ilustratif.

## Struktur

| Berkas | Isi |
| --- | --- |
| `index.html` | Kerangka halaman |
| `style.css` | Tampilan dan versi HP |
| `logo.svg`, `contoh.jpg` | Logo dan foto ilustrasi data contoh |
| `js/icons.js` | Ikon SVG dan warna kategori |
| `js/model.js` | Kelas `Laporan` (abstrak), 5 subkelasnya, dan `Komentar` |
| `js/repository.js` | Kelas `LaporanRepository`: simpan, muat, tambah laporan, data contoh |
| `js/map.js` | Kelas `CityMap`: peta, penanda, geser, dan zoom |
| `js/app.js` | Kelas `Aplikasi`: daftar, filter, dialog, formulir |

## Konsep PBO yang dipakai

- **Abstraksi**: `Laporan` tidak bisa dibuat langsung (`new Laporan()` melempar error).
- **Pewarisan**: `LaporanBanjir`, `LaporanJalanRusak`, `LaporanSampah`, `LaporanFasilitasPublik`, `LaporanRawanKecelakaan` mewarisi `Laporan`.
- **Polimorfisme**: setiap subkelas meng-override `label`, `instansi`, dan `bobotBahaya()`. Method `prioritas()` di kelas induk memanggil `bobotBahaya()` sehingga hasilnya berbeda per jenis laporan.
- **Enkapsulasi**: status, riwayat, dukungan, dan komentar adalah field privat (`#status`, `#riwayat`, ...). Hanya bisa diubah lewat `ubahStatus()`, `toggleDukungan()`, dan `tambahKomentar()`.
- **Komposisi**: `Laporan` menyimpan daftar objek `Komentar`; `Aplikasi` memakai `LaporanRepository` dan `CityMap`.
- **Factory**: `buatLaporan(data)` memilih subkelas sesuai kategori.

## Fitur

- Daftar laporan dan peta dengan penanda per kategori.
- Cari, saring kategori/status/wilayah/waktu, urutkan terbaru, terlama, atau terpopuler.
- Buat laporan: kategori, judul, deskripsi, wilayah, alamat, titik di peta (klik peta, GPS, atau koordinat), dan foto opsional.
- Laporan otomatis diteruskan ke instansi sesuai kategorinya dan diberi prioritas.
- Dukung laporan dan tulis komentar.
- **Laporan Saya** menampilkan laporan yang dikirim dari browser ini.
- **Mode petugas** (menu profil di kanan atas) untuk mengubah status: Dilaporkan, Diproses, Selesai. Setiap perubahan tercatat di riwayat.
- **Kembalikan data awal** (menu profil) menghapus data di browser dan memuat ulang 18 laporan contoh fiktif.
