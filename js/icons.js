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
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  sort: 'M7 3v18M3 7l4-4 4 4m6 14V3m4 14-4 4-4-4',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  status: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0m-14 0 3 3 5-6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  like: 'M7 10l4-4 1-4c3 0 4 2 3 5l-.6 2H19c2 0 2.6 1.4 2 3.5l-2 7Q18.5 21 16 21H7zm0 0H3v11h4',
  chat: 'M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5a9 9 0 1 1 16.5-4.5',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  expand: 'M8 4H4v4m12-4h4v4m0 8v4h-4M8 20H4v-4',
  shrink: 'M4 8h4V4m12 4h-4V4M4 16h4v4m12-4h-4v4',
  locate: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v3m0 16v3M1 12h3m16 0h3M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  banjir: 'M2 6q2.5-2.5 5 0t5 0 5 0 5 0M2 12q2.5-2.5 5 0t5 0 5 0 5 0M2 18q2.5-2.5 5 0t5 0 5 0 5 0',
  jalan: 'M3 20h18M6 20 10.5 4q1.5-2.5 3 0L18 20M9 9h6M7.5 14h9',
  sampah: 'M3 6h18M9 6V3h6v3m3.8 0-.9 14a1.2 1.2 0 0 1-1.3 1H7.4a1.2 1.2 0 0 1-1.3-1L5.2 6M10 10v7m4-7v7',
  fasilitas: 'M2 21h20M5 17V10m5 7V10m4 7V10m5 7V10M2 7l10-5 10 5z',
  rawan: 'M10.2 4.7a2 2 0 0 1 3.6 0l8 13.3a2 2 0 0 1-1.8 3H4a2 2 0 0 1-1.8-3ZM12 10v4m0 3h.01',
  upload: 'M12 16V3M7 8l5-5 5 5M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h.5M3 12h.5M3 19h.5',
  shield: 'M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6',
  building: 'M4 21V5l8-3 8 3v16M4 21h16M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4',
};

function icon(nama, ukuran = 20, tebal = 1.85) {
  return '<svg aria-hidden="true" width="' + ukuran + '" height="' + ukuran + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + tebal + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + IKON[nama] + '"/></svg>';
}

// [nama, warna penanda, warna teks]
const WARNA_KATEGORI = {
  banjir: ['Banjir', '#2378ef', '#1564cf'],
  jalan: ['Jalan Rusak', '#fb8a25', '#c45b05'],
  sampah: ['Sampah', '#17ae79', '#09835b'],
  fasilitas: ['Fasilitas Publik', '#8a5aeb', '#7940d6'],
  rawan: ['Rawan Kecelakaan', '#ed4c50', '#d5353c'],
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
