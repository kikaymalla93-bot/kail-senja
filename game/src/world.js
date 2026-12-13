// Kail Senja: Pasar Terapung - keadaan dan aturan permainan.
// Satu hari memancing di sungai pasar terapung: lempar umpan, tunggu sambaran,
// tarik dengan menjaga tegangan tali, jual hasil di toko, kejar target harian.

import { BAITS, BOBBER_PRICE, DAY_END, DAY_SECONDS, DAY_START, JUNK, RODS, SPECIES, TARGET_BASE, TARGET_STEP, WATER_Y, BED_Y, W } from './config.js';
import { sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_DAYEND = 'dayend';

const BOAT_MIN = 150;
const BOAT_MAX = 560;
const CHARGE_SPEED = 115; // persen power per detik, memantul 0..100

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

export class World {
  constructor(random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.screen = SCREEN_TITLE;
    this.overlay = null; // null | 'shop' | 'log' | 'pause'
    this.time = 0; // detik animasi global
    this.day = 1;
    this.coins = 60;
    this.baitCounts = [24, 6, 0];
    this.baitIndex = 0;
    this.rodIndex = 0;
    this.hasBobber = false;
    this.totalCaught = 0;
    this.startDay();
    // Layar judul berlatar senja penuh.
    this.hour = 17.55;
  }

  startDay() {
    this.hour = DAY_START + 0.02;
    this.target = TARGET_BASE + (this.day - 1) * TARGET_STEP;
    this.earnedToday = 0;
    this.caughtToday = 0;
    this.basket = []; // tangkapan belum dijual
    this.log = []; // semua tangkapan hari ini
    this.biggestToday = null;
    this.phase = 'ready'; // ready|charge|cast|wait|bite|fight|caught|snap
    this.phaseTime = 0;
    this.boatX = 300;
    this.boatDir = 0;
    this.power = 0;
    this.powerDir = 1;
    this.bobber = { x: 0, y: 0, vx: 0, vy: 0, sunk: 0 };
    this.targetFish = null;
    this.hooked = null;
    this.fight = { progress: 0, tension: 0, surge: 0, surgeTimer: 0, danger: 0, quality: '' };
    this.lastCatch = null;
    this.message = '';
    this.messageTime = 0;
    this.particles = [];
    this.ripples = [];
    this.floaters = [];
    this.rain = 0; // sisa detik hujan
    this.rainTimer = 50 + this.random() * 60;
    this.passBoat = { x: -400, active: false, timer: 26 + this.random() * 30 };
    this.birdTimer = 4;
    this.fish = [];
    for (let i = 0; i < 15; i += 1) this.fish.push(this.spawnFish(true));
  }

  get basketValue() {
    return this.basket.reduce((sum, c) => sum + c.value, 0);
  }

  get rod() { return RODS[this.rodIndex]; }
  get bait() { return BAITS[this.baitIndex]; }

  clockText() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  depthY(depth) {
    return WATER_Y + 46 + depth * (BED_Y - WATER_Y - 96);
  }

  // Pilih spesies untuk ikan ambient, ditimbang kelangkaan dan jam.
  rollSpecies(baitPower) {
    const dusk = this.hour > 16.4 && this.hour < 18.2;
    const pool = [];
    let total = 0;
    for (const sp of SPECIES) {
      let w = sp.rarity;
      if (baitPower) w *= Math.pow(baitPower, Math.min(2.2, sp.value / 190));
      if (dusk && (sp.id === 'arwana' || sp.id === 'koi')) w *= 4.2;
      if (this.rain > 0 && (sp.id === 'lele' || sp.id === 'patin')) w *= 1.8;
      pool.push([sp, w]);
      total += w;
    }
    let roll = this.random() * total;
    for (const [sp, w] of pool) {
      roll -= w;
      if (roll <= 0) return sp;
    }
    return SPECIES[0];
  }

  spawnFish(anywhere) {
    const sp = this.rollSpecies(0);
    const dir = this.random() < 0.5 ? 1 : -1;
    return {
      species: sp,
      x: anywhere ? 60 + this.random() * (W - 120) : (dir > 0 ? -80 : W + 80),
      y: this.depthY(sp.depth) + (this.random() - 0.5) * 44,
      baseY: 0,
      dir,
      speed: 16 + this.random() * 30,
      phase: this.random() * Math.PI * 2,
      scale: 0.75 + this.random() * 0.55,
      state: 'swim',
      jump: 0,
    };
  }

  rodTip() {
    const bend = this.phase === 'fight' ? this.fight.tension / 100 : this.phase === 'charge' ? this.power / 260 : 0;
    return {
      x: this.boatX + 232 - bend * 84,
      y: WATER_Y - 182 + bend * 72,
      bend,
    };
  }

  say(text, seconds) {
    this.message = text;
    this.messageTime = seconds || 2.6;
  }

  splash(x, y, count, power) {
    for (let i = 0; i < count; i += 1) {
      const a = -Math.PI / 2 + (this.random() - 0.5) * 1.7;
      const v = (60 + this.random() * 190) * (power || 1);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.45 + this.random() * 0.5, maxLife: 0.95, kind: 'drop',
        size: 1.6 + this.random() * 2.8,
      });
    }
    this.ripples.push({ x, y: WATER_Y + 3, r: 6, life: 1, maxR: 54 + count * 1.6 });
  }

  bubbles(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x: x + (this.random() - 0.5) * 26, y: y + (this.random() - 0.5) * 14,
        vx: (this.random() - 0.5) * 12, vy: -26 - this.random() * 42,
        life: 0.8 + this.random() * 0.9, maxLife: 1.7, kind: 'bubble',
        size: 1.4 + this.random() * 3.2,
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color || '#ffe9a8', life: 1.7 });
  }

  // ---- masukan pemain ----

  pressAction() {
    if (this.screen === SCREEN_TITLE) {
      this.screen = SCREEN_PLAY;
      this.startDay();
      this.say('Hari ' + this.day + ' dimulai. Tahan SPACE untuk melempar umpan.', 3.4);
      return;
    }
    if (this.screen === SCREEN_DAYEND) {
      this.day += 1;
      this.screen = SCREEN_PLAY;
      this.startDay();
      this.say('Hari ' + this.day + '. Target ' + this.target + ' koin. Semangat!', 3.2);
      return;
    }
    if (this.overlay) return;
    if (this.phase === 'ready') {
      if (this.baitCounts[this.baitIndex] <= 0) {
        this.say('Umpan ' + this.bait.name + ' habis. Ganti umpan (1/2/3) atau beli di toko (B).', 3);
        sfx.denied();
        return;
      }
      this.phase = 'charge';
      this.phaseTime = 0;
      this.power = 0;
      this.powerDir = 1;
    } else if (this.phase === 'bite') {
      this.hookFish();
    }
  }

  releaseAction() {
    if (this.screen !== SCREEN_PLAY || this.overlay) return;
    if (this.phase === 'charge') this.castLine();
  }

  castLine() {
    this.baitCounts[this.baitIndex] -= 1;
    const tip = this.rodTip();
    const dist = 190 + (this.power / 100) * 560;
    const targetX = clamp(tip.x + dist, 240, W - 70);
    const flight = 0.85;
    this.bobber = {
      x: tip.x, y: tip.y,
      vx: (targetX - tip.x) / flight,
      vy: (WATER_Y - tip.y) / flight - 0.5 * 980 * flight,
      sunk: 0,
    };
    this.phase = 'cast';
    this.phaseTime = 0;
    sfx.cast();
  }

  beginWait() {
    this.phase = 'wait';
    this.phaseTime = 0;
    this.splash(this.bobber.x, WATER_Y, 16, 0.9);
    sfx.splash(false);
    // Tentukan ikan yang akan menyambar: kadang zonk, biasanya spesies hasil roll.
    const junkChance = 0.07 / this.bait.power;
    let species;
    if (this.random() < junkChance) species = JUNK[Math.floor(this.random() * JUNK.length)];
    else species = this.rollSpecies(this.bait.power);
    const fromLeft = this.random() < 0.5;
    const fish = {
      species,
      x: clamp(this.bobber.x + (fromLeft ? -340 : 340), 60, W - 60),
      y: this.depthY(species.depth),
      baseY: 0,
      dir: fromLeft ? 1 : -1,
      speed: 52 + this.random() * 30,
      phase: this.random() * Math.PI * 2,
      scale: 0.95 + this.random() * 0.35,
      state: 'approach',
      jump: 0,
    };
    fish.baseY = fish.y;
    this.targetFish = fish;
    this.fish.push(fish);
    this.waitPlan = {
      approach: 1.6 + this.random() * 2.6,
      nibbles: 1 + Math.floor(this.random() * 3),
      nibbleTimer: 0,
      state: 'approach',
    };
  }

  hookFish() {
    const fish = this.targetFish;
    if (!fish) return;
    const window_ = this.hasBobber ? 1.5 : 1.05;
    const reacted = window_ - this.biteTimer;
    const quality = reacted < 0.32 ? 'SEMPURNA!' : reacted < 0.65 ? 'Bagus!' : 'Nyaris lepas!';
    fish.state = 'hooked';
    this.hooked = fish;
    this.phase = 'fight';
    this.phaseTime = 0;
    this.fight = {
      progress: quality === 'SEMPURNA!' ? 16 : quality === 'Bagus!' ? 7 : 2,
      tension: 34,
      surge: 0,
      surgeTimer: 1.1 + this.random() * 1.2,
      danger: 0,
      quality,
      startX: fish.x,
      reelTick: 0,
    };
    this.floater(fish.x, WATER_Y - 74, quality, quality === 'SEMPURNA!' ? '#ffd94d' : '#ffffff');
    this.splash(fish.x, WATER_Y, 26, 1.25);
    sfx.bite();
  }

  landFish() {
    const fish = this.hooked;
    const sp = fish.species;
    const kg = sp.minKg + this.random() * (sp.maxKg - sp.minKg);
    const sizeBonus = sp.maxKg > sp.minKg ? (kg - sp.minKg) / (sp.maxKg - sp.minKg) : 0;
    const value = Math.max(1, Math.round(sp.value * (0.72 + sizeBonus * 0.75)));
    const caught = {
      species: sp, kg: Math.round(kg * 100) / 100, value,
      time: this.clockText(), scale: fish.scale,
    };
    this.lastCatch = caught;
    this.basket.push(caught);
    this.log.push(caught);
    this.caughtToday += 1;
    this.totalCaught += 1;
    if (!this.biggestToday || caught.kg > this.biggestToday.kg) this.biggestToday = caught;
    this.fish = this.fish.filter((f) => f !== fish);
    this.hooked = null;
    this.targetFish = null;
    this.phase = 'caught';
    this.phaseTime = 0;
    const rare = sp.value >= 300;
    this.floater(this.boatX + 120, WATER_Y - 190, '+' + value + ' koin di keranjang', '#ffd94d');
    sfx.caught(rare);
    this.splash(this.boatX + 196, WATER_Y, 30, 1.3);
  }

  snapLine() {
    const fish = this.hooked;
    if (fish) {
      fish.state = 'flee';
      fish.dir = fish.x > this.boatX ? 1 : -1;
      fish.speed = 240;
    }
    this.hooked = null;
    this.targetFish = null;
    this.phase = 'snap';
    this.phaseTime = 0;
    this.say('Tali putus! Ikan lepas. Lepas SPACE saat ikan melawan.', 3.2);
    sfx.snap();
  }

  missBite() {
    if (this.targetFish) {
      this.targetFish.state = 'flee';
      this.targetFish.speed = 200;
      this.targetFish = null;
    }
    this.phase = 'ready';
    this.phaseTime = 0;
    this.say('Terlambat menarik. Ikan kabur membawa umpan.', 2.8);
  }

  sellAll() {
    if (this.basket.length === 0) {
      this.say('Keranjang kosong, belum ada yang bisa dijual.', 2.4);
      sfx.denied();
      return 0;
    }
    const total = this.basketValue;
    const count = this.basket.length;
    this.coins += total;
    this.earnedToday += total;
    this.basket = [];
    this.floater(this.boatX + 130, WATER_Y - 210, '+' + total + ' koin', '#ffd94d');
    this.say('Terjual ' + count + ' ikan seharga ' + total + ' koin.', 3);
    sfx.coin();
    return total;
  }

  // Barang toko: indeks 0..2 umpan, 3 joran berikut, 4 pelampung lentera.
  shopItems() {
    const items = BAITS.map((b, i) => ({
      name: b.name + ' x' + b.pack,
      desc: 'Umpan tingkat ' + (i + 1) + '. Stok: ' + this.baitCounts[i],
      price: b.price,
      can: true,
    }));
    const nextRod = RODS[this.rodIndex + 1];
    items.push(nextRod
      ? { name: nextRod.name, desc: 'Tali lebih kuat, gulung lebih cepat.', price: nextRod.price, can: true }
      : { name: RODS[this.rodIndex].name, desc: 'Joran terbaik sudah di tangan.', price: 0, can: false });
    items.push(this.hasBobber
      ? { name: 'Pelampung Lentera', desc: 'Sudah terpasang di tali.', price: 0, can: false }
      : { name: 'Pelampung Lentera', desc: 'Jendela sambaran lebih lama.', price: BOBBER_PRICE, can: true });
    return items;
  }

  buyItem(index) {
    const item = this.shopItems()[index];
    if (!item || !item.can) { sfx.denied(); return; }
    if (this.coins < item.price) {
      this.say('Koin kurang. Jual ikan dulu (tombol Jual Semua).', 2.6);
      sfx.denied();
      return;
    }
    this.coins -= item.price;
    if (index < 3) this.baitCounts[index] += BAITS[index].pack;
    else if (index === 3) this.rodIndex += 1;
    else if (index === 4) this.hasBobber = true;
    this.say('Dibeli: ' + item.name + '.', 2.4);
    sfx.buy();
  }

  endDay() {
    // Keranjang otomatis terjual ke pedagang pasar terapung saat senja habis.
    const autoSold = this.basketValue;
    this.coins += autoSold;
    this.earnedToday += autoSold;
    this.basket = [];
    this.summary = {
      day: this.day,
      caught: this.caughtToday,
      earned: this.earnedToday,
      target: this.target,
      biggest: this.biggestToday,
      autoSold,
      stars: this.earnedToday >= this.target * 1.5 ? 3 : this.earnedToday >= this.target ? 2 : this.earnedToday >= this.target * 0.45 ? 1 : 0,
    };
    this.screen = SCREEN_DAYEND;
    this.overlay = null;
    this.phase = 'ready';
    sfx.dayEnd();
  }

  // ---- langkah simulasi ----

  step(dt, input) {
    this.time += dt;
    if (this.messageTime > 0) this.messageTime -= dt;
    this.updateAmbient(dt);

    if (this.screen !== SCREEN_PLAY || this.overlay) return;

    // Jam hari berjalan.
    this.hour += (dt / DAY_SECONDS) * (DAY_END - DAY_START);
    if (this.hour >= DAY_END) {
      this.hour = DAY_END;
      this.endDay();
      return;
    }

    // Geser perahu (hanya saat tidak sedang bertarung).
    if (this.phase === 'ready' || this.phase === 'charge') {
      this.boatX = clamp(this.boatX + input.move * 190 * dt, BOAT_MIN, BOAT_MAX);
    }
    this.boatDir = input.move;

    this.phaseTime += dt;
    switch (this.phase) {
      case 'charge': {
        this.power += this.powerDir * CHARGE_SPEED * dt;
        if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
        if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
        break;
      }
      case 'cast': {
        const b = this.bobber;
        b.vy += 980 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y >= WATER_Y && b.vy > 0) {
          b.y = WATER_Y;
          this.beginWait();
        }
        break;
      }
      case 'wait': this.updateWait(dt); break;
      case 'bite': {
        this.biteTimer -= dt;
        const fish = this.targetFish;
        if (fish) {
          fish.x = this.bobber.x + Math.sin(this.time * 22) * 7;
          fish.y = WATER_Y + 26 + Math.sin(this.time * 17) * 5;
          if (this.random() < dt * 14) this.splash(fish.x, WATER_Y, 3, 0.7);
        }
        this.bobber.sunk = 15 + Math.sin(this.time * 20) * 4;
        if (this.biteTimer <= 0) this.missBite();
        break;
      }
      case 'fight': this.updateFight(dt, input); break;
      case 'caught': {
        if (this.phaseTime > 3.0) { this.phase = 'ready'; this.phaseTime = 0; }
        break;
      }
      case 'snap': {
        if (this.phaseTime > 1.4) { this.phase = 'ready'; this.phaseTime = 0; }
        break;
      }
      default: break;
    }
  }

  updateWait(dt) {
    const plan = this.waitPlan;
    const fish = this.targetFish;
    const b = this.bobber;
    b.sunk = Math.min(9, b.sunk + dt * 14);
    if (!fish || !plan) return;
    if (plan.state === 'approach') {
      const tx = b.x;
      const ty = WATER_Y + 58;
      const dx = tx - fish.x;
      const dy = ty - fish.y;
      const dist = Math.hypot(dx, dy);
      const speed = 88;
      if (dist < 26) {
        plan.state = 'nibble';
        plan.nibbleTimer = 0.55 + this.random() * 0.7;
      } else {
        fish.x += (dx / dist) * speed * dt;
        fish.y += (dy / dist) * speed * dt;
        fish.dir = dx >= 0 ? 1 : -1;
      }
    } else if (plan.state === 'nibble') {
      fish.x = b.x + Math.sin(this.time * 3.1) * 30;
      fish.y = WATER_Y + 52 + Math.sin(this.time * 4.3) * 7;
      fish.dir = Math.cos(this.time * 3.1) >= 0 ? 1 : -1;
      plan.nibbleTimer -= dt;
      if (plan.nibbleTimer <= 0) {
        if (plan.nibbles > 0) {
          plan.nibbles -= 1;
          plan.nibbleTimer = 0.6 + this.random() * 0.9;
          b.sunk = 15;
          this.ripples.push({ x: b.x, y: WATER_Y + 3, r: 4, life: 1, maxR: 34 });
          sfx.nibble();
          this.floater(b.x, WATER_Y - 52, '.', '#ffffff');
        } else {
          this.phase = 'bite';
          this.phaseTime = 0;
          this.biteTimer = this.hasBobber ? 1.5 : 1.05;
          this.splash(b.x, WATER_Y, 20, 1.1);
          sfx.bite();
        }
      }
    }
  }

  updateFight(dt, input) {
    const fish = this.hooked;
    const fight = this.fight;
    if (!fish) { this.phase = 'ready'; return; }
    const strength = fish.species.fight;

    // Ikan bergantian tenang dan melawan (surge). Saat melawan, menggulung
    // menaikkan tegangan dengan cepat; lepas SPACE untuk meredamnya.
    fight.surgeTimer -= dt;
    if (fight.surgeTimer <= 0) {
      fight.surge = fight.surge > 0 ? 0 : 0.55 + strength * 0.65;
      fight.surgeTimer = fight.surge > 0
        ? 0.8 + this.random() * 0.9
        : 1.0 + this.random() * 1.3 - strength * 0.4;
      if (fight.surge > 0) this.bubbles(fish.x, fish.y, 7);
    }

    if (input.hold) {
      const gain = (fight.surge > 0 ? 7.5 : 15.5) * this.rod.reel * (1.25 - strength * 0.55);
      fight.progress += gain * dt;
      fight.tension += (fight.surge > 0 ? 46 + strength * 38 : 13 + strength * 10) * dt / this.rod.tolerance;
      fight.reelTick -= dt;
      if (fight.reelTick <= 0) { fight.reelTick = 0.09; sfx.reelTick(); }
    } else {
      fight.progress -= 2.6 * dt;
      fight.tension -= 34 * dt;
    }
    fight.progress = clamp(fight.progress, 0, 100);
    fight.tension = clamp(fight.tension, 0, 100);

    if (fight.tension >= 99) {
      fight.danger += dt;
      if (fight.danger > 0.55) { this.snapLine(); return; }
    } else {
      fight.danger = Math.max(0, fight.danger - dt * 2);
    }

    // Posisi ikan: makin dekat perahu dan makin ke permukaan seiring progres.
    const p = fight.progress / 100;
    const pullX = fight.surge > 0 ? Math.sin(this.time * 9) * 22 : Math.sin(this.time * 2.4) * 10;
    fish.x = lerp(fight.startX, this.boatX + 205, Math.pow(p, 0.85)) + pullX;
    fish.y = lerp(this.depthY(fish.species.depth * 0.55), WATER_Y + 30, p)
      + Math.sin(this.time * (fight.surge > 0 ? 11 : 5)) * (fight.surge > 0 ? 13 : 6);
    fish.dir = -1;
    if (fish.y < WATER_Y + 52 && this.random() < dt * (fight.surge > 0 ? 22 : 9)) {
      this.splash(fish.x, WATER_Y, 5, 0.9);
    }
    this.bobber.x = fish.x;
    this.bobber.y = fish.y;

    if (fight.progress >= 100) this.landFish();
  }

  updateAmbient(dt) {
    // Ikan ambient berenang; yang kabur dihapus dan diganti baru.
    for (const fish of this.fish) {
      fish.phase += dt * (2.2 + fish.speed / 26);
      if (fish.state === 'swim' || fish.state === 'flee') {
        fish.x += fish.dir * fish.speed * dt;
        fish.y += Math.sin(fish.phase * 0.7) * 7 * dt;
        const home = this.depthY(fish.species.depth);
        fish.y += (home - fish.y) * dt * 0.25;
        if (fish.x < -130 || fish.x > W + 130) {
          Object.assign(fish, this.spawnFish(false));
        }
        // Ikan sesekali melompat di permukaan.
        if (fish.state === 'swim' && fish.species.depth < 0.35 && this.random() < dt * 0.012) {
          fish.jump = 0.001;
        }
      }
      if (fish.jump > 0) {
        fish.jump += dt * 1.5;
        if (fish.jump >= 1) {
          fish.jump = 0;
          this.splash(fish.x, WATER_Y, 9, 0.8);
        }
      }
    }

    // Partikel, riak, teks melayang.
    for (const p of this.particles) {
      p.life -= dt;
      if (p.kind === 'drop') p.vy += 760 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < WATER_Y + 26);
    for (const r of this.ripples) {
      r.life -= dt * 0.75;
      r.r += (r.maxR - r.r) * dt * 2.6;
    }
    this.ripples = this.ripples.filter((r) => r.life > 0);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 34 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);

    // Cuaca dan kejadian latar.
    if (this.screen === SCREEN_PLAY) {
      this.rainTimer -= dt;
      if (this.rainTimer <= 0) {
        this.rain = this.rain > 0 ? 0 : 16 + this.random() * 22;
        this.rainTimer = this.rain > 0 ? this.rain : 55 + this.random() * 80;
        if (this.rain > 0) this.say('Hujan turun. Lele dan patin jadi lebih aktif.', 3);
      }
      if (this.rain > 0) this.rain -= dt;
      const pb = this.passBoat;
      if (pb.active) {
        pb.x += 34 * dt;
        if (pb.x > W + 320) { pb.active = false; pb.timer = 40 + this.random() * 50; }
      } else {
        pb.timer -= dt;
        if (pb.timer <= 0) { pb.active = true; pb.x = -320; }
      }
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 6 + this.random() * 11;
        if (this.hour < 17.4) sfx.bird();
      }
    }
  }
}
