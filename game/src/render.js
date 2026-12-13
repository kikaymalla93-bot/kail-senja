// Kail Senja: Pasar Terapung - semua gambar digambar dengan canvas 2D.
// Art orisinal: langit berubah menurut jam, gunung berlapis, lapak pasar
// terapung berlentera, perahu kayu, nelayan bercaping, dan ikan sungai.

import { BAITS, BED_Y, H, RODS, SPECIES, W, WATER_Y } from './config.js';
import { SCREEN_DAYEND, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

export const SHOP_LAYOUT = { x: 56, y: 118, w: 540, rowH: 68, rowsY: 280 };
export const LOG_LAYOUT = { x: 648, y: 118, w: 576, h: 560 };

const FONT = '"Trebuchet MS", Verdana, sans-serif';
const TITLE_FONT = 'Georgia, "Times New Roman", serif';

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

function hexRgb(color) {
  if (color[0] === '#') {
    return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  }
  const parts = color.match(/\d+/g);
  return [Number(parts[0]), Number(parts[1]), Number(parts[2])];
}
function mix(c1, c2, t) {
  const a = hexRgb(c1);
  const b = hexRgb(c2);
  return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')';
}

// Palet langit menurut jam: fajar, pagi, siang, sore, senja, malam.
const SKY_KEYS = [
  { h: 6.0, top: '#3d4a7a', mid: '#c96f4a', low: '#f2b879', sun: '#ffd9a0', waterTop: '#7a5a6e', waterDeep: '#22384f', far: '#4a4468', near: '#2e2c4a' },
  { h: 8.5, top: '#5d8fc4', mid: '#a8c8e0', low: '#f4e3bc', sun: '#fff3c4', waterTop: '#4e7d94', waterDeep: '#1d3d54', far: '#6d84a0', near: '#41586e' },
  { h: 12.5, top: '#4a90c9', mid: '#9fd0e8', low: '#eaf3e2', sun: '#fff8d8', waterTop: '#3f7d96', waterDeep: '#173c52', far: '#6f96a8', near: '#3d5c6e' },
  { h: 15.8, top: '#5d7fb8', mid: '#d9a06b', low: '#f7cf92', sun: '#ffe3a3', waterTop: '#5d6d84', waterDeep: '#1d3550', far: '#65597a', near: '#3a3358' },
  { h: 17.55, top: '#3a3468', mid: '#b84a5e', low: '#f58a4c', sun: '#ffb347', waterTop: '#6e4460', waterDeep: '#1a2c48', far: '#4c3a5e', near: '#2c2444' },
  { h: 18.4, top: '#1d2148', mid: '#4a3468', low: '#8a4a5e', sun: '#e8764c', waterTop: '#3a3358', waterDeep: '#101f38', far: '#2c2444', near: '#1a1832' },
];

export function skyPalette(hour) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const t = clamp((hour - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const out = {};
  for (const key of ['top', 'mid', 'low', 'sun', 'waterTop', 'waterDeep', 'far', 'near']) {
    out[key] = mix(a[key], b[key], t);
  }
  // Posisi matahari: terbit di kiri, terbenam di kanan dekat cakrawala.
  const dayT = clamp((hour - 6) / 12, 0, 1);
  out.sunX = lerp(170, W - 210, dayT);
  out.sunY = WATER_Y - 26 - Math.sin(dayT * Math.PI) * 238;
  out.dusk = clamp((hour - 16.2) / 1.4, 0, 1);
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,6,20,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(26,20,38,' + (alpha === undefined ? 0.88 : alpha) + ')';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 16);
  ctx.strokeStyle = 'rgba(242,193,78,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align, bold, font) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px ' + (font || FONT);
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---- latar ----

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Bintang muncul saat senja.
  if (pal.dusk > 0.25) {
    ctx.save();
    ctx.globalAlpha = (pal.dusk - 0.25) * 0.9;
    ctx.fillStyle = '#fff6dd';
    for (let i = 0; i < 70; i += 1) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 190;
      const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + i * 1.7);
      ctx.globalAlpha = (pal.dusk - 0.25) * (0.35 + tw * 0.6);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.restore();
  }

  // Matahari dengan halo.
  const glow = ctx.createRadialGradient(pal.sunX, pal.sunY, 8, pal.sunX, pal.sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,140,0.85)');
  glow.addColorStop(0.35, 'rgba(255,160,80,0.34)');
  glow.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(pal.sunX - 200, pal.sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 40, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pal.sunX, pal.sunY, 33, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,248,220,0.92)';
  ctx.fill();

  // Awan berlapis.
  ctx.save();
  for (let i = 0; i < 7; i += 1) {
    const speed = 3 + i * 1.3;
    const cx = ((i * 211 + world.time * speed) % (W + 340)) - 170;
    const cy = 52 + (i % 3) * 44 + Math.sin(i * 2.4) * 10;
    const s = 0.75 + (i % 4) * 0.24;
    ctx.fillStyle = 'rgba(255,226,196,' + (0.16 + pal.dusk * 0.2) + ')';
    for (const [ox, oy, r] of [[0, 0, 46], [42, 6, 34], [-44, 8, 32], [14, -14, 30]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Burung pulang saat senja.
  if (pal.dusk > 0.15) {
    ctx.save();
    ctx.strokeStyle = 'rgba(30,22,44,0.8)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      const bx = ((i * 149 + world.time * 17) % (W + 160)) - 80;
      const by = 84 + i * 17 + Math.sin(world.time * 1.4 + i) * 6;
      const flap = Math.sin(world.time * 7 + i * 1.9) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function mountainLayer(ctx, baseY, amp, color, seed, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  const peaks = [0.32, 0.78, 0.45, 0.95, 0.55, 0.86, 0.4, 0.7, 0.5];
  for (let i = 0; i < peaks.length; i += 1) {
    const x = (i / (peaks.length - 1)) * (W + 80) - 40;
    const y = baseY - peaks[(i + seed) % peaks.length] * amp;
    if (i === 0) ctx.lineTo(x, y);
    else {
      const px = ((i - 0.5) / (peaks.length - 1)) * (W + 80) - 40;
      ctx.quadraticCurveTo(px, baseY - amp * 0.16, x, y);
    }
  }
  ctx.lineTo(W + 20, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, x, y, r, lit, time, seed) {
  if (lit > 0.05) {
    const flicker = 0.9 + 0.1 * Math.sin(time * 9 + seed * 3.1);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 4.4 * flicker);
    glow.addColorStop(0, 'rgba(255,196,92,' + 0.55 * lit + ')');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  }
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fillStyle = lit > 0.4 ? '#ffca6a' : '#c9a06a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,58,24,0.85)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.42, r, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(160,74,30,0.55)';
  ctx.stroke();
  ctx.fillStyle = '#7a3a18';
  ctx.fillRect(x - r * 0.4, y - r - 3, r * 0.8, 4);
  ctx.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 4);
  ctx.strokeStyle = '#b3543f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + r + 3);
  ctx.lineTo(x, y + r + 11);
  ctx.stroke();
}

function drawStall(ctx, x, baseY, w, awning, pal, time, seed) {
  const lit = 0.25 + pal.dusk * 0.75;
  // Tiang dan lantai lapak terapung.
  ctx.fillStyle = 'rgba(24,18,34,0.92)';
  ctx.fillRect(x + 6, baseY - 92, 7, 92);
  ctx.fillRect(x + w - 13, baseY - 92, 7, 92);
  ctx.fillRect(x - 8, baseY - 8, w + 16, 10);
  // Dinding belakang hangat.
  ctx.fillStyle = 'rgba(66,40,44,0.95)';
  ctx.fillRect(x + 10, baseY - 84, w - 20, 76);
  ctx.fillStyle = 'rgba(255,186,96,' + (0.25 + pal.dusk * 0.55) + ')';
  ctx.fillRect(x + 16, baseY - 78, w - 32, 62);
  // Keranjang dan guci siluet.
  ctx.fillStyle = 'rgba(52,30,26,0.95)';
  for (let i = 0; i < 4; i += 1) {
    const cx = x + 24 + i * ((w - 48) / 3);
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 26, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 15, baseY - 30, 30, 5);
  }
  // Atap tenda bergaris.
  const roofY = baseY - 92;
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? awning : '#f2e3c2';
    ctx.beginPath();
    const x0 = x - 14 + i * ((w + 28) / 6);
    const x1 = x - 14 + (i + 1) * ((w + 28) / 6);
    ctx.moveTo(x0, roofY + 16);
    ctx.lineTo(x0 + 12, roofY - 22);
    ctx.lineTo(x1 + 12, roofY - 22);
    ctx.lineTo(x1, roofY + 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(24,18,34,0.9)';
  ctx.fillRect(x - 2, roofY - 27, w + 16, 6);
  // Lentera gantung di bawah atap.
  drawLantern(ctx, x + w * 0.28, roofY + 30, 10, lit, time, seed);
  drawLantern(ctx, x + w * 0.72, roofY + 30, 10, lit, time, seed + 5);
}

function drawPalm(ctx, x, baseY, h, lean, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + lean * 0.4, baseY - h * 0.6, x + lean, baseY - h);
  ctx.stroke();
  ctx.lineWidth = 5;
  const topX = x + lean;
  const topY = baseY - h;
  for (let i = 0; i < 7; i += 1) {
    const a = -Math.PI * 0.92 + i * (Math.PI * 0.85 / 6);
    const len = 64 + (i % 3) * 16;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * len * 0.6, topY + Math.sin(a) * len * 0.55 - 12,
      topX + Math.cos(a) * len, topY + Math.sin(a) * len + 26,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawFarBank(ctx, world, pal) {
  mountainLayer(ctx, WATER_Y - 4, 215, pal.far, 2, 0.75);
  mountainLayer(ctx, WATER_Y - 2, 138, pal.near, 5, 0.92);
  // Tepi jauh: lapak pasar terapung di kiri dan kanan, tengah terbuka.
  drawStall(ctx, 26, WATER_Y - 2, 196, '#b3543f', pal, world.time, 1);
  drawStall(ctx, 238, WATER_Y - 2, 158, '#3f7d6e', pal, world.time, 7);
  drawStall(ctx, W - 392, WATER_Y - 2, 158, '#c98f2a', pal, world.time, 13);
  drawStall(ctx, W - 218, WATER_Y - 2, 192, '#7a4a7e', pal, world.time, 19);
  drawPalm(ctx, 16, WATER_Y - 2, 168, 42, 'rgba(22,26,40,0.95)');
  drawPalm(ctx, W - 8, WATER_Y - 2, 186, -48, 'rgba(22,26,40,0.95)');
  drawPalm(ctx, 428, WATER_Y - 2, 96, 24, 'rgba(28,30,48,0.8)');
  drawPalm(ctx, W - 452, WATER_Y - 2, 88, -20, 'rgba(28,30,48,0.8)');

  // Renteng lentera melengkung di atas pasar.
  const lit = 0.25 + pal.dusk * 0.75;
  const strings = [[70, WATER_Y - 150, 560, WATER_Y - 168], [720, WATER_Y - 168, W - 70, WATER_Y - 150]];
  for (const [x0, y0, x1, y1] of strings) {
    ctx.strokeStyle = 'rgba(26,20,38,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 56, x1, y1);
    ctx.stroke();
    for (let i = 1; i < 9; i += 1) {
      const t = i / 9;
      const lx = lerp(lerp(x0, (x0 + x1) / 2, t), lerp((x0 + x1) / 2, x1, t), t);
      const ly = lerp(lerp(y0, Math.max(y0, y1) + 56, t), lerp(Math.max(y0, y1) + 56, y1, t), t);
      drawLantern(ctx, lx, ly + 13, 8.5, lit, world.time, i * 2.3 + x0);
    }
  }
}

function drawWater(ctx, world, pal) {
  // Bawah air: gradasi kedalaman.
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, mix(pal.waterTop, pal.waterDeep, 0.55));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sinar matahari menembus air.
  ctx.save();
  ctx.globalAlpha = 0.1 + (1 - pal.dusk) * 0.12;
  ctx.fillStyle = '#ffe9b8';
  for (let i = 0; i < 5; i += 1) {
    const rx = pal.sunX - 220 + i * 110 + Math.sin(world.time * 0.5 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y);
    ctx.lineTo(rx + 44, WATER_Y);
    ctx.lineTo(rx + 130, BED_Y);
    ctx.lineTo(rx + 40, BED_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Dasar sungai berpasir dan batu.
  ctx.fillStyle = mix(pal.waterDeep, '#0d1a2c', 0.45);
  ctx.beginPath();
  ctx.moveTo(0, BED_Y + 16);
  for (let x = 0; x <= W; x += 80) {
    ctx.quadraticCurveTo(x + 40, BED_Y - 8 + Math.sin(x * 0.02) * 10, x + 80, BED_Y + 12);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(180,200,205,0.16)';
  for (let i = 0; i < 26; i += 1) {
    const rx = (i * 197) % W;
    const ry = BED_Y + 14 + ((i * 61) % 30);
    ctx.beginPath();
    ctx.ellipse(rx, ry, 16 + (i % 4) * 9, 6 + (i % 3) * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tanaman air bergoyang.
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i += 1) {
    const px = 30 + ((i * 173) % (W - 60));
    const ph = 54 + ((i * 47) % 92);
    const sway = Math.sin(world.time * 1.1 + i * 1.6) * 12;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(64,140,96,0.75)' : 'rgba(42,104,82,0.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px, BED_Y + 22);
    ctx.quadraticCurveTo(px + sway * 0.4, BED_Y + 22 - ph * 0.6, px + sway, BED_Y + 22 - ph);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(px + 9, BED_Y + 22);
    ctx.quadraticCurveTo(px + 9 - sway * 0.3, BED_Y + 22 - ph * 0.45, px + 9 - sway * 0.7, BED_Y + 22 - ph * 0.78);
    ctx.stroke();
  }
  ctx.restore();

  // Kilau matahari dan pantulan lentera di permukaan.
  ctx.save();
  for (let i = 0; i < 34; i += 1) {
    const gy = WATER_Y + 8 + i * 5.2;
    const spread = 26 + i * 5.5;
    const gx = pal.sunX + Math.sin(i * 12.9 + world.time * 1.7) * spread * 0.62;
    const gw = 16 + ((i * 37) % 46) * (0.5 + i / 40);
    ctx.fillStyle = 'rgba(255,' + Math.round(196 - i * 1.6) + ',110,' + (0.34 - i * 0.007) + ')';
    ctx.beginPath();
    ctx.ellipse(gx, gy, gw, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const lanternXs = [110, 300, W - 320, W - 130];
  for (const lx of lanternXs) {
    for (let i = 0; i < 9; i += 1) {
      const ly = WATER_Y + 12 + i * 13;
      const wob = Math.sin(world.time * 2.4 + i * 1.8 + lx) * (4 + i * 1.6);
      ctx.fillStyle = 'rgba(255,186,92,' + (0.3 * pal.dusk + 0.06) * (1 - i / 11) + ')';
      ctx.beginPath();
      ctx.ellipse(lx + wob, ly, 13 - i * 0.7, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Gelombang permukaan.
  ctx.save();
  for (let row = 0; row < 4; row += 1) {
    const wy = WATER_Y + 2 + row * 15;
    ctx.strokeStyle = 'rgba(255,240,210,' + (0.4 - row * 0.09) + ')';
    ctx.lineWidth = row === 0 ? 2.6 : 1.7;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = wy + Math.sin(x * 0.022 + world.time * (1.6 + row * 0.4) + row * 2) * 2.6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Riak dari cipratan dan umpan.
  ctx.save();
  for (const r of world.ripples) {
    ctx.strokeStyle = 'rgba(255,246,220,' + 0.55 * r.life + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- ikan ----

export function drawFishShape(ctx, sp, x, y, dir, scale, phase, alpha) {
  const L = sp.size * scale;
  const tall = sp.shape === 'round' ? 0.52 : sp.shape === 'long' ? 0.3 : sp.shape === 'catfish' ? 0.36 : 0.4;
  const Hh = L * tall;
  const wag = Math.sin(phase) * 0.24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (alpha !== undefined) ctx.globalAlpha = alpha;

  if (sp.shape === 'boot') {
    ctx.fillStyle = sp.body;
    ctx.beginPath();
    ctx.moveTo(-L * 0.16, -Hh * 0.85);
    ctx.lineTo(L * 0.16, -Hh * 0.85);
    ctx.lineTo(L * 0.16, Hh * 0.28);
    ctx.quadraticCurveTo(L * 0.52, Hh * 0.34, L * 0.52, Hh * 0.72);
    ctx.lineTo(-L * 0.16, Hh * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sp.fin;
    ctx.fillRect(-L * 0.2, Hh * 0.66, L * 0.76, Hh * 0.2);
    ctx.fillRect(-L * 0.2, -Hh * 0.95, L * 0.4, Hh * 0.16);
    ctx.restore();
    return;
  }
  if (sp.shape === 'can') {
    ctx.fillStyle = sp.body;
    roundRect(ctx, -L * 0.3, -Hh * 0.62, L * 0.6, Hh * 1.24, 5);
    ctx.fill();
    ctx.fillStyle = sp.stripe;
    ctx.fillRect(-L * 0.3, -Hh * 0.18, L * 0.6, Hh * 0.4);
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -Hh * 0.62, L * 0.3, Hh * 0.14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Ekor berayun.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.56, -Hh * 0.36 + wag * Hh, -L * 0.68, -Hh * 0.64 + wag * Hh * 1.5);
  ctx.quadraticCurveTo(-L * 0.58, wag * Hh * 1.2, -L * 0.68, Hh * 0.64 + wag * Hh * 1.5);
  ctx.quadraticCurveTo(-L * 0.54, Hh * 0.34 + wag * Hh, -L * 0.38, 0);
  ctx.closePath();
  ctx.fill();

  // Sirip punggung dan perut.
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.92, L * 0.22, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.18, -Hh * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-L * 0.1, Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.08, Hh * 0.82, L * 0.24, Hh * 0.38);
  ctx.quadraticCurveTo(0, Hh * 0.3, -L * 0.1, Hh * 0.42);
  ctx.fill();

  // Badan.
  const bodyGrad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  bodyGrad.addColorStop(0, sp.body);
  bodyGrad.addColorStop(0.62, sp.body);
  bodyGrad.addColorStop(1, sp.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.44, 0);
  ctx.quadraticCurveTo(-L * 0.2, -Hh * 0.58, L * 0.14, -Hh * 0.5);
  ctx.quadraticCurveTo(L * 0.44, -Hh * 0.36, L * 0.52, -Hh * 0.05);
  ctx.quadraticCurveTo(L * 0.54, Hh * 0.14, L * 0.4, Hh * 0.34);
  ctx.quadraticCurveTo(L * 0.05, Hh * 0.58, -L * 0.24, Hh * 0.42);
  ctx.quadraticCurveTo(-L * 0.42, Hh * 0.24, -L * 0.44, 0);
  ctx.closePath();
  ctx.fill();

  // Corak: garis tegak atau bercak, terpotong bentuk badan.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sp.stripe;
  if (sp.id === 'koi') {
    ctx.globalAlpha = 0.92;
    for (const [bx, by, br] of [[-0.2, -0.12, 0.17], [0.08, 0.14, 0.2], [0.34, -0.2, 0.13]]) {
      ctx.beginPath();
      ctx.ellipse(L * bx, Hh * by, L * br, Hh * br * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.id === 'toman' || sp.id === 'arwana') {
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.ellipse(L * (-0.3 + i * 0.17), 0, L * 0.045, Hh * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.34;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(L * (-0.26 + i * 0.2), 0, L * 0.05, Hh * 0.56, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Kilau sisik.
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(L * 0.05, -Hh * 0.26, L * 0.34, Hh * 0.16, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sirip dada.
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, Hh * 0.12);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.52, -L * 0.1, Hh * 0.56);
  ctx.quadraticCurveTo(L * 0.02, Hh * 0.2, L * 0.16, Hh * 0.12);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Kumis lele dan patin.
  if (sp.shape === 'catfish') {
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(1.6, L * 0.022);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, Hh * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.72, Hh * 0.3 * s, L * 0.88, Hh * (0.12 + wag * 0.4) * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.16 * s);
      ctx.quadraticCurveTo(L * 0.64, Hh * 0.5 * s, L * 0.74, Hh * 0.72 * s);
      ctx.stroke();
    }
  }

  // Insang, mulut, mata.
  ctx.strokeStyle = 'rgba(20,24,32,0.4)';
  ctx.lineWidth = Math.max(1.4, L * 0.02);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.34, -1.15, 1.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L * 0.5, Hh * 0.06, L * 0.045, 0.4, 2.4);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.38, -Hh * 0.16, Math.max(2.6, L * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16202c';
  ctx.beginPath();
  ctx.arc(L * 0.395, -Hh * 0.16, Math.max(1.5, L * 0.026), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFishInWater(ctx, world, fish) {
  let y = fish.y;
  let tilt = 0;
  if (fish.jump > 0) {
    const t = fish.jump;
    y = WATER_Y - Math.sin(t * Math.PI) * 74;
    tilt = (0.5 - t) * 1.5 * fish.dir;
  }
  // Bayangan di permukaan untuk ikan dangkal.
  if (fish.species.depth < 0.4 && fish.jump === 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(16,26,44,0.28)';
    ctx.beginPath();
    ctx.ellipse(fish.x, WATER_Y + 7, fish.species.size * fish.scale * 0.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(fish.x, y);
  ctx.rotate(tilt);
  ctx.translate(-fish.x, -y);
  const depthAlpha = fish.state === 'hooked' || fish.state === 'approach' ? 1 : 0.82;
  drawFishShape(ctx, fish.species, fish.x, y, fish.dir, fish.scale, fish.phase, depthAlpha);
  ctx.restore();
}

// ---- perahu dan nelayan ----

function drawBoat(ctx, world, pal) {
  const bx = world.boatX;
  const bob = Math.sin(world.time * 1.35) * 3.2;
  const tilt = Math.sin(world.time * 1.1) * 0.012 + world.boatDir * 0.014;
  const baseY = WATER_Y + 6 + bob;
  ctx.save();
  ctx.translate(bx, baseY);
  ctx.rotate(tilt);

  // Bayangan dan riak lambung.
  ctx.fillStyle = 'rgba(14,22,40,0.35)';
  ctx.beginPath();
  ctx.ellipse(10, 30, 168, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiang lentera di buritan.
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-118, -6);
  ctx.quadraticCurveTo(-126, -78, -108, -128);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-108, -128);
  ctx.lineTo(-78, -120);
  ctx.stroke();
  drawLantern(ctx, -74, -98, 15, 0.3 + pal.dusk * 0.7, world.time, 3);

  // Lambung kayu.
  const hull = ctx.createLinearGradient(0, -26, 0, 40);
  hull.addColorStop(0, '#8a5a34');
  hull.addColorStop(0.55, '#6d4226');
  hull.addColorStop(1, '#4c2c18');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-152, -24);
  ctx.quadraticCurveTo(-138, 22, -84, 34);
  ctx.quadraticCurveTo(0, 46, 96, 32);
  ctx.quadraticCurveTo(156, 20, 176, -34);
  ctx.quadraticCurveTo(120, -16, 40, -12);
  ctx.quadraticCurveTo(-80, -10, -152, -24);
  ctx.closePath();
  ctx.fill();
  // Papan lambung.
  ctx.strokeStyle = 'rgba(46,26,14,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-146 + i * 6, -8 + i * 13);
    ctx.quadraticCurveTo(10, 8 + i * 13, 162 - i * 10, -18 + i * 12);
    ctx.stroke();
  }
  // Bibir perahu dicat merah.
  ctx.strokeStyle = '#b3543f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-152, -24);
  ctx.quadraticCurveTo(-40, -8, 60, -13);
  ctx.quadraticCurveTo(130, -17, 176, -34);
  ctx.stroke();
  // Haluan melengkung.
  ctx.strokeStyle = '#7a4a28';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(168, -30);
  ctx.quadraticCurveTo(192, -52, 188, -78);
  ctx.stroke();

  // Keranjang ikan di tengah perahu.
  ctx.fillStyle = '#a87c46';
  ctx.beginPath();
  ctx.moveTo(-58, -14);
  ctx.lineTo(6, -14);
  ctx.lineTo(-4, 16);
  ctx.lineTo(-48, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,28,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-56 + i * 3, -6 + i * 7);
    ctx.lineTo(4 - i * 3, -6 + i * 7);
    ctx.stroke();
  }
  if (world.basket.length > 0) {
    const top = world.basket[world.basket.length - 1];
    drawFishShape(ctx, top.species, -26, -22, 1, 0.52, world.time * 6, 1);
  }

  // Nelayan bercaping duduk memegang joran.
  const nx = 58;
  const ny = -14;
  // Kaki bersila.
  ctx.fillStyle = '#3d4a5e';
  ctx.beginPath();
  ctx.ellipse(nx + 4, ny + 4, 34, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Badan: baju lurik.
  const shirt = ctx.createLinearGradient(nx, ny - 78, nx, ny);
  shirt.addColorStop(0, '#c9573f');
  shirt.addColorStop(1, '#9c3d2a');
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.moveTo(nx - 22, ny + 2);
  ctx.quadraticCurveTo(nx - 26, ny - 52, nx - 8, ny - 72);
  ctx.quadraticCurveTo(nx + 16, ny - 80, nx + 24, ny - 58);
  ctx.quadraticCurveTo(nx + 28, ny - 26, nx + 22, ny + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(nx - 20 + i * 4, ny - 44 + i * 15);
    ctx.quadraticCurveTo(nx + 2, ny - 38 + i * 15, nx + 24 - i * 2, ny - 46 + i * 15);
    ctx.stroke();
  }
  // Lengan menuju gagang joran.
  const handX = nx + 52;
  const handY = ny - 52;
  ctx.strokeStyle = '#b97a52';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(nx + 18, ny - 62);
  ctx.quadraticCurveTo(nx + 40, ny - 48, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#a84a34';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(nx + 18, ny - 62);
  ctx.quadraticCurveTo(nx + 30, ny - 56, nx + 38, ny - 52);
  ctx.stroke();
  // Kepala dan caping.
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath();
  ctx.arc(nx + 4, ny - 88, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.arc(nx + 13, ny - 86, 2.2, 0, Math.PI * 2);
  ctx.fill();
  const caping = ctx.createLinearGradient(nx - 40, ny - 118, nx + 44, ny - 92);
  caping.addColorStop(0, '#e3c078');
  caping.addColorStop(1, '#b98f46');
  ctx.fillStyle = caping;
  ctx.beginPath();
  ctx.moveTo(nx - 44, ny - 92);
  ctx.quadraticCurveTo(nx + 2, ny - 132, nx + 48, ny - 92);
  ctx.quadraticCurveTo(nx + 2, ny - 82, nx - 44, ny - 92);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,88,36,0.7)';
  ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(nx + 2, ny - 124);
    ctx.lineTo(nx + 2 + i * 20, ny - 90);
    ctx.stroke();
  }

  ctx.restore();
  return { handX: bx + 110, handY: baseY - 66 };
}

function drawRodAndLine(ctx, world, hand) {
  const tip = world.rodTip();
  const tipY = tip.y + Math.sin(world.time * 1.35) * 3.2;
  // Joran melengkung.
  ctx.save();
  ctx.strokeStyle = world.rodIndex === 2 ? '#7a4a7e' : world.rodIndex === 1 ? '#8a5a2a' : '#a87c46';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(hand.handX - 26, hand.handY + 12);
  ctx.quadraticCurveTo(
    (hand.handX + tip.x) / 2, Math.min(hand.handY, tipY) - 34 + tip.bend * 66,
    tip.x, tipY,
  );
  ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = 'rgba(255,230,190,0.75)';
  ctx.beginPath();
  ctx.moveTo(hand.handX - 26, hand.handY + 10);
  ctx.quadraticCurveTo((hand.handX + tip.x) / 2, Math.min(hand.handY, tipY) - 36 + tip.bend * 66, tip.x, tipY - 1);
  ctx.stroke();
  // Gulungan reel.
  ctx.fillStyle = '#33404f';
  ctx.beginPath();
  ctx.arc(hand.handX + 4, hand.handY + 12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(hand.handX + 4, hand.handY + 12, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tali ke umpan atau ikan.
  let end = null;
  if (world.phase === 'cast' || world.phase === 'wait' || world.phase === 'bite') {
    end = { x: world.bobber.x, y: world.phase === 'cast' ? world.bobber.y : WATER_Y + world.bobber.sunk * 0.4 };
  } else if (world.phase === 'fight' && world.hooked) {
    end = { x: world.hooked.x - world.hooked.species.size * world.hooked.scale * 0.42, y: world.hooked.y - 4 };
  } else if (world.phase === 'ready' || world.phase === 'charge') {
    end = { x: tip.x + 6, y: tipY + 44 + Math.sin(world.time * 2) * 4 };
  }
  if (end) {
    const sag = world.phase === 'fight' ? 4 : 26;
    ctx.save();
    ctx.strokeStyle = 'rgba(20,26,40,0.55)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tipY);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tipY, end.y) + sag, end.x, end.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,230,0.95)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tipY);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tipY, end.y) + sag, end.x, end.y);
    ctx.stroke();
    ctx.restore();
  }

  // Pelampung.
  if (world.phase === 'cast' || world.phase === 'wait' || world.phase === 'bite') {
    const bx = world.bobber.x;
    const by = world.phase === 'cast' ? world.bobber.y : WATER_Y + world.bobber.sunk * 0.55 + Math.sin(world.time * 3) * 1.6;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, 9, Math.PI, 0);
    ctx.fillStyle = '#d94f3f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI);
    ctx.fillStyle = '#fff6e0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,20,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.stroke();
    if (world.hasBobber) drawLantern(ctx, bx, by - 16, 6, 0.9, world.time, 8);
    ctx.restore();
  }

  // Tanda seru sambaran.
  if (world.phase === 'bite') {
    const bx = world.bobber.x;
    const bounce = Math.abs(Math.sin(world.time * 10)) * 10;
    ctx.save();
    ctx.translate(bx, WATER_Y - 78 - bounce);
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = '#7a3a10';
    ctx.lineWidth = 3;
    roundRect(ctx, -17, -30, 34, 46, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.lineTo(0, 30);
    ctx.lineTo(9, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    text(ctx, '!', 0, -8, 38, '#7a2c10', 'center', true);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  ctx.save();
  for (const p of world.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    if (p.kind === 'bubble') {
      ctx.strokeStyle = 'rgba(220,242,250,' + 0.65 * a + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,246,224,' + 0.9 * a + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const f of world.floaters) {
    ctx.save();
    ctx.globalAlpha = clamp(f.life / 1.2, 0, 1);
    ctx.font = 'bold 25px ' + FONT;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(24,16,32,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  ctx.restore();
}

function drawRain(ctx, world) {
  if (world.rain <= 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(200,224,244,0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 130; i += 1) {
    const rx = ((i * 167 + world.time * 260) % (W + 120)) - 60;
    const ry = ((i * 113 + world.time * 640) % (WATER_Y + 60));
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 22);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(40,52,84,0.22)';
  ctx.fillRect(0, 0, W, WATER_Y);
  ctx.restore();
}

function drawPassBoat(ctx, world, pal) {
  const pb = world.passBoat;
  if (!pb.active) return;
  const y = WATER_Y - 4 + Math.sin(world.time * 1.2) * 2;
  ctx.save();
  ctx.translate(pb.x, y);
  ctx.fillStyle = 'rgba(26,22,42,0.92)';
  ctx.beginPath();
  ctx.moveTo(-96, -8);
  ctx.quadraticCurveTo(-70, 14, 0, 16);
  ctx.quadraticCurveTo(80, 14, 108, -16);
  ctx.quadraticCurveTo(40, -4, -96, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-40, -46, 74, 38);
  ctx.beginPath();
  ctx.moveTo(-52, -46);
  ctx.lineTo(0, -74);
  ctx.lineTo(46, -46);
  ctx.closePath();
  ctx.fillStyle = 'rgba(120,62,52,0.95)';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,196,110,' + (0.35 + pal.dusk * 0.6) + ')';
  ctx.fillRect(-30, -38, 18, 22);
  ctx.fillRect(2, -38, 18, 22);
  drawLantern(ctx, 92, -34, 9, 0.3 + pal.dusk * 0.7, world.time, 21);
  ctx.restore();
}

// ---- HUD ----

function hudChip(ctx, x, y, w, label, value, accent) {
  roundRect(ctx, x, y, w, 52, 12);
  ctx.fillStyle = 'rgba(22,17,36,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, x + 14, y + 15, 12.5, '#cdbb96', 'left', true);
  text(ctx, value, x + 14, y + 36, 21, accent || '#fff6e0', 'left', true);
}

function drawHUD(ctx, world) {
  // Kiri: hari, jam, target.
  hudChip(ctx, 18, 14, 196, 'HARI ' + world.day + '  -  ' + world.clockText(), 'Target ' + world.target + ' koin', '#ffe9a8');
  const prog = clamp((world.earnedToday + world.basketValue) / world.target, 0, 1);
  roundRect(ctx, 18, 72, 196, 13, 6);
  ctx.fillStyle = 'rgba(22,17,36,0.8)';
  ctx.fill();
  roundRect(ctx, 20, 74, Math.max(8, 192 * prog), 9, 4);
  ctx.fillStyle = prog >= 1 ? '#7ed957' : '#f2c14e';
  ctx.fill();
  text(ctx, Math.round(prog * 100) + '%', 216, 79, 14, '#fff6e0', 'left', true);

  // Tengah: tangkapan dan keranjang.
  hudChip(ctx, 452, 14, 172, 'TANGKAPAN HARI INI', world.caughtToday + ' ikan', '#bfe8ff');
  hudChip(ctx, 638, 14, 196, 'KERANJANG (BELUM DIJUAL)', world.basket.length + ' ikan - ' + world.basketValue + ' koin', '#ffd9a0');

  // Kanan: koin dan umpan.
  hudChip(ctx, 1052, 14, 210, 'KOIN', String(world.coins), '#ffd94d');
  const baitY = 76;
  roundRect(ctx, 952, baitY, 310, 46, 12);
  ctx.fillStyle = 'rgba(22,17,36,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  BAITS.forEach((b, i) => {
    const cx = 968 + i * 100;
    const active = i === world.baitIndex;
    if (active) {
      roundRect(ctx, cx - 6, baitY + 6, 94, 34, 9);
      ctx.fillStyle = 'rgba(242,193,78,0.28)';
      ctx.fill();
      ctx.strokeStyle = '#f2c14e';
      ctx.stroke();
    }
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(cx + 8, baitY + 23, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, (i + 1) + ' ' + b.name.split(' ')[0], cx + 20, baitY + 16, 13, active ? '#fff6e0' : '#cdbb96', 'left', true);
    text(ctx, 'x' + world.baitCounts[i], cx + 20, baitY + 32, 13, active ? '#ffd94d' : '#9a8c72', 'left', true);
  });

  // Pesan permainan.
  if (world.messageTime > 0 && world.message) {
    ctx.save();
    ctx.globalAlpha = clamp(world.messageTime / 0.6, 0, 1);
    ctx.font = 'bold 21px ' + FONT;
    const tw = ctx.measureText(world.message).width;
    roundRect(ctx, W / 2 - tw / 2 - 22, 96, tw + 44, 42, 21);
    ctx.fillStyle = 'rgba(22,17,36,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.6)';
    ctx.stroke();
    text(ctx, world.message, W / 2, 118, 21, '#fff6e0', 'center', true);
    ctx.restore();
  }

  drawPhasePrompt(ctx, world);
}

function drawPhasePrompt(ctx, world) {
  if (world.overlay || world.screen !== SCREEN_PLAY) return;
  const y = H - 34;
  let hint = '';
  if (world.phase === 'ready') hint = 'Tahan SPACE / klik: isi tenaga lemparan   -   A/D: geser perahu   -   B: toko   -   L: log';
  else if (world.phase === 'charge') hint = 'Lepas untuk melempar. Makin jauh, makin dalam umpan turun.';
  else if (world.phase === 'wait') hint = 'Tunggu... perhatikan pelampung. Titik kecil berarti ikan mencicipi umpan.';
  else if (world.phase === 'bite') hint = 'SEKARANG! Tekan SPACE / klik untuk menyentak!';
  else if (world.phase === 'fight') hint = world.fight.surge > 0 ? 'IKAN MELAWAN - LEPAS SPACE agar tali tidak putus!' : 'Ikan tenang - TAHAN SPACE untuk menggulung!';
  else if (world.phase === 'caught') hint = 'Dapat! Ikan masuk keranjang. Jual di toko (B) sebelum senja habis.';
  if (!hint) return;
  ctx.font = 'bold 19px ' + FONT;
  const tw = ctx.measureText(hint).width;
  roundRect(ctx, W / 2 - tw / 2 - 24, y - 22, tw + 48, 42, 21);
  ctx.fillStyle = world.phase === 'bite' ? 'rgba(122,44,16,0.92)' : 'rgba(22,17,36,0.82)';
  ctx.fill();
  ctx.strokeStyle = world.phase === 'bite' ? '#ffd94d' : 'rgba(242,193,78,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, hint, W / 2, y, 19, '#fff6e0', 'center', true);

  // Meter tenaga lemparan.
  if (world.phase === 'charge') {
    const mx = W / 2 - 230;
    const my = H - 118;
    text(ctx, 'TENAGA LEMPARAN', W / 2, my - 24, 16, '#ffe9a8', 'center', true);
    roundRect(ctx, mx, my, 460, 30, 15);
    ctx.fillStyle = 'rgba(22,17,36,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.7)';
    ctx.stroke();
    const grad = ctx.createLinearGradient(mx, 0, mx + 460, 0);
    grad.addColorStop(0, '#7ed957');
    grad.addColorStop(0.55, '#f2c14e');
    grad.addColorStop(1, '#e8563f');
    roundRect(ctx, mx + 4, my + 4, 452 * (world.power / 100), 22, 11);
    ctx.fillStyle = grad;
    ctx.fill();
    text(ctx, Math.round(world.power) + '%', W / 2, my + 15, 19, '#241a30', 'center', true);
  }

  // Meter tegangan dan progres saat bertarung.
  if (world.phase === 'fight') {
    const mx = W / 2 - 260;
    const my = H - 132;
    panel(ctx, mx - 26, my - 52, 572, 104, 0.85);
    text(ctx, 'TEGANGAN TALI', mx, my - 30, 15, '#cdbb96', 'left', true);
    text(ctx, world.fight.surge > 0 ? 'MELAWAN!' : 'tenang', mx + 520, my - 30, 16, world.fight.surge > 0 ? '#ff8a6a' : '#9fe8a8', 'right', true);
    roundRect(ctx, mx, my - 16, 520, 24, 12);
    ctx.fillStyle = 'rgba(10,8,20,0.9)';
    ctx.fill();
    const zones = [[0, 0.55, '#57b95e'], [0.55, 0.8, '#f2c14e'], [0.8, 1, '#e8563f']];
    for (const [z0, z1, color] of zones) {
      ctx.save();
      roundRect(ctx, mx, my - 16, 520, 24, 12);
      ctx.clip();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(mx + 520 * z0, my - 16, 520 * (z1 - z0), 24);
      ctx.restore();
    }
    const tw2 = 520 * (world.fight.tension / 100);
    roundRect(ctx, mx + 3, my - 13, Math.max(10, tw2 - 6), 18, 9);
    ctx.fillStyle = world.fight.tension > 80 ? '#ff5a3f' : world.fight.tension > 55 ? '#f2c14e' : '#7ed957';
    ctx.fill();
    text(ctx, 'IKAN MENDEKAT KE PERAHU', mx, my + 24, 15, '#cdbb96', 'left', true);
    roundRect(ctx, mx, my + 36, 520, 16, 8);
    ctx.fillStyle = 'rgba(10,8,20,0.9)';
    ctx.fill();
    roundRect(ctx, mx + 3, my + 39, Math.max(8, 514 * (world.fight.progress / 100)), 10, 5);
    ctx.fillStyle = '#6ec6e8';
    ctx.fill();
    if (world.fight.danger > 0.05) {
      text(ctx, 'TALI MAU PUTUS!', W / 2, my - 74, 30, '#ff5a3f', 'center', true);
    }
  }
}

// ---- panel toko, log, judul, ringkasan ----

function drawLogPanel(ctx, world, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, 'LOG TANGKAPAN HARI INI', x + 28, y + 38, 24, '#ffe9a8', 'left', true);
  text(ctx, world.caughtToday + ' ikan - nilai ' + (world.earnedToday + world.basketValue) + ' koin', x + w - 28, y + 38, 18, '#cdbb96', 'right', true);
  ctx.strokeStyle = 'rgba(242,193,78,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 62);
  ctx.lineTo(x + w - 28, y + 62);
  ctx.stroke();
  if (world.log.length === 0) {
    text(ctx, 'Belum ada tangkapan. Lempar umpan pertamamu!', x + w / 2, y + 130, 20, '#cdbb96', 'center');
    return;
  }
  const rows = world.log.slice(-8).reverse();
  rows.forEach((c, i) => {
    const ry = y + 96 + i * 54;
    if (i % 2 === 0) {
      roundRect(ctx, x + 16, ry - 24, w - 32, 48, 10);
      ctx.fillStyle = 'rgba(255,246,224,0.06)';
      ctx.fill();
    }
    drawFishShape(ctx, c.species, x + 74, ry, 1, 0.62, i * 1.7, 1);
    text(ctx, c.species.name, x + 140, ry - 9, 20, '#fff6e0', 'left', true);
    text(ctx, c.time + ' - ' + c.kg.toFixed(2) + ' kg', x + 140, ry + 13, 15, '#cdbb96', 'left');
    text(ctx, c.value + ' koin', x + w - 28, ry, 21, '#ffd94d', 'right', true);
  });
  const footY = y + h - 34;
  text(ctx, 'Di keranjang: ' + world.basket.length + ' ikan (' + world.basketValue + ' koin)', x + 28, footY, 18, '#ffd9a0', 'left', true);
  text(ctx, 'Sudah terjual: ' + world.earnedToday + ' koin', x + w - 28, footY, 18, '#9fe8a8', 'right', true);
}

function drawShop(ctx, world, selected) {
  const { x, y, w, rowH, rowsY } = SHOP_LAYOUT;
  panel(ctx, x, y, w, 560, 0.92);
  text(ctx, 'TOKO PASAR TERAPUNG', x + 28, y + 40, 27, '#ffe9a8', 'left', true);
  text(ctx, 'Koin: ' + world.coins, x + w - 28, y + 40, 24, '#ffd94d', 'right', true);
  text(ctx, 'Jual hasil tangkapan, beli umpan dan joran yang lebih baik.', x + 28, y + 74, 16.5, '#cdbb96', 'left');

  // Tombol jual semua.
  const sellY = y + 94;
  const sellActive = selected === -1;
  roundRect(ctx, x + 24, sellY, w - 48, 52, 13);
  ctx.fillStyle = world.basket.length > 0 ? 'rgba(87,150,70,0.9)' : 'rgba(70,64,84,0.85)';
  ctx.fill();
  ctx.strokeStyle = sellActive ? '#ffd94d' : 'rgba(255,246,224,0.4)';
  ctx.lineWidth = sellActive ? 3 : 1.6;
  ctx.stroke();
  text(ctx, 'JUAL SEMUA IKAN DI KERANJANG', x + 44, sellY + 26, 20, '#ffffff', 'left', true);
  text(ctx, '+' + world.basketValue + ' koin', x + w - 44, sellY + 26, 22, '#ffe9a8', 'right', true);

  const items = world.shopItems();
  items.forEach((item, i) => {
    const ry = rowsY + i * rowH;
    const active = selected === i;
    roundRect(ctx, x + 24, ry, w - 48, rowH - 12, 13);
    ctx.fillStyle = active ? 'rgba(242,193,78,0.2)' : 'rgba(255,246,224,0.05)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd94d' : 'rgba(242,193,78,0.3)';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    if (i < 3) {
      ctx.fillStyle = BAITS[i].color;
      ctx.beginPath();
      ctx.arc(x + 58, ry + 31, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,246,224,0.7)';
      ctx.stroke();
    } else if (i === 3) {
      ctx.strokeStyle = '#a87c46';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 42, ry + 48);
      ctx.quadraticCurveTo(x + 58, ry + 16, x + 78, ry + 10);
      ctx.stroke();
    } else {
      drawLantern(ctx, x + 58, ry + 32, 12, 0.95, world.time, 4);
    }
    text(ctx, item.name, x + 92, ry + 22, 21, item.can ? '#fff6e0' : '#9a8c72', 'left', true);
    text(ctx, item.desc, x + 92, ry + 45, 15, '#cdbb96', 'left');
    if (item.can) {
      text(ctx, item.price + ' koin', x + w - 44, ry + 31, 21, world.coins >= item.price ? '#ffd94d' : '#ff8a6a', 'right', true);
    } else {
      text(ctx, 'DIMILIKI', x + w - 44, ry + 31, 16, '#9fe8a8', 'right', true);
    }
  });

  text(ctx, 'Panah atas/bawah + ENTER atau klik untuk membeli. B / ESC untuk tutup.', x + w / 2, y + 532, 15.5, '#cdbb96', 'center');
  drawLogPanel(ctx, world, LOG_LAYOUT.x, LOG_LAYOUT.y, LOG_LAYOUT.w, LOG_LAYOUT.h);
}

function drawTitle(ctx, world) {
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(18,12,34,0.34)');
  shade.addColorStop(0.5, 'rgba(18,12,34,0.06)');
  shade.addColorStop(1, 'rgba(10,14,30,0.4)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 118px ' + TITLE_FONT;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(46,22,40,0.9)';
  ctx.strokeText('KAIL SENJA', W / 2, 128);
  const titleGrad = ctx.createLinearGradient(0, 70, 0, 190);
  titleGrad.addColorStop(0, '#fff3c4');
  titleGrad.addColorStop(0.55, '#ffb347');
  titleGrad.addColorStop(1, '#e86a3f');
  ctx.fillStyle = titleGrad;
  ctx.fillText('KAIL SENJA', W / 2, 128);
  text(ctx, 'P A S A R   T E R A P U N G', W / 2, 202, 34, '#ffe9a8', 'center', true, TITLE_FONT);
  text(ctx, 'Memancing di sungai pasar terapung, dari fajar sampai lentera menyala.', W / 2, 240, 21, '#fff6e0', 'center');

  // Panel cara main.
  panel(ctx, W / 2 - 400, 446, 800, 196, 0.86);
  text(ctx, 'CARA MAIN', W / 2, 478, 22, '#ffd94d', 'center', true);
  const lines = [
    ['Tahan + lepas SPACE / klik', 'lempar umpan sejauh tenaga'],
    ['SPACE saat tanda seru', 'sentak! Makin cepat, makin bagus'],
    ['Tahan SPACE menggulung', 'lepas saat ikan melawan, jaga tegangan'],
    ['A/D geser perahu - 1/2/3 umpan', 'B toko + log - L log - P jeda - M suara'],
  ];
  lines.forEach(([a, b], i) => {
    const ly = 512 + i * 33;
    text(ctx, a, W / 2 - 24, ly, 18.5, '#fff6e0', 'right', true);
    text(ctx, b, W / 2 + 24, ly, 18.5, '#e8dcc0', 'left');
  });

  // Spesies unggulan.
  const featured = [SPECIES[5], SPECIES[9], SPECIES[8]];
  featured.forEach((sp, i) => {
    const fx = W / 2 - 300 + i * 300;
    drawFishShape(ctx, sp, fx, 700, 1, 1.05, world.time * 3 + i * 2, 1);
    text(ctx, sp.name + ' - ' + sp.value + ' koin', fx, 752, 17, '#ffe9a8', 'center', true);
  });

  const blink = 0.78 + 0.22 * Math.sin(world.time * 3.4);
  ctx.globalAlpha = blink;
  ctx.shadowColor = 'rgba(20,10,30,0.9)';
  ctx.shadowBlur = 10;
  text(ctx, 'Tekan ENTER atau klik untuk mulai memancing', W / 2, 402, 27, '#ffffff', 'center', true);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawCaughtCard(ctx, world) {
  const c = world.lastCatch;
  if (!c || world.phase !== 'caught') return;
  const t = clamp(world.phaseTime / 0.35, 0, 1);
  const x = W - 452;
  const y = 150 + (1 - t) * -30;
  ctx.save();
  ctx.globalAlpha = t;
  panel(ctx, x, y, 404, 252, 0.93);
  const rare = c.species.value >= 300;
  text(ctx, rare ? 'TANGKAPAN LANGKA!' : 'DAPAT IKAN!', x + 202, y + 36, 26, rare ? '#ffd94d' : '#9fe8a8', 'center', true);
  drawFishShape(ctx, c.species, x + 202, y + 112, 1, 1.5, world.time * 7, 1);
  text(ctx, c.species.name, x + 202, y + 172, 30, '#fff6e0', 'center', true);
  text(ctx, c.kg.toFixed(2) + ' kg  -  ' + c.value + ' koin', x + 202, y + 206, 22, '#ffd94d', 'center', true);
  text(ctx, c.species.desc, x + 202, y + 232, 15.5, '#cdbb96', 'center');
  ctx.restore();
}

function drawDayEnd(ctx, world) {
  const s = world.summary;
  if (!s) return;
  ctx.save();
  ctx.fillStyle = 'rgba(12,10,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 360;
  const y = 96;
  panel(ctx, x, y, 720, 584, 0.94);
  text(ctx, 'HASIL HARI INI', W / 2, y + 52, 44, '#ffe9a8', 'center', true, TITLE_FONT);
  text(ctx, 'Hari ' + s.day + ' di pasar terapung selesai. Lentera mulai menyala.', W / 2, y + 94, 18, '#cdbb96', 'center');

  // Bintang.
  for (let i = 0; i < 3; i += 1) {
    const sx = W / 2 - 92 + i * 92;
    const sy = y + 156;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const r = p % 2 === 0 ? 38 : 16;
      const a = -Math.PI / 2 + p * Math.PI / 5;
      if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = i < s.stars ? '#ffd94d' : 'rgba(255,246,224,0.14)';
    ctx.fill();
    ctx.strokeStyle = i < s.stars ? '#b57a1e' : 'rgba(255,246,224,0.3)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  const rows = [
    ['Ikan tertangkap', s.caught + ' ekor'],
    ['Nilai hasil hari ini', s.earned + ' koin'],
    ['Target harian', s.target + ' koin'],
    ['Koin di kantong', world.coins + ' koin'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 232 + i * 46;
    if (i % 2 === 0) {
      roundRect(ctx, x + 44, ry - 21, 632, 42, 10);
      ctx.fillStyle = 'rgba(255,246,224,0.06)';
      ctx.fill();
    }
    text(ctx, label, x + 68, ry, 21, '#e8dcc0', 'left');
    text(ctx, value, x + 652, ry, 23, '#ffd94d', 'right', true);
  });

  if (s.biggest) {
    text(ctx, 'IKAN TERBESAR HARI INI', W / 2, y + 446, 16, '#cdbb96', 'center', true);
    drawFishShape(ctx, s.biggest.species, W / 2 - 170, y + 496, 1, 1.25, world.time * 4, 1);
    text(ctx, s.biggest.species.name, W / 2 - 40, y + 482, 27, '#fff6e0', 'left', true);
    text(ctx, s.biggest.kg.toFixed(2) + ' kg - ' + s.biggest.value + ' koin - pukul ' + s.biggest.time, W / 2 - 40, y + 514, 18, '#cdbb96', 'left');
  }
  const verdict = s.stars === 3 ? 'Luar biasa! Pedagang pasar berebut ikanmu.'
    : s.stars === 2 ? 'Target tercapai. Hari yang bagus di sungai.'
      : s.stars === 1 ? 'Belum capai target, tapi keranjang tidak kosong.'
        : 'Hari yang sepi. Besok coba umpan yang lebih baik.';
  text(ctx, verdict, W / 2, y + 544, 19, '#ffe9a8', 'center', true);
  text(ctx, 'Tekan ENTER atau klik untuk hari berikutnya', W / 2, y + 574, 17, '#cdbb96', 'center', true);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,10,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, 250, 600, 300, 0.94);
  text(ctx, 'JEDA', W / 2, 312, 44, '#ffe9a8', 'center', true, TITLE_FONT);
  const lines = [
    'SPACE / klik - lempar, sentak, gulung',
    'A / D atau panah - geser perahu',
    '1 / 2 / 3 - ganti umpan',
    'B - toko pasar terapung    L - log tangkapan',
    'P - lanjut    M - suara    R - ulang hari',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 372 + i * 36, 19, '#fff6e0', 'center'));
  ctx.restore();
}

// ---- gambar utama ----

export function draw(ctx, world, ui) {
  const pal = skyPalette(world.hour);
  drawSky(ctx, world, pal);
  drawFarBank(ctx, world, pal);
  drawPassBoat(ctx, world, pal);
  drawWater(ctx, world, pal);

  // Ikan di bawah air (yang bertarung digambar terakhir agar jelas).
  for (const fish of world.fish) {
    if (fish !== world.hooked) drawFishInWater(ctx, world, fish);
  }
  if (world.hooked) {
    const fish = world.hooked;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,77,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(fish.x, fish.y, fish.species.size * fish.scale * 0.72, fish.species.size * fish.scale * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawFishInWater(ctx, world, fish);
  }

  const hand = drawBoat(ctx, world, pal);
  drawRodAndLine(ctx, world, hand);
  drawParticles(ctx, world);
  drawRain(ctx, world);

  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
    return;
  }
  drawHUD(ctx, world);
  drawCaughtCard(ctx, world);
  if (world.overlay === 'shop') drawShop(ctx, world, ui.shopSelected);
  else if (world.overlay === 'log') drawLogPanel(ctx, world, W / 2 - 330, 118, 660, 560);
  else if (world.overlay === 'pause') drawPause(ctx);
  if (world.screen === SCREEN_DAYEND) drawDayEnd(ctx, world);
}
