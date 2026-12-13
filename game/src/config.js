// Kail Senja: Pasar Terapung - data permainan.
// Semua nama spesies, umpan, dan barang toko adalah ciptaan asli untuk game ini,
// terinspirasi ikan sungai Indonesia. Tidak ada aset dari game lain.

export const W = 1280;
export const H = 800;
export const WATER_Y = 368; // garis permukaan sungai
export const BED_Y = 756; // dasar sungai
export const DAY_START = 6; // jam 06.00
export const DAY_END = 18; // jam 18.00
export const DAY_SECONDS = 270; // satu hari penuh dalam detik nyata

// Spesies ikan: depth 0 = dekat permukaan, 1 = dekat dasar.
// rarity: bobot peluang relatif. fight: kekuatan melawan (0..1).
// shape: variasi bentuk tubuh untuk render.
export const SPECIES = [
  { id: 'sepat', name: 'Sepat Rawa', value: 9, minKg: 0.08, maxKg: 0.3, depth: 0.12, rarity: 30, fight: 0.12, size: 34, shape: 'round',
    body: '#c9a86a', belly: '#f0dcb2', fin: '#8a6d3b', stripe: '#7a5c2e', desc: 'Kecil, lincah, suka air dangkal.' },
  { id: 'wader', name: 'Wader Cilik', value: 14, minKg: 0.1, maxKg: 0.45, depth: 0.25, rarity: 26, fight: 0.18, size: 40, shape: 'slim',
    body: '#9fc6c9', belly: '#e8f4f2', fin: '#5d8f96', stripe: '#4e7d85', desc: 'Perak kebiruan, bergerombol di arus.' },
  { id: 'nila', name: 'Nila Merah', value: 46, minKg: 0.4, maxKg: 1.6, depth: 0.42, rarity: 18, fight: 0.35, size: 58, shape: 'round',
    body: '#d97b6c', belly: '#f6c9a8', fin: '#a84a3c', stripe: '#b95a48', desc: 'Merah muda, laris di pasar terapung.' },
  { id: 'lele', name: 'Lele Lumpur', value: 38, minKg: 0.5, maxKg: 2.4, depth: 0.92, rarity: 16, fight: 0.42, size: 66, shape: 'catfish',
    body: '#4c4a55', belly: '#8d8a96', fin: '#33313c', stripe: '#5d5a68', desc: 'Berkumis panjang, sembunyi di lumpur.' },
  { id: 'patin', name: 'Patin Sungai', value: 96, minKg: 1.2, maxKg: 5.5, depth: 0.72, rarity: 11, fight: 0.58, size: 88, shape: 'catfish',
    body: '#aebfc6', belly: '#eef3f4', fin: '#71868f', stripe: '#879ba4', desc: 'Besar dan licin, tarikannya berat.' },
  { id: 'gurame', name: 'Gurame Emas', value: 168, minKg: 0.9, maxKg: 4.2, depth: 0.55, rarity: 7, fight: 0.62, size: 82, shape: 'round',
    body: '#e0a83c', belly: '#f7dd96', fin: '#b57a1e', stripe: '#c98f2a', desc: 'Sisik emas, hadiah untuk yang sabar.' },
  { id: 'belida', name: 'Belida Perak', value: 235, minKg: 1.5, maxKg: 6.0, depth: 0.8, rarity: 5, fight: 0.7, size: 104, shape: 'long',
    body: '#cfd8dc', belly: '#f4f8f9', fin: '#90a4ae', stripe: '#b0bec5', desc: 'Panjang seperti pisau perak.' },
  { id: 'toman', name: 'Toman Rawa', value: 318, minKg: 2.0, maxKg: 8.0, depth: 0.48, rarity: 3.4, fight: 0.85, size: 108, shape: 'long',
    body: '#4e7a4a', belly: '#cfe0b8', fin: '#33542f', stripe: '#2c4a2a', desc: 'Predator rawa, melawan sampai akhir.' },
  { id: 'koi', name: 'Koi Lentera', value: 492, minKg: 0.8, maxKg: 3.0, depth: 0.3, rarity: 1.8, fight: 0.55, size: 76, shape: 'slim',
    body: '#f3ead8', belly: '#fffaf0', fin: '#d96f32', stripe: '#d96f32', desc: 'Bercak oranye seperti cahaya lentera.' },
  { id: 'arwana', name: 'Arwana Senja', value: 680, minKg: 1.8, maxKg: 5.0, depth: 0.18, rarity: 1.1, fight: 0.92, size: 116, shape: 'long',
    body: '#e8762d', belly: '#f9c784', fin: '#b34a12', stripe: '#c95a1c', desc: 'Legenda sungai, muncul saat senja.' },
];

// Tangkapan zonk: lucu, hampir tidak bernilai.
export const JUNK = [
  { id: 'sepatu', name: 'Sepatu Boot Tua', value: 2, minKg: 0.4, maxKg: 0.4, depth: 0.95, rarity: 2.2, fight: 0.05, size: 44, shape: 'boot',
    body: '#6d4c33', belly: '#8a6547', fin: '#4e3421', stripe: '#4e3421', desc: 'Sepatu sebelah. Pemiliknya entah di mana.' },
  { id: 'kaleng', name: 'Kaleng Karat', value: 1, minKg: 0.2, maxKg: 0.2, depth: 0.9, rarity: 2.0, fight: 0.04, size: 34, shape: 'can',
    body: '#9aa0a3', belly: '#c3c8ca', fin: '#6e7477', stripe: '#b3543f', desc: 'Bukan ikan, tapi sungai jadi bersih.' },
];

// Umpan: power menaikkan peluang ikan besar/langka.
export const BAITS = [
  { id: 'cacing', name: 'Cacing Tanah', power: 1.0, price: 4, pack: 10, color: '#b06a4a' },
  { id: 'udang', name: 'Udang Sungai', power: 1.7, price: 14, pack: 8, color: '#e88ca0' },
  { id: 'pelet', name: 'Pelet Emas', power: 2.8, price: 34, pack: 6, color: '#f2c14e' },
];

// Joran: toleransi tegangan tali dan kecepatan gulung.
export const RODS = [
  { name: 'Joran Bambu', tolerance: 1.0, reel: 1.0, price: 0 },
  { name: 'Joran Lentera', tolerance: 1.35, reel: 1.2, price: 260 },
  { name: 'Joran Arwana', tolerance: 1.8, reel: 1.45, price: 720 },
];

export const BOBBER_PRICE = 150; // pelampung lentera: jendela sambaran lebih lama
export const TARGET_BASE = 560; // target koin hari pertama
export const TARGET_STEP = 300; // kenaikan target tiap hari
