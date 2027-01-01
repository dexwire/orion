// Every sound of the game, worked out from how things ring, rustle and thud. No audio files.
// Each recipe returns samples from -1 to 1. No browser parts in here, so it can be tested.
import { random } from './noise.js';

export const RATE = 32000;
const TAU = Math.PI * 2;
const silence = (seconds) => new Float32Array(Math.ceil(seconds * RATE));

/** Rises in `attack` seconds, then fades to a thousandth in `length` seconds. */
const strike = (t, length, attack = 0.002) => (t < 0 ? 0 : Math.min(1, t / attack) * Math.exp((-6.9 * t) / length));
/** A smooth hill from 0 to 1 and back over `length` seconds. */
const swell = (t, length, peak = 0.5) => {
  const x = t / length;
  if (x <= 0 || x >= 1) return 0;
  return Math.sin((x < peak ? x / peak : (1 - x) / (1 - peak)) * Math.PI / 2) ** 2;
};

/** Adds noise around a pitch: wind, cloth, grit. pitch(t) and gain(t) shape it. narrow: 0.5 is wide, 8 is almost a whistle. */
function hiss(out, rand, { at = 0, length, pitch, gain, narrow = 0.8, kind = 'band' }) {
  let low = 0, band = 0;
  const start = Math.floor(at * RATE);
  const n = Math.min(out.length - start, Math.floor(length * RATE));
  const k = 1 / narrow;
  let g = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    if (i % 32 === 0) g = Math.tan((Math.PI * Math.min(RATE * 0.45, typeof pitch === 'number' ? pitch : pitch(t))) / RATE);
    // State variable filter
    const v = (rand() * 2 - 1 - low - (g + k) * band) / (1 + g * (g + k));
    const b = band + g * v;
    const l = low + g * b;
    band = b + g * v;
    low = l + g * b;
    out[start + i] += (kind === 'low' ? l : kind === 'high' ? v : b * k) * gain(t);
  }
  return out;
}

/** Adds something solid being struck. partials: [pitch, loudness, seconds it rings]. */
function ring(out, partials, { at = 0, gain = 1, attack = 0.001, bend = 0 } = {}) {
  const start = Math.floor(at * RATE);
  for (const [pitch, loud, length] of partials) {
    let phase = 0;
    const n = Math.min(out.length - start, Math.floor(length * RATE));
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      phase += (TAU * pitch * (1 + bend * Math.exp(-t * 40))) / RATE;
      out[start + i] += Math.sin(phase) * loud * gain * strike(t, length, attack);
    }
  }
  return out;
}

/** Adds a plucked string (Karplus-Strong). soft: 0 is bright, 1 is a thumb on nylon. */
function pluck(out, rand, { at = 0, pitch, length = 1.6, gain = 1, soft = 0.6 }) {
  const period = RATE / pitch - 0.5;
  const size = Math.floor(period);
  const extra = period - size; // keeps high notes in tune
  const string = new Float32Array(size + 1);
  let smooth = 0;
  let mean = 0;
  for (let i = 0; i <= size; i++) {
    smooth += (rand() * 2 - 1 - smooth) * (1 - soft * 0.85);
    string[i] = smooth;
    mean += smooth / (size + 1);
  }
  let peak = 0;
  for (let i = 0; i <= size; i++) { string[i] -= mean; peak = Math.max(peak, Math.abs(string[i])); }
  const keep = Math.exp(-6.9 / (length * pitch));
  const start = Math.floor(at * RATE);
  const n = Math.min(out.length - start, Math.floor(length * RATE));
  let p = 0, before = 0;
  for (let i = 0; i < n; i++) {
    const next = (p + 1) % (size + 1);
    const read = string[next] * (1 - extra) + string[p] * extra;
    const value = string[p];
    string[p] = (read + before) * 0.5 * keep;
    before = read;
    p = next;
    out[start + i] += (value / peak) * gain * Math.min(1, i / 40) * Math.min(1, (n - i) / 800);
  }
  return out;
}

/** Many small knocks: gravel, snow, falling stones. when(u) places them, u from 0 to 1. */
function grains(out, rand, { count, length, at = 0, when = (u) => u, pitch: [low, high], ring: decay = 0.02, gain = 1, fall = 0 }) {
  for (let i = 0; i < count; i++) {
    const u = rand();
    const t = when(u) * length;
    const pitch = low * (high / low) ** rand();
    const loud = gain * (0.25 + rand() ** 2) * (1 - fall * (t / length));
    ring(out, [[pitch, loud, decay * (0.6 + rand())], [pitch * 1.73, loud * 0.5, decay * 0.7]], { at: at + t });
    hiss(out, rand, { at: at + t, length: decay * 0.7, pitch: pitch * 1.4, gain: (s) => loud * 0.8 * strike(s, decay * 0.7, 0.0005) });
  }
  return out;
}

const thud = (out, pitch, length, gain, at = 0) => ring(out, [[pitch, gain, length], [pitch * 1.6, gain * 0.4, length * 0.5]], { at, bend: 0.9, attack: 0.003 });
const swish = (out, r, { at = 0, length, from, to, gain = 1, narrow = 1.1, peak = 0.55 }) =>
  hiss(out, r, { at, length, narrow, pitch: (t) => from + (to - from) * swell(t, length, peak), gain: (t) => gain * swell(t, length, peak) });
const stoneCrack = (out, r, gain, at = 0) => {
  ring(out, [[410, 0.5, 0.09], [980, 0.4, 0.06], [1730, 0.25, 0.04]], { at, gain });
  return hiss(out, r, { at, length: 0.09, pitch: 1500, narrow: 0.6, gain: (t) => gain * 1.3 * strike(t, 0.07) });
};
const steel = (pitch, long) => [[pitch, 0.35, long], [pitch * 2.76, 0.4, long * 0.7], [pitch * 5.4, 0.25, long * 0.45], [pitch * 8.9, 0.12, long * 0.25], [pitch * 2.79, 0.25, long * 0.6]];
const chime = (pitch, long) => [[pitch, 0.7, long], [pitch * 2.01, 0.12, long * 0.5], [pitch * 5.42, 0.1, long * 0.12]];
const wood = (pitch) => [[pitch, 0.8, 0.13], [pitch * 2.6, 0.3, 0.06], [pitch * 4.9, 0.15, 0.03]];
const coin = (pitch) => [[pitch, 0.3, 0.3], [pitch * 1.48, 0.3, 0.24], [pitch * 2.17, 0.2, 0.14]];

const D3 = 146.8;
const note = (steps, base = D3) => base * 2 ** (steps / 12);

/** Wind, fire and lava go round without a seam: the end is blended into the start. */
function loop(seconds, make) {
  const extra = 1.2;
  const long = make(silence(seconds + extra));
  const out = long.slice(0, seconds * RATE);
  const n = extra * RATE;
  for (let i = 0; i < n; i++) {
    const a = ((i / n) * Math.PI) / 2;
    out[i] = long[i] * Math.sin(a) + long[out.length + i] * Math.cos(a);
  }
  return out;
}

// name: [loudness, number of versions, recipe]
const RECIPES = {
  // Feet
  stepGrass: [0.2, 4, (r) => hiss(grains(silence(0.16), r, { count: 5, length: 0.08, pitch: [900, 2600], ring: 0.012, gain: 0.12 }), r, { length: 0.13, pitch: (t) => 900 - t * 3500, narrow: 0.6, gain: (t) => swell(t, 0.13, 0.25) })],
  stepSnow: [0.26, 4, (r) => hiss(grains(silence(0.24), r, { count: 34, length: 0.15, pitch: [700, 2400], ring: 0.009, gain: 0.35, fall: 0.6 }), r, { length: 0.2, pitch: 600, gain: (t) => 0.4 * swell(t, 0.2, 0.3) })],
  stepStone: [0.22, 4, (r) => thud(grains(silence(0.18), r, { count: 7, length: 0.09, pitch: [500, 1700], ring: 0.014, gain: 0.3, fall: 0.7 }), 130, 0.08, 0.6)],
  stepWater: [0.24, 4, (r) => ring(hiss(silence(0.3), r, { length: 0.24, pitch: (t) => 1300 - t * 2600, narrow: 0.6, gain: (t) => swell(t, 0.24, 0.2) }), [[520 + r() * 260, 0.3, 0.07]], { at: 0.07, bend: -0.35, attack: 0.006 })],
  hoof: [0.3, 4, (r) => hiss(thud(silence(0.16), 105 + r() * 14, 0.09, 1), r, { length: 0.07, pitch: 620, narrow: 0.6, gain: (t) => 0.45 * strike(t, 0.07, 0.003) })],
  hoofStone: [0.28, 4, (r) => ring(thud(silence(0.14), 140, 0.05, 0.4), wood(610 + r() * 90), { gain: 0.8 })],
  stepMonster: [0.6, 3, (r) => grains(thud(silence(0.5), 52 + r() * 8, 0.36, 1), r, { count: 9, length: 0.2, pitch: [220, 800], ring: 0.03, gain: 0.2, fall: 0.8 })],
  jump: [0.2, 2, (r) => swish(silence(0.24), r, { length: 0.22, from: 350, to: 1100, narrow: 0.7, peak: 0.35 })],
  land: [0.4, 2, (r) => hiss(thud(silence(0.3), 85, 0.16, 1), r, { length: 0.16, pitch: 500, narrow: 0.5, gain: (t) => 0.5 * strike(t, 0.16, 0.004) })],
  roll: [0.34, 2, (r) => thud(swish(swish(silence(0.5), r, { length: 0.26, from: 250, to: 800, narrow: 0.6 }), r, { at: 0.18, length: 0.28, from: 220, to: 600, narrow: 0.6, gain: 0.8 }), 95, 0.12, 0.5, 0.16)],
  splash: [0.6, 3, (r) => {
    const out = hiss(hiss(silence(0.9), r, { length: 0.7, pitch: (t) => 1900 - t * 1300, narrow: 0.6, gain: (t) => 0.8 * strike(t, 0.6, 0.02) }), r, { length: 0.3, pitch: 420, gain: (t) => 0.8 * swell(t, 0.3, 0.2) });
    // Drops fall back in
    for (let i = 0; i < 7; i++) ring(out, [[700 + r() * 900, 0.16, 0.06 + r() * 0.05]], { at: 0.15 + r() * 0.5, bend: -0.35, attack: 0.004 });
    return out;
  }],
  bounce: [0.55, 2, (r) => ring(thud(silence(0.55), 92, 0.4, 1), [[138, 0.5, 0.3], [212, 0.25, 0.2]], { bend: -0.5, attack: 0.002, gain: 0.8 + r() * 0.1 })],
  wings: [0.5, 2, (r) => swish(swish(silence(0.62), r, { length: 0.3, from: 130, to: 620, narrow: 0.7, peak: 0.4 }), r, { at: 0.27, length: 0.32, from: 120, to: 480, narrow: 0.7, peak: 0.4, gain: 0.7 })],
  whirl: [0.5, 1, (r) => [0, 0.7, 1.5, 2.3].reduce((out, at, i) => swish(out, r, { at, length: 1.4, from: 180 + i * 90, to: 700 + i * 220, narrow: 1.2, peak: 0.45, gain: 0.7 }), silence(4))],
  flap: [0.24, 3, (r) => swish(silence(0.36), r, { length: 0.34, from: 110, to: 420, narrow: 0.7, peak: 0.4 })],

  // Weapons
  swingSword: [0.32, 3, (r) => swish(silence(0.24), r, { length: 0.22, from: 500, to: 2300, narrow: 1.6 })],
  swingHammer: [0.42, 3, (r) => swish(silence(0.36), r, { length: 0.34, from: 160, to: 780, narrow: 1.2 })],
  hitSword: [0.65, 3, (r) => ring(stoneCrack(silence(0.42), r, 0.7), steel(620 + r() * 80, 0.32), { gain: 0.35 })],
  hitHammer: [0.75, 3, (r) => stoneCrack(thud(silence(0.4), 82, 0.26, 1), r, 0.6)],
  hitPebble: [0.6, 3, (r) => stoneCrack(ring(silence(0.14), [[760, 0.6, 0.07], [2100, 0.3, 0.04]]), r, 0.35)],
  hitMagic: [0.45, 3, (r) => swish(ring(silence(0.7), [...chime(note(24), 0.6), ...chime(note(31), 0.45)], { gain: 0.5 }), r, { length: 0.18, from: 400, to: 1500, peak: 0.2, gain: 0.8 })],
  hitHero: [0.55, 2, (r) => hiss(thud(silence(0.26), 120, 0.15, 1), r, { length: 0.1, pitch: 700, narrow: 0.6, gain: (t) => 0.7 * strike(t, 0.09) })],
  dash: [0.5, 2, (r) => ring(swish(silence(0.7), r, { length: 0.42, from: 260, to: 1900, narrow: 1.1, peak: 0.3 }), steel(880, 0.6), { at: 0.05, gain: 0.12, attack: 0.03 })],
  sling: [0.42, 3, (r) => swish(pluck(silence(0.32), r, { pitch: 150 + r() * 20, length: 0.2, soft: 0.2, gain: 0.9 }), r, { at: 0.01, length: 0.18, from: 2200, to: 900, peak: 0.1, gain: 0.5 })],
  bow: [0.44, 3, (r) => swish(pluck(silence(0.4), r, { pitch: 105 + r() * 12, length: 0.26, soft: 0.35, gain: 1 }), r, { at: 0.01, length: 0.24, from: 2600, to: 1200, peak: 0.15, gain: 0.4 })],
  crossbow: [0.55, 3, (r) => swish(ring(pluck(silence(0.4), r, { pitch: 78 + r() * 8, length: 0.16, soft: 0.1, gain: 1 }), wood(330 + r() * 30), { gain: 0.8 }), r, { at: 0.01, length: 0.16, from: 3200, to: 1400, peak: 0.1, gain: 0.5 })],
  rang: [0.42, 3, (r) => [0, 1, 2, 3, 4].reduce((out, i) => swish(out, r, { at: i * 0.085, length: 0.11, from: 420, to: 1250, gain: 0.9 - i * 0.14 }), silence(0.56))],
  catch: [0.3, 2, (r) => ring(silence(0.16), wood(420 + r() * 50))],
  magic: [0.32, 3, (r) => swish(ring(ring(silence(0.8), chime(note(19), 0.6), { gain: 0.5, attack: 0.012 }), chime(note(26), 0.6), { at: 0.05, gain: 0.35, attack: 0.012 }), r, { length: 0.4, from: 700, to: 2600, narrow: 2, gain: 0.35 })],
  throw: [0.36, 1, (r) => hiss(swish(silence(0.9), r, { length: 0.26, from: 300, to: 900 }), r, { at: 0.1, length: 0.78, pitch: 5200, narrow: 1, gain: (t) => 0.16 * swell(t, 0.78, 0.2) * (0.6 + 0.4 * r()) })],
  boom: [0.8, 2, (r) => grains(hiss(thud(silence(1.5), 46, 0.9, 1), r, { length: 1.3, kind: 'low', pitch: (t) => 120 + 1500 * Math.exp(-t * 7), gain: (t) => 1.1 * strike(t, 1.2, 0.004) }), r, { count: 16, length: 0.8, at: 0.15, pitch: [300, 1200], ring: 0.03, gain: 0.12, fall: 0.8 })],
  finisher: [0.7, 1, (r) => hiss(thud(silence(1.1), 60, 0.5, 1), r, { length: 1, pitch: (t) => 2400 * Math.exp(-t * 4) + 200, narrow: 0.6, gain: (t) => 0.7 * strike(t, 0.9, 0.004) * (0.55 + 0.45 * Math.sin(t * 90 + Math.sin(t * 37) * 4)) })],
  call: [0.3, 2, (r) => hiss(silence(0.42), r, { length: 0.4, narrow: 1.4, pitch: (t) => 900 + 5200 * t, gain: (t) => swell(t, 0.4, 0.8) * (0.4 + 0.6 * Math.abs(Math.sin(t * 160 + Math.sin(t * 67) * 5))) })],
  storm: [0.95, 2, (r) => {
    const out = hiss(thud(silence(2.2), 40, 0.8, 0.9), r, { length: 0.3, kind: 'high', pitch: 2600, gain: (t) => 0.9 * strike(t, 0.16, 0.001) * (0.5 + 0.5 * Math.abs(Math.sin(t * 210))) });
    // It rolls away over the hills
    return hiss(out, r, { at: 0.04, length: 2.1, kind: 'low', pitch: (t) => 110 + 900 * Math.exp(-t * 5), gain: (t) => 1.1 * strike(t, 2, 0.01) * (0.65 + 0.35 * Math.sin(t * 19 + 3 * Math.sin(t * 7))) });
  }],
  // The sword sings, then the flames roar up
  blaze: [0.8, 2, (r) => {
    const out = ring(swish(thud(silence(1.5), 62, 0.4, 0.7), r, { length: 0.4, from: 400, to: 2100, narrow: 1.2, peak: 0.3, gain: 0.7 }), steel(740, 0.7), { gain: 0.1, attack: 0.02 });
    hiss(out, r, { at: 0.03, length: 1.4, kind: 'low', pitch: (t) => 300 + 1500 * Math.exp(-t * 3.5), gain: (t) => 1.1 * swell(t, 1.4, 0.12) * (0.75 + 0.25 * Math.sin(t * 43 + 3 * Math.sin(t * 17))) });
    return grains(out, r, { count: 22, length: 1.1, at: 0.15, pitch: [900, 3200], ring: 0.008, gain: 0.2, fall: 0.6 });
  }],
  singe: [0.3, 3, (r) => grains(hiss(silence(0.6), r, { length: 0.5, pitch: (t) => 1500 - t * 1400, narrow: 0.6, gain: (t) => 0.7 * swell(t, 0.5, 0.2) }), r, { count: 8, length: 0.4, pitch: [900, 2800], ring: 0.008, gain: 0.25 })],
  charge: [0.34, 1, (r) => swish(ring(silence(0.9), [...chime(note(12), 0.8), ...chime(note(19), 0.6)], { gain: 0.45, attack: 0.01 }), r, { length: 0.5, from: 300, to: 1500, peak: 0.8, gain: 0.3 })],
  nova: [0.9, 2, (r) => {
    const out = [12, 19, 24, 28].reduce((o, n, i) => ring(o, chime(note(n), 1.7 - i * 0.2), { at: i * 0.012, gain: 0.26, attack: 0.004 }), thud(silence(2), 48, 0.7, 1));
    return hiss(out, r, { length: 1, kind: 'low', pitch: (t) => 180 + 2400 * Math.exp(-t * 6), gain: (t) => 0.8 * strike(t, 0.9, 0.006) });
  }],
  dome: [0.42, 2, (r) => swish(ring(silence(1.1), [...chime(note(12), 1), ...chime(note(19.1), 0.8), ...chime(note(24), 0.6)], { gain: 0.4, attack: 0.006 }), r, { length: 0.3, from: 500, to: 1400, peak: 0.2, gain: 0.35 })],

  // What magic is made of: one short voice for each element, see manner.js
  flare: [0.5, 2, (r) => grains(hiss(silence(0.75), r, { length: 0.7, kind: 'low', pitch: (t) => 300 + 1700 * swell(t, 0.7, 0.2), gain: (t) => swell(t, 0.7, 0.18) * (0.8 + 0.2 * Math.sin(t * 51)) }), r, { count: 9, length: 0.5, at: 0.06, pitch: [900, 3000], ring: 0.008, gain: 0.2 })],
  frost: [0.38, 2, (r) => grains(ring(silence(0.8), [...chime(note(31), 0.5), ...chime(note(38), 0.35)], { gain: 0.3, attack: 0.006 }), r, { count: 26, length: 0.35, when: (u) => u ** 1.5, pitch: [2400, 6200], ring: 0.03, gain: 0.3, fall: 0.6 })],
  zap: [0.62, 3, (r) => hiss(thud(silence(0.4), 90, 0.12, 0.5), r, { length: 0.34, kind: 'high', pitch: 1900, gain: (t) => strike(t, 0.3, 0.001) * (0.35 + 0.65 * Math.abs(Math.sin(t * 190 + 3 * Math.sin(t * 61)))) })],
  thump: [0.6, 2, (r) => hiss(thud(silence(0.5), 66, 0.3, 1), r, { length: 0.3, kind: 'low', pitch: 480, gain: (t) => 0.7 * strike(t, 0.26, 0.006) })],
  clash: [0.45, 2, (r) => ring(swish(silence(0.6), r, { length: 0.18, from: 500, to: 2200, narrow: 1.5, gain: 0.8 }), steel(820 + r() * 60, 0.42), { at: 0.07, gain: 0.5 })],
  bloom: [0.36, 2, (r) => swish([12, 16, 21].reduce((out, n, i) => pluck(out, r, { at: 0.03 + i * 0.05, pitch: note(n), gain: 0.4, length: 0.7, soft: 0.8 }), silence(0.9)), r, { length: 0.4, from: 500, to: 1500, narrow: 0.6, gain: 0.25 })],
  dark: [0.32, 2, (r) => hiss(ring(silence(0.95), [[58, 0.7, 0.9], [87, 0.5, 0.8], [91, 0.3, 0.8]], { attack: 0.14 }), r, { length: 0.8, pitch: (t) => 420 - t * 320, narrow: 2.4, gain: (t) => 0.9 * swell(t, 0.8, 0.45) })],
  hiss: [0.34, 2, (r) => { const out = hiss(silence(0.7), r, { length: 0.6, pitch: (t) => 3600 - t * 2200, narrow: 0.9, gain: (t) => 0.7 * swell(t, 0.6, 0.2) }); for (let i = 0; i < 5; i++) ring(out, [[260 + r() * 300, 0.5, 0.07]], { at: 0.08 + r() * 0.4, bend: -0.5, attack: 0.008 }); return out; }],
  roar: [0.5, 2, (r) => { const rough = (t) => (0.4 + 0.6 * Math.abs(Math.sin(t * 105 + 2 * Math.sin(t * 13)))) * swell(t, 0.9, 0.22), out = hiss(silence(1), r, { length: 0.9, pitch: (t) => 250 - t * 110, narrow: 2.6, gain: rough }); hiss(out, r, { length: 0.9, pitch: (t) => 720 - t * 220, narrow: 2.8, gain: (t) => 0.7 * rough(t) }); return hiss(out, r, { length: 0.8, pitch: 1500, narrow: 1.6, gain: (t) => 0.16 * rough(t) }); }],
  glint: [0.34, 2, (r) => ring(ring(silence(0.8), chime(note(28), 0.6), { gain: 0.5 }), chime(note(33), 0.55), { at: 0.07 + r() * 0.01, gain: 0.45 })],
  surge: [0.5, 2, (r) => { const out = hiss(silence(0.95), r, { length: 0.85, kind: 'low', pitch: (t) => 380 + 1300 * swell(t, 0.85, 0.4), narrow: 0.7, gain: (t) => swell(t, 0.85, 0.35) }); for (let i = 0; i < 6; i++) ring(out, [[600 + r() * 800, 0.16, 0.07]], { at: 0.25 + r() * 0.45, bend: -0.35, attack: 0.004 }); return out; }],
  quake: [0.52, 2, (r) => grains(thud(silence(0.8), 50, 0.45, 1), r, { count: 20, length: 0.5, at: 0.02, when: (u) => u * u, pitch: [220, 950], ring: 0.03, gain: 0.25, fall: 0.8 })],
  shine: [0.34, 2, () => [24, 28, 31, 36].reduce((out, n, i) => ring(out, chime(note(n), 0.9 - i * 0.1), { at: i * 0.035, gain: 0.35, attack: 0.02 }), silence(1.1))],
  lull: [0.26, 2, () => ring(ring(silence(1.2), chime(note(12), 1.1), { gain: 0.6, attack: 0.07 }), chime(note(19), 0.9), { at: 0.1, gain: 0.45, attack: 0.07 })],
  chord: [0.42, 2, (r) => [0, 7, 12, 16, 19].reduce((out, n, i) => pluck(out, r, { at: i * 0.018, pitch: note(n), gain: 0.4, length: 1, soft: 0.35 }), silence(1.1))],
  warp: [0.36, 2, (r) => { const out = swish(silence(0.75), r, { length: 0.6, from: 260, to: 2100, narrow: 2.4, peak: 0.75, gain: 0.7 }); for (let i = 0; i < 4; i++) ring(out, wood(1150 - (i % 2) * 260), { at: i * 0.11, gain: 0.45 }); return out; }],
  hum: [0.26, 2, () => ring(silence(0.95), [[220, 0.6, 0.9], [223.5, 0.6, 0.9], [331, 0.35, 0.7], [664, 0.12, 0.5]], { attack: 0.09 })],
  heart: [0.6, 2, (r) => hiss(thud(thud(silence(0.6), 62, 0.16, 1), 54, 0.2, 0.8, 0.17), r, { at: 0.02, length: 0.4, pitch: 360, narrow: 0.7, gain: (t) => 0.25 * swell(t, 0.4, 0.3) })],
  // What abilities do
  heal: [0.38, 2, (r) => [12, 16, 19, 24].reduce((out, n, i) => ring(pluck(out, r, { at: i * 0.06, pitch: note(n), gain: 0.35, length: 1, soft: 0.8 }), chime(note(n + 12), 0.6), { at: i * 0.06, gain: 0.08, attack: 0.03 }), silence(1.3))],
  vanish: [0.3, 2, (r) => hiss(silence(0.6), r, { length: 0.55, narrow: 0.8, pitch: (t) => 1900 * Math.exp(-t * 5) + 200, gain: (t) => swell(t, 0.55, 0.12) })],
  blink: [0.4, 2, (r) => ring(swish(silence(0.6), r, { length: 0.17, from: 300, to: 3000, narrow: 1.6, peak: 0.85 }), chime(note(31), 0.4), { at: 0.15, gain: 0.35 })],
  summon: [0.5, 2, (r) => thud(ring(ring(swish(silence(1.3), r, { length: 0.45, from: 250, to: 1700, narrow: 1.2, peak: 0.8, gain: 0.5 }), chime(note(12), 0.8), { at: 0.36, gain: 0.4 }), chime(note(19), 0.7), { at: 0.4, gain: 0.3 }), 74, 0.24, 0.7, 0.36)],
  setup: [0.38, 2, (r) => ring(ring(silence(0.32), wood(300 + r() * 30), { gain: 0.8 }), steel(1500, 0.1), { at: 0.1, gain: 0.5 })],
  spinning: [0.42, 2, (r) => swish(swish(silence(0.5), r, { length: 0.26, from: 300, to: 1500, narrow: 1.4 }), r, { at: 0.21, length: 0.27, from: 260, to: 1200, narrow: 1.4, gain: 0.8 })],
  whistle: [0.16, 1, () => { const out = silence(0.6); let p = 0; for (let i = 0; i < 0.52 * RATE; i++) { const t = i / RATE; p += (TAU * (1500 + 900 * swell(t, 0.52, 0.72) + 14 * Math.sin(t * 70))) / RATE; out[i] = Math.sin(p) * swell(t, 0.52, 0.4) ** 0.5; } return out; }],
  swingFist: [0.24, 3, (r) => swish(silence(0.17), r, { length: 0.15, from: 240, to: 950, narrow: 0.9 })],
  hitFist: [0.5, 3, (r) => hiss(thud(silence(0.2), 105 + r() * 15, 0.11, 1), r, { length: 0.07, pitch: 950, narrow: 0.6, gain: (t) => 0.7 * strike(t, 0.06) })],
  hitIce: [0.5, 3, (r) => grains(ring(silence(0.4), chime(note(33), 0.25), { gain: 0.25 }), r, { count: 18, length: 0.14, when: (u) => u * u, pitch: [1800, 5200], ring: 0.025, gain: 0.5, fall: 0.5 })],
  ping: [0.34, 1, () => ring(ring(silence(1.1), chime(note(31), 0.7), { gain: 0.6 }), chime(note(36), 0.9), { at: 0.11, gain: 0.6 })],
  // Anyone who is not made of stone
  grunt: [0.34, 4, (r) => { const low = 120 + r() * 40, rough = (t) => (0.45 + 0.55 * Math.max(0, Math.sin(TAU * low * 0.5 * t))) * swell(t, 0.28, 0.25), out = hiss(silence(0.32), r, { length: 0.28, pitch: (t) => 330 - t * 420, narrow: 3, gain: rough }); return hiss(out, r, { length: 0.26, pitch: (t) => 860 - t * 700, narrow: 3, gain: (t) => 0.5 * rough(t) }); }],
  fall: [0.5, 3, (r) => hiss(thud(thud(silence(0.7), 88, 0.16, 0.7), 62, 0.22, 1, 0.14), r, { at: 0.1, length: 0.5, kind: 'low', pitch: 700, gain: (t) => 0.5 * swell(t, 0.5, 0.15) })],

  // Rock monsters
  growl: [0.5, 3, (r) => {
    const low = 21 + r() * 6;
    const rough = (t) => (0.35 + 0.65 * Math.max(0, Math.sin(TAU * low * t + 3 * Math.sin(t * 11)))) * swell(t, 0.75, 0.35);
    const out = hiss(silence(0.85), r, { length: 0.8, pitch: (t) => 170 + 90 * swell(t, 0.8, 0.4), narrow: 2, gain: rough });
    hiss(out, r, { length: 0.8, pitch: (t) => 480 + 160 * swell(t, 0.8, 0.4), narrow: 2.5, gain: (t) => 0.5 * rough(t) });
    return grains(out, r, { count: 10, length: 0.5, pitch: [240, 700], ring: 0.03, gain: 0.12 });
  }],
  slam: [0.8, 2, (r) => grains(hiss(thud(silence(1.2), 44, 0.6, 1), r, { length: 0.5, kind: 'low', pitch: 420, gain: (t) => strike(t, 0.4, 0.003) }), r, { count: 26, length: 0.8, at: 0.03, when: (u) => u * u, pitch: [280, 1300], ring: 0.03, gain: 0.22, fall: 0.8 })],
  crumble: [0.75, 2, (r) => thud(grains(hiss(silence(1.9), r, { length: 1.5, kind: 'low', pitch: 240, gain: (t) => 0.7 * swell(t, 1.5, 0.15) }), r, { count: 70, length: 1.5, when: (u) => u ** 1.7, pitch: [180, 1100], ring: 0.045, gain: 0.36, fall: 0.7 }), 58, 0.4, 0.8, 0.25)],
  rise: [0.55, 1, (r) => grains(hiss(silence(1.4), r, { length: 1.3, kind: 'low', pitch: 260, gain: (t) => 0.7 * swell(t, 1.3, 0.8) }), r, { count: 40, length: 1.2, when: (u) => 1 - u ** 1.6, pitch: [200, 900], ring: 0.04, gain: 0.3 })],

  // Heroes
  burn: [0.55, 1, (r) => hiss(hiss(silence(1.1), r, { length: 1, pitch: (t) => 5200 - t * 2600, narrow: 0.6, gain: (t) => 0.8 * strike(t, 1, 0.01) }), r, { length: 0.35, pitch: 420, gain: (t) => swell(t, 0.35, 0.3) })],
  heroDown: [0.42, 1, (r) => pluck(pluck(pluck(hiss(thud(silence(1.6), 90, 0.2, 0.8), r, { length: 0.2, pitch: 500, gain: (t) => 0.5 * strike(t, 0.2) }), r, { at: 0.12, pitch: note(12), gain: 0.4 }), r, { at: 0.3, pitch: note(8), gain: 0.4 }), r, { at: 0.52, pitch: note(5), gain: 0.45 })],
  heroBack: [0.38, 1, (r) => [0, 7, 12, 16].reduce((out, n, i) => pluck(out, r, { at: i * 0.09, pitch: note(n), gain: 0.4 }), silence(1.8))],
  change: [0.36, 1, (r) => [12, 16, 19].reduce((out, n, i) => pluck(out, r, { at: 0.04 + i * 0.05, pitch: note(n), gain: 0.35, length: 0.9 }), swish(silence(1.1), r, { length: 0.3, from: 300, to: 1200, peak: 0.25, narrow: 0.6 }))],

  // Village
  talk: [0.3, 4, (r) => [0, 1, 2].reduce((out, i) => ring(out, wood(note(9 + Math.floor(r() * 6) * 2)), { at: i * (0.1 + r() * 0.03), gain: 0.8 - i * 0.12 }), silence(0.45))],
  hoot: [0.24, 3, (r) => [[0, 0.16], [0.24, 0.3]].reduce((out, [at, length]) => ring(out, [[330 + r() * 24, 1, length], [660, 0.12, length * 0.6]], { at, attack: 0.05, gain: 0.7 }), silence(0.9))],
  accept: [0.5, 1, (r) => [0, 7, 12, 16, 19].reduce((out, n, i) => pluck(out, r, { at: i * 0.035, pitch: note(n), gain: 0.35, length: 1.9, soft: 0.4 }), silence(2.1))],
  pickup: [0.42, 1, (r) => [[12, 0], [19, 0.07]].reduce((out, [n, at]) => pluck(out, r, { at, pitch: note(n), gain: 0.4, length: 0.8 }), silence(1))],
  ready: [0.48, 1, (r) => [[12, 0], [16, 0.12], [19, 0.24], [24, 0.4]].reduce((out, [n, at]) => ring(pluck(out, r, { at, pitch: note(n), gain: 0.35, length: 1.4 }), chime(note(n + 12), 0.9), { at, gain: 0.12 }), silence(2))],
  pay: [0.52, 1, (r) => {
    const out = [0, 4, 7, 12, 16].reduce((o, n, i) => pluck(o, r, { at: 0.25 + i * 0.05, pitch: note(n), gain: 0.32, length: 1.6 }), silence(2.1));
    for (let i = 0; i < 9; i++) ring(out, coin(2300 + r() * 1500), { at: i * 0.055 + r() * 0.03, gain: 0.32 });
    return out;
  }],
  open: [0.34, 1, () => ring(ring(silence(1.2), chime(note(28), 0.9), { gain: 0.6 }), chime(note(24), 1), { at: 0.16, gain: 0.6 })],
  close: [0.3, 1, () => ring(ring(silence(0.9), chime(note(24), 0.6), { gain: 0.5 }), chime(note(19), 0.7), { at: 0.13, gain: 0.5 })],
  tick: [0.2, 2, (r) => ring(silence(0.16), wood(560 + r() * 40))],
  buy: [0.48, 1, (r) => {
    const out = [7, 12, 16].reduce((o, n, i) => pluck(o, r, { at: 0.16 + i * 0.06, pitch: note(n), gain: 0.35, length: 1.3 }), silence(1.6));
    for (let i = 0; i < 4; i++) ring(out, coin(2400 + r() * 1200), { at: i * 0.05, gain: 0.35 });
    return out;
  }],
  wear: [0.34, 1, (r) => pluck(swish(silence(0.8), r, { length: 0.24, from: 500, to: 1500, narrow: 0.6 }), r, { at: 0.1, pitch: note(16), gain: 0.35, length: 0.7 })],
  off: [0.3, 1, (r) => swish(silence(0.28), r, { length: 0.26, from: 1300, to: 500, narrow: 0.6 })],
  poor: [0.34, 1, () => ring(ring(silence(0.4), wood(230)), wood(185), { at: 0.13 })],

  // Around you
  bird: [0.2, 6, (r) => {
    const out = silence(1.1);
    const base = 2300 + r() * 1500, calls = 2 + Math.floor(r() * 4), bow = r() * 0.5 - 0.2, gap = 0.12 + r() * 0.08;
    for (let k = 0; k < calls; k++) {
      const start = Math.floor((k * gap + r() * 0.02) * RATE), long = 0.05 + r() * 0.06;
      let phase = 0;
      for (let i = 0; i < long * RATE; i++) {
        const t = i / RATE;
        phase += (TAU * base * (1 + bow * (t / long) + 0.05 * Math.sin(t * 190))) / RATE;
        out[start + i] += (Math.sin(phase) + 0.12 * Math.sin(phase * 2)) * swell(t, long, 0.35) * (0.7 + r() * 0.02);
      }
    }
    return out;
  }],
  // A drop of water in a cave
  drip: [0.3, 4, (r) => ring(silence(0.4), [[950 + r() * 500, 0.6, 0.14], [2100 + r() * 700, 0.2, 0.07]], { at: 0.01, bend: -0.35, attack: 0.004 })],
  bubble: [0.3, 4, (r) => {
    const out = silence(0.4);
    for (let k = 0; k < 2; k++) ring(out, [[110 + r() * 130, 0.8, 0.12 + r() * 0.08]], { at: k * (0.08 + r() * 0.08), bend: -0.55, attack: 0.02 });
    return out;
  }],
  // Low and round, and slow to swell: a breeze without any hiss
  wind: [0.17, 1, (r) => loop(17, (out) => hiss(hiss(out, r, { length: 18.2, kind: 'low', pitch: (t) => 210 + 50 * Math.sin(t * 0.37) + 25 * Math.sin(t * 0.83), narrow: 0.7, gain: (t) => 0.7 + 0.2 * Math.sin(t * 0.31 + 1) }), r, { length: 18.2, kind: 'low', pitch: 420, narrow: 0.6, gain: (t) => 0.16 + 0.07 * Math.sin(t * 0.45) }))],
  coldwind: [0.17, 1, (r) => loop(19, (out) => hiss(hiss(out, r, { length: 20.2, kind: 'low', pitch: (t) => 270 + 60 * Math.sin(t * 0.33) + 25 * Math.sin(t * 0.71), narrow: 1, gain: (t) => 0.65 + 0.2 * Math.sin(t * 0.33) }), r, { length: 20.2, pitch: (t) => 520 + 70 * Math.sin(t * 0.27), narrow: 1.6, gain: (t) => 0.1 + 0.06 * Math.sin(t * 0.27) }))],
  waterfall: [0.3, 1, (r) => loop(7, (out) => grains(hiss(hiss(out, r, { length: 8.2, kind: 'low', pitch: (t) => 520 + 60 * Math.sin(t * 1.7), narrow: 0.6, gain: (t) => 0.7 + 0.08 * Math.sin(t * 2.9) }), r, { length: 8.2, pitch: 1500, narrow: 0.5, gain: (t) => 0.26 + 0.05 * Math.sin(t * 3.7) }), r, { count: 90, length: 8, pitch: [600, 1900], ring: 0.012, gain: 0.12 }))],
  rumble: [0.42, 1, (r) => loop(8, (out) => hiss(out, r, { length: 10, kind: 'low', pitch: (t) => 105 + 25 * Math.sin(t * 1.1), narrow: 0.9, gain: (t) => 0.8 + 0.2 * Math.sin(t * 2.3) }))],
  fire: [0.34, 1, (r) => loop(6, (out) => grains(hiss(out, r, { length: 7.2, pitch: 420, narrow: 0.5, gain: (t) => 0.22 + 0.06 * Math.sin(t * 5) }), r, { count: 60, length: 7.1, pitch: [900, 3400], ring: 0.007, gain: 0.7 }))],

  // Music: one string and one soft bell, played at other speeds for other notes
  string: [0.5, 1, (r) => ring(pluck(silence(3), r, { pitch: D3 * 2, length: 2.9, soft: 0.75 }), [[D3 * 2, 0.25, 1.4]], { attack: 0.004 })],
  low: [0.5, 1, (r) => ring(pluck(silence(3.4), r, { pitch: D3 / 2, length: 3.2, soft: 0.9 }), [[D3 / 2, 0.4, 2.2]], { attack: 0.008 })],
  bell: [0.4, 1, () => ring(silence(2.6), [...chime(D3 * 4, 2.4), [D3 * 4 * 1.003, 0.3, 2]], { attack: 0.01 })],
};

export const SOUNDS = Object.keys(RECIPES);
/** The pitch that the music sounds were made at, in half steps above the low D. */
export const MUSIC_PITCH = { string: 12, low: -12, bell: 24 };

/** Makes all versions of one sound, evenly loud: the highest peak is the loudness in the recipe. */
export function makeSound(name) {
  const [loud, versions, recipe] = RECIPES[name];
  const looped = ['wind', 'coldwind', 'waterfall', 'rumble', 'fire'].includes(name);
  return Array.from({ length: versions }, (_, i) => {
    const samples = recipe(random(i * 97 + name.length * 13 + 5));
    let peak = 0;
    for (const v of samples) peak = Math.max(peak, Math.abs(v));
    const last = samples.length - 1;
    for (let k = 0; k <= last; k++) samples[k] *= (loud / peak) * (looped ? 1 : Math.min(1, (last - k) / 200));
    return samples;
  });
}

/** The echo of an open valley, for left and right. An echo has to match the sample rate of the device. */
export function makeEcho(rate) {
  return [1, 2].map((side) => {
    const r = random(side * 31);
    const out = new Float32Array(Math.ceil(1.9 * rate));
    let smooth = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      smooth += (r() * 2 - 1 - smooth) * (0.5 * Math.exp(-t * 1.6) + 0.06);
      out[i] = smooth * strike(t, 1.8, 0.012);
    }
    return out;
  });
}
