// Adegan screenshot di balik ?shot=judul|sambar|toko|hasil&seed=1.
// Setiap adegan mengisi keadaan permainan yang realistis (tangkapan, koin,
// log, ikan di ujung tali) lalu membekukan waktu, sehingga frame yang
// diambil adalah render asli kode game dan selalu sama untuk seed yang sama.

import { SPECIES, WATER_Y } from './config.js';
import { SCREEN_DAYEND, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function species(id) {
  return SPECIES.find((s) => s.id === id);
}

function fakeCatch(id, kg, value, time) {
  return { species: species(id), kg, value, time, scale: 1.05 };
}

// Isi keranjang dan log seperti hasil memancing yang masuk akal.
function fillDay(world) {
  world.coins = 386;
  world.baitCounts = [17, 5, 3];
  world.baitIndex = 1;
  world.rodIndex = 1;
  world.hasBobber = true;
  world.log = [
    fakeCatch('sepat', 0.22, 10, '06:48'),
    fakeCatch('wader', 0.38, 17, '07:31'),
    fakeCatch('nila', 1.24, 58, '09:05'),
    fakeCatch('lele', 1.86, 47, '11:20'),
    fakeCatch('patin', 2.42, 118, '13:47'),
    fakeCatch('gurame', 2.65, 196, '15:58'),
    fakeCatch('belida', 3.1, 264, '16:52'),
  ];
  world.basket = world.log.slice(4);
  world.caughtToday = world.log.length;
  world.totalCaught = world.log.length;
  world.earnedToday = 132;
  world.biggestToday = world.log[5];
}

export function stageShot(name, world) {
  world.reset();
  world.frozen = true;

  if (name === 'sambar') {
    // Momen pertarungan: Gurame Emas besar di ujung tali dekat permukaan,
    // joran menekuk, meter tegangan terlihat, HUD terisi hasil hari itu.
    world.screen = SCREEN_PLAY;
    fillDay(world);
    world.hour = 17.32;
    world.time = 42.6;
    world.boatX = 292;
    world.phase = 'fight';
    const fish = {
      species: species('gurame'),
      x: 892, y: WATER_Y + 64,
      baseY: WATER_Y + 64,
      dir: -1, speed: 0,
      phase: 2.1, scale: 1.42,
      state: 'hooked', jump: 0,
    };
    world.fish.push(fish);
    world.hooked = fish;
    world.targetFish = fish;
    world.fight = {
      progress: 46, tension: 68, surge: 1, surgeTimer: 9,
      danger: 0, quality: 'Bagus!', startX: 1010, reelTick: 0,
    };
    world.bobber = { x: fish.x, y: fish.y, vx: 0, vy: 0, sunk: 10 };
    world.splash(fish.x - 30, WATER_Y, 30, 1.35);
    world.splash(fish.x + 46, WATER_Y, 18, 1.1);
    world.bubbles(fish.x, fish.y + 20, 12);
    // Bekukan partikel di tengah cipratan agar terlihat hidup.
    for (const p of world.particles) p.life = Math.max(p.life, 0.55);
    world.message = '';
    world.messageTime = 0;
    return;
  }

  if (name === 'toko') {
    // Toko pasar terapung terbuka bersama log tangkapan yang terisi.
    world.screen = SCREEN_PLAY;
    fillDay(world);
    world.hour = 17.48;
    world.time = 58.2;
    world.boatX = 300;
    world.phase = 'ready';
    world.overlay = 'shop';
    return;
  }

  if (name === 'hasil') {
    // Ringkasan akhir hari dengan bintang, total nilai, ikan terbesar.
    world.screen = SCREEN_PLAY;
    fillDay(world);
    world.hour = 17.98;
    world.time = 71.4;
    world.boatX = 300;
    world.endDay();
    world.screen = SCREEN_DAYEND;
    return;
  }

  // judul: layar judul berlatar senja penuh.
  world.screen = SCREEN_TITLE;
  world.hour = 17.55;
  world.time = 24.8;
  world.boatX = 300;
}
