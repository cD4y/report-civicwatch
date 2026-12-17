'use strict';

// Ikon SVG garis, warna kategori, dan nama status.
const IKON = {
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 13h8m-8 4h6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9.2 9a2.9 2.9 0 1 1 4.7 2.3Q12 12.6 12 14m0 3h.01',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4.5 21a7.5 6 0 0 1 15 0',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M6 18 18 6',
  pin: 'M20 10c0 5.2-8 12-8 12S4 15.2 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  down: 'M6 9l6 6 6-6', check: 'M4 12l5 5L20 6',
};

function icon(nama, ukuran = 20, tebal = 1.85) {
  return '<svg aria-hidden="true" width="' + ukuran + '" height="' + ukuran + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + tebal + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + IKON[nama] + '"/></svg>';
}

