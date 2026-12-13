# Kail Senja: Pasar Terapung

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kikaymalla93-bot/kail-senja/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kikaymalla93-bot/kail-senja/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

Game memancing orisinal berlatar pasar terapung sungai Indonesia saat senja.
Dari perahu kayu berlentera, lempar umpan sejauh tenaga, sentak saat tanda
seru, lalu tarik ikan sambil menjaga tegangan tali. Jual hasil tangkapan di
toko pasar terapung, beli umpan dan joran yang lebih baik, dan kejar target
koin harian sebelum jam 18.00 saat lentera mulai menyala.

An original fishing game set on an Indonesian floating-market river at dusk.
Cast with a power meter, strike on the exclamation mark, fight the fish while
watching line tension, sell your catch at the floating market shop, upgrade
bait and rods, and beat the daily coin target before the lanterns light up.

## Fitur / Features

- Siklus hari penuh 06.00-18.00: langit, matahari, dan warna air berubah
  dari fajar ke siang ke senja; ringkasan akhir hari dengan bintang 0-3.
- Mekanik lempar-tarik yang terasa: meter tenaga memantul, umpan meluncur
  parabola dengan cipratan, ikan mendekat dan mencicipi umpan, tanda seru
  sambaran, lalu pertarungan tarik-ulur dengan meter tegangan tali dan
  peringatan saat ikan melawan (tali bisa putus).
- 10 spesies ikan sungai orisinal dengan bentuk, warna, kedalaman, nilai, dan
  kelangkaan berbeda: Sepat Rawa, Wader Cilik, Nila Merah, Lele Lumpur,
  Patin Sungai, Gurame Emas, Belida Perak, Toman Rawa, Koi Lentera, dan
  Arwana Senja yang langka saat senja. Kadang dapat sepatu boot atau kaleng.
- Log tangkapan (nama, berat kg, nilai koin, jam) dan toko pasar terapung:
  jual semua ikan, beli 3 tingkat umpan, 2 peningkatan joran, dan pelampung
  lentera.
- HUD lengkap: jam hari, target dan progres, tangkapan hari ini, isi dan
  nilai keranjang, koin, stok umpan.
- Dunia hidup: lapak pasar terapung berlentera, renteng lentera, gunung
  berlapis, pohon nipah, burung pulang, perahu lewat, hujan yang membuat
  lele dan patin aktif, ikan melompat, gelembung, dan pantulan di air.
- Suara WebAudio orisinal yang disintesis (lempar, ciprat, sambaran, reel,
  tangkapan, koin, ambience sungai dan burung), tanpa file audio.

## Cara main / How to play

1. Tahan SPACE atau klik untuk mengisi meter tenaga, lepas untuk melempar.
2. Tunggu ikan mendekati pelampung. Saat tanda seru muncul, tekan SPACE
   secepatnya untuk menyentak.
3. Tahan SPACE untuk menggulung saat ikan tenang; lepas saat ikan melawan
   agar tegangan tali tidak penuh dan tali tidak putus.
4. Ikan masuk keranjang. Buka toko (B) untuk menjual dan belanja sebelum
   hari berakhir pukul 18.00.

## Kontrol / Controls

| Tombol | Fungsi |
| --- | --- |
| SPACE / klik | lempar umpan, sentak, menggulung (tahan) |
| A / D atau panah kiri/kanan | geser perahu |
| 1 / 2 / 3 | ganti umpan (Cacing, Udang, Pelet Emas) |
| B | toko pasar terapung + log |
| L | log tangkapan |
| P / ESC | jeda |
| M | suara hidup/mati |
| R | ulang hari |
| ENTER | mulai / hari berikutnya |

## Menjalankan / Run it

Game adalah file statis murni tanpa build step dan tanpa permintaan jaringan.

```sh
node serve.ts
# buka http://localhost:8080
```

Menyerahkan entri (menyalin game/ + screenshots/ dan menulis dossier.json):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshot diambil dari render asli game dengan staging deterministik
`?shot=judul|sambar|toko|hasil&seed=1` (lihat shots.json).

## Struktur file / File layout

- `main.ts` - program penyerahan entri (Node 22, standard library saja)
- `serve.ts` - server statis lokal untuk memainkan game
- `vendor/makefun-game.ts` - library make.fun dari kit, tanpa diubah
- `game/index.html` - halaman game
- `game/src/config.js` - spesies, umpan, joran, konstanta
- `game/src/world.js` - keadaan dan aturan permainan
- `game/src/render.js` - semua gambar canvas (langit, pasar, perahu, ikan, HUD)
- `game/src/audio.js` - suara WebAudio yang disintesis
- `game/src/shots.js` - adegan staging screenshot deterministik
- `game/src/main.js` - masukan keyboard/mouse dan loop permainan
- `game/src/random.js` - generator acak ber-seed
- `screenshots/` - 4 screenshot render asli game (1280x800)
- `shots.json` - daftar adegan screenshot

Lisensi: MIT (lihat LICENSE).
