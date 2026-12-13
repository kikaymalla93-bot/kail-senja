// Suara orisinal WebAudio: semua bunyi disintesis, tanpa file audio.
// Konteks audio dibuat saat gestur pertama pemain (kebijakan browser).

let ctx = null;
let master = null;
let muted = false;
let ambienceOn = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, filterFreq, delay, sweepTo) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq || 900, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Ambience sungai: desis air pelan yang berayun, dibuat dari noise terfilter.
function startAmbience() {
  if (!ctx || ambienceOn) return;
  ambienceOn = true;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noise(0.34, 0.16, 500, 0, 2400); },
  splash(big) {
    noise(big ? 0.5 : 0.28, big ? 0.34 : 0.2, big ? 700 : 1100, 0, 300);
    tone(big ? 180 : 260, 0.18, 'sine', 0.1, 70);
  },
  nibble() { tone(620, 0.07, 'sine', 0.08, 480); },
  bite() {
    tone(880, 0.1, 'square', 0.1);
    tone(1174, 0.16, 'square', 0.1, null, 0.09);
    noise(0.3, 0.26, 900, 0, 350);
  },
  reelTick() { tone(1400 + Math.random() * 500, 0.03, 'square', 0.035); },
  snap() {
    tone(900, 0.22, 'sawtooth', 0.16, 120);
    noise(0.2, 0.2, 2600, 0, 500);
  },
  caught(rare) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((f, i) => tone(f, 0.34, 'triangle', 0.2, null, i * 0.09));
    noise(0.45, 0.22, 800, 0, 300);
  },
  coin() {
    tone(1568, 0.09, 'square', 0.09);
    tone(2093, 0.22, 'square', 0.09, null, 0.07);
  },
  buy() {
    tone(784, 0.1, 'triangle', 0.16);
    tone(1046, 0.18, 'triangle', 0.16, null, 0.08);
  },
  denied() { tone(196, 0.2, 'square', 0.1, 147); },
  bird() {
    const base = 2200 + Math.random() * 900;
    tone(base, 0.09, 'sine', 0.045, base * 1.3);
    tone(base * 1.12, 0.11, 'sine', 0.04, base * 0.9, 0.13);
  },
  dayEnd() {
    [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, i * 0.16));
  },
};
