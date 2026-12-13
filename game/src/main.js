// Kail Senja: Pasar Terapung - titik masuk browser.
// Menghubungkan keyboard dan mouse ke dunia permainan, menjalankan loop
// dengan langkah tetap, dan menggambar ke canvas 1280x800 yang diskalakan
// mengikuti jendela. Tanpa permintaan jaringan: semua file lokal.

import { H, W } from './config.js';
import { createRandom } from './random.js';
import { World, SCREEN_DAYEND, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { draw, LOG_LAYOUT, SHOP_LAYOUT } from './render.js';
import { stageShot } from './shots.js';
import { initAudio, isMuted, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const world = new World(createRandom(seed));
const ui = { shopSelected: -1 };

const shot = params.get('shot');
if (shot) {
  stageShot(shot, world);
  if (shot === 'toko') ui.shopSelected = 0;
}

const keys = new Set();
let pointerHeld = false;
let lastStatus = '';

function actionHeld() {
  return keys.has('Space') || pointerHeld;
}

function announce() {
  let text = '';
  if (world.screen === SCREEN_TITLE) text = 'Kail Senja Pasar Terapung. Tekan Enter untuk mulai.';
  else if (world.screen === SCREEN_DAYEND) text = 'Hari selesai. Nilai hasil ' + (world.summary ? world.summary.earned : 0) + ' koin.';
  else if (world.phase === 'bite') text = 'Ikan menyambar! Tekan Space sekarang.';
  else if (world.phase === 'fight') text = 'Bertarung dengan ikan. Jaga tegangan tali.';
  else if (world.phase === 'caught' && world.lastCatch) {
    text = 'Dapat ' + world.lastCatch.species.name + ' ' + world.lastCatch.kg + ' kg, ' + world.lastCatch.value + ' koin.';
  }
  if (text && text !== lastStatus) {
    lastStatus = text;
    status.textContent = text;
  }
}

function toggleOverlay(name) {
  if (world.screen !== SCREEN_PLAY) return;
  world.overlay = world.overlay === name ? null : name;
  if (world.overlay === 'shop') ui.shopSelected = world.basket.length > 0 ? -1 : 0;
}

window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(code)) event.preventDefault();
  if (event.repeat) return;
  initAudio();
  keys.add(code);

  if (code === 'KeyM') {
    const muted = toggleMute();
    world.say(muted ? 'Suara mati.' : 'Suara hidup.', 1.6);
    return;
  }
  if (world.frozen) return;

  if (world.overlay === 'shop') {
    if (code === 'ArrowDown' || code === 'KeyS') ui.shopSelected = Math.min(4, ui.shopSelected + 1);
    else if (code === 'ArrowUp' || code === 'KeyW') ui.shopSelected = Math.max(-1, ui.shopSelected - 1);
    else if (code === 'Enter' || code === 'Space') {
      if (ui.shopSelected === -1) world.sellAll();
      else world.buyItem(ui.shopSelected);
    } else if (code === 'KeyB' || code === 'Escape') world.overlay = null;
    return;
  }
  if (world.overlay === 'log' && (code === 'KeyL' || code === 'Escape' || code === 'Enter')) {
    world.overlay = null;
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    toggleOverlay('pause');
    return;
  }
  if (world.overlay) return;

  if (code === 'Space' || code === 'Enter') world.pressAction();
  else if (code === 'KeyB') toggleOverlay('shop');
  else if (code === 'KeyL') toggleOverlay('log');
  else if (code === 'Digit1') world.baitIndex = 0;
  else if (code === 'Digit2') world.baitIndex = 1;
  else if (code === 'Digit3') world.baitIndex = 2;
  else if (code === 'KeyR' && world.screen === SCREEN_PLAY) {
    const day = world.day;
    const coins = world.coins;
    world.startDay();
    world.day = day;
    world.coins = coins;
    world.say('Hari ' + day + ' diulang dari fajar.', 2.4);
  }
});

window.addEventListener('keyup', (event) => {
  keys.delete(event.code);
  if (event.code === 'Space' && !world.frozen) world.releaseAction();
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  initAudio();
  if (world.frozen) return;
  const p = canvasPoint(event);
  if (world.overlay === 'shop') {
    const { x, y, w, rowH, rowsY } = SHOP_LAYOUT;
    if (p.x >= x + 24 && p.x <= x + w - 24) {
      if (p.y >= y + 94 && p.y <= y + 146) { ui.shopSelected = -1; world.sellAll(); return; }
      for (let i = 0; i < 5; i += 1) {
        const ry = rowsY + i * rowH;
        if (p.y >= ry && p.y <= ry + rowH - 12) { ui.shopSelected = i; world.buyItem(i); return; }
      }
    }
    if (p.x > LOG_LAYOUT.x) return;
    world.overlay = null;
    return;
  }
  if (world.overlay) { world.overlay = null; return; }
  pointerHeld = true;
  world.pressAction();
});

window.addEventListener('pointerup', () => {
  if (pointerHeld) {
    pointerHeld = false;
    if (!world.frozen) world.releaseAction();
  }
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

const STEP = 1 / 120;
let accumulator = 0;
let lastTime = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (!world.frozen) {
    accumulator += dt;
    const move = (keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0)
      + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    const input = { move, hold: actionHeld() };
    while (accumulator >= STEP) {
      world.step(STEP, input);
      accumulator -= STEP;
    }
    announce();
  }

  // Latar letterbox senja, lalu dunia diskalakan pas jendela.
  const scale = Math.min(canvas.width / W, canvas.height / H);
  const ox = (canvas.width - W * scale) / 2;
  const oy = (canvas.height - H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#2c2450');
  bg.addColorStop(1, '#101c34');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  draw(ctx, world, ui);
}
requestAnimationFrame(frame);
