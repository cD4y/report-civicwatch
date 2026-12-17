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

    for (const i of $$('[data-ico]')) i.outerHTML = icon(i.dataset.ico);
    $('#webfont').media = 'all';
    this.#peta = new CityMap($('#map'));

  }

}

new Aplikasi(new LaporanRepository());
