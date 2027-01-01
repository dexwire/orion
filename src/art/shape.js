// Shapes and timings that the models, the land and the game agree on.

export const ROLL = { time: 0.42, speed: 13, rest: 0.12 };
export const HOP = { time: 0.5, speed: 10.9, rest: 0.08, up: 5.9 };
export const DASH = { time: 0.26, speed: 26, rest: 1.2, reach: 1, hurts: 2, push: 2 };
export const SPIN = { time: 0.46, strike: 0.1, blast: 2.4, chase: 1, hurts: 1, push: 2 };
export const BOMB = { rest: 1.4, throwTime: 0.16, range: 11, flight: 0.85, gravity: 20, blast: 3, hurts: 4, push: 4 };
export const STORM = { rest: 1.8, throwTime: 0.3, blast: 3, hurts: 4, push: 2, daze: 1 };
export const NOVA = { hold: 0.9, gone: 1, rest: 1.9, blast: 3, hurts: 3, push: 4, daze: 1 };
export const OAK_FORT = {
  trunk: 2.6,
  foot: { r: 3.4, up: 3.9 }, // it is thicker at the bottom, up to this height
  decks: [
    { up: 4.6, r: 6.8, steps: 17, stairs: { r: 7.75, from: -2.2, wide: 1.8 } },
    { up: 8.4, r: 4.5, steps: 14, stairs: { r: 5.3, from: 1.0, wide: 1.5 } },
  ],
  step: 0.76, // metres from one step to the next
  hut: { angle: 0.15, out: 4.55, r: 1.25 },
  drum: { angle: -0.3, out: 8.4 }, // where the path arrives
};
export const PYRAMID = { wide: 18, in: 2.4, steps: 7, step: 1 };
export const WELL = { floor: 0.2, water: 0.62, rim: 0.86, wide: 1.1, steps: [{ z: 2.31, top: 0.28 }, { z: 1.93, top: 0.57 }, { z: 1.55, top: 0.86 }] };
export const CAP = { up: 4.35, r: 2.35, tall: 1.5 };
export const TRUNK_DOOR = { angle: 0.2, out: 2.9, r: 2.1, h: 3.9 };
export const CRYSTAL_COLORS = [['#4a1fb8', '#a878ff'], ['#0f6fb0', '#5cd0f4'], ['#a81f84', '#ff7ad0'], ['#2444c8', '#7c9cff'], ['#0f8a70', '#5cecc0'], ['#c22a0c', '#ffb03c']];
export const LILY_COLORS = [['#2f9ad8', '#c8f8ff'], ['#c84a9a', '#ffd8f0'], ['#5a6ae0', '#e0d8ff']];
export const WALL = { r: 37, deep: 2.2, top: 4.6, gate: 3.4, arch: 3.9, tower: 2, step: 0.28, tread: 0.55, wide: 1.5 };
export const KEEP = { x: 0, z: -25, w: 17, d: 12, thick: 1.2, arch: 2.7, bottom: 5.6, top: 6.5, tower: 1.9, back: { w: 7, d: 5, top: 13 }, dais: [[6, 3.4, 0.28], [4.4, 2.5, 0.56]] };
export const MIRROR = { x: 5.4, z: -23.2, yaw: Math.PI / 2, r: 1, up: 0.18, glass: 1.35 };
export const PLINTH = { r: 0.46, up: 0.9 };
export const ISLE = {
  name: 'sky', x: 0, z: 0, top: 34, thick: 2.6,
  lobes: [[0, 0, 13.5], [-9.5, -5.5, 7], [6.5, -9.5, 6.5], [10, 6, 7], [-7, 9.5, 6.5]],
  root: [[10.5, 6.5], [5.5, 11]],
  islets: [[-25, 3.5, 7, 3], [25, -4, -10, 2.6], [21, 4.5, 21, 3.4], [-12, -6, 25, 2.7]],
  roosts: [[11.5, 7, 1.1], [-7.5, 10.8, 1], [2.2, 11.2, 0.85], [12, -2.6, 0.9]],
  drums: [[8, 9.6], [-5.4, 12.6]],
  owls: [[-4.5, -4.5], [4.5, -5], [6, 3.5], [-5, 5], [0.5, -7.5]],
  nests: [[-3.6, 13, 0.8], [15, 2.6, 0.7]],
  perches: [[-6.8, -8.8], [-13.4, -3], [3, -12.6], [9.8, -8.2], [6.6, 9.6], [-2, 7.4]],
  starglass: [-10.6, 6.2],
};
export const SNOW_ISLE = {
  name: 'snowsky', x: 0, z: 0, top: 72, thick: 2.6,
  lobes: [[0, 0, 11], [-7.5, 4.5, 6.5], [7, -5, 6], [5, 8, 5.5]],
  root: [[8.5, 6], [4.5, 9.5]],
  islets: [[-21, 3, -8, 2.7], [20, -3.5, 9, 2.6], [4, 5, 22, 3]],
  roosts: [[8.8, -4.6, 0.95], [-8.2, 5.6, 1], [4.6, 9, 0.85]],
  drums: [[7.4, -1.4]],
  owls: [[-4, -4], [4.4, 4.2], [-3.6, 7.2]],
  nests: [[-11, 2.4, 0.75]],
  perches: [[-8, -2.6], [2, -9.4], [9.2, 6.4], [-1.4, 8.6]],
};
export function reachOf(angle, isle = ISLE) {
  const dx = Math.cos(angle), dz = Math.sin(angle);
  let most = 0;
  for (const [x, z, r] of isle.lobes) {
    const along = dx * x + dz * z, inside = r * r - x * x - z * z + along * along;
    if (inside > 0) most = Math.max(most, along + Math.sqrt(inside));
  }
  return most;
}

// The three swings of each way of fighting, by the number of the weapon in rules/arms.js.
const swipe = { windup: 0.12, active: 0.16, recover: 0.18, reach: 1.7, arc: 0.2, hurts: 1, lunge: 4, push: 1 };
const heavy = { ...swipe, windup: 0.2, active: 0.18, recover: 0.2, reach: 1.9 };
const sling = { shot: 'stone', windup: 0.14, active: 0.1, recover: 0.12, hurts: 1, lunge: 0 };
const cast = { shot: 'magic', windup: 0.14, active: 0.12, recover: 0.16, hurts: 1, lunge: 0 };
const jab = { ...swipe, windup: 0.16, active: 0.1, recover: 0.3, // slow at first: speed is learned
  reach: 1.35, arc: 0.3, lunge: 4.5, push: 0.7 };
const bash = { ...swipe, windup: 0.13, recover: 0.2, reach: 1.55, lunge: 5, push: 2.6 };
const knife = { shot: 'blade', windup: 0.09, active: 0.08, recover: 0.09, hurts: 1, lunge: 0 };
const thrust = { ...swipe, windup: 0.14, active: 0.12, recover: 0.2, reach: 2.75, arc: 0.82, lunge: 3, push: 1.4 };
const pan = { ...swipe, windup: 0.16, recover: 0.2, reach: 1.75, push: 1.6 };
const bow = { shot: 'arrow', windup: 0.34, active: 0.08, recover: 0.22, hurts: 1, lunge: 0 };
const crossbow = { shot: 'bolt', windup: 0.1, active: 0.08, recover: 1.2, hurts: 1, lunge: -2 };
const chain = { ...swipe, windup: 0.3, active: 0.24, recover: 0.3, reach: 2.9, arc: -0.05, lunge: 2, push: 2.2 };
const rang = { shot: 'rang', windup: 0.16, active: 0.1, recover: 0.55, hurts: 1, lunge: 0 };
const axe = { ...swipe, windup: 0.24, active: 0.18, recover: 0.26, reach: 2, arc: 0.1, lunge: 4.5, push: 0.9 };
export const COMBOS = [
  // Blinx spins and hits everything around him.
  [swipe, { ...swipe, hurts: 2 }, { ...swipe, windup: 0.12, active: 0.3, recover: 0.28, reach: 2.1, arc: -1, hurts: 3, lunge: 6, push: 2 }],
  // Sledge brings the hammer down with a burst of lightning.
  [heavy, { ...heavy, hurts: 2 }, { ...swipe, windup: 0.4, active: 0.14, recover: 0.42, reach: 2.7, arc: -0.2, hurts: 3, lunge: 5, push: 3 }],
  // Gimpers' slingshot. The third pull is longer and hits harder. More than one stone takes an ability.
  [sling, sling, { ...sling, windup: 0.26, recover: 0.24 }],
  // Muddletop's magic balls. The third one is the big one.
  [cast, cast, { ...cast, windup: 0.28, recover: 0.3 }],
  // Fists: left, right, and up under the chin.
  [jab, jab, { ...jab, windup: 0.28, active: 0.12, recover: 0.4, reach: 1.7, hurts: 3, lunge: 5, push: 3 }],
  // Shield: a bash, a backhand, and the rim comes down.
  [bash, { ...bash, arc: 0 }, { ...bash, windup: 0.28, recover: 0.3, reach: 2.2, arc: -0.3, hurts: 3, push: 4.5 }],
  // Knives: two quick ones, and one with a run-up.
  [knife, knife, { ...knife, windup: 0.18, recover: 0.2 }],
  // Spear: two long thrusts, then all the way around.
  [thrust, { ...thrust, hurts: 2 }, { ...swipe, windup: 0.2, active: 0.28, recover: 0.3, reach: 2.9, arc: -1, hurts: 3, lunge: 2, push: 3 }],
  // Whatever is at hand, swung like a hammer, only sooner.
  [pan, { ...pan, hurts: 2 }, { ...pan, windup: 0.32, recover: 0.36, reach: 2.5, arc: -0.2, hurts: 3, lunge: 5, push: 3 }],
  // Bow: drawn, and let go. The third time it is drawn all the way.
  [bow, bow, { ...bow, windup: 0.54, recover: 0.3 }],
  // Crossbow: off at once, and then it has to be loaded again.
  [crossbow, crossbow, { ...crossbow, windup: 0.3, recover: 1.3 }],
  // Ball and chain: two wide sweeps, and once all around.
  [chain, { ...chain, hurts: 2 }, { ...chain, windup: 0.4, active: 0.34, recover: 0.4, reach: 3.5, arc: -1, hurts: 3, push: 4 }],
  // Boomerang: gone for a moment, and back in the hand for the next throw.
  [rang, rang, { ...rang, windup: 0.3, recover: 0.6 }],
  // Great axe: two deep cuts, and one from above.
  [axe, { ...axe, hurts: 2 }, { ...axe, windup: 0.42, active: 0.14, recover: 0.42, reach: 2.6, arc: -0.1, hurts: 3, lunge: 5, push: 2 }],
];

/** Timing of the blow someone is striking. Foes bring their own in stats. */
export const swingOf = (f) => (f.kind === 'player' ? COMBOS[f.weapon][f.combo] : f.stats);
export const forward = (yaw) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });

/** How far a point is outside of an obstacle, and the way out of it. */
export function edgeOf(c, x, z) {
  let dx = x - c.x;
  let dz = z - c.z;
  if (c.r !== undefined) {
    const d = Math.hypot(dx, dz);
    return { dist: d - c.r, x: d > 0 ? dx / d : 1, z: d > 0 ? dz / d : 0 };
  }
  // A box, possibly turned. Work in its own directions, then turn the answer back.
  const cos = Math.cos(c.yaw ?? 0), sin = Math.sin(c.yaw ?? 0);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  const ox = Math.abs(lx) - c.w / 2;
  const oz = Math.abs(lz) - c.d / 2;
  let nx, nz, dist;
  if (ox <= 0 && oz <= 0) {
    [nx, nz] = ox > oz ? [Math.sign(lx) || 1, 0] : [0, Math.sign(lz) || 1];
    dist = Math.max(ox, oz);
  } else {
    nx = Math.max(0, ox) * Math.sign(lx);
    nz = Math.max(0, oz) * Math.sign(lz);
    dist = Math.hypot(nx, nz);
    nx /= dist;
    nz /= dist;
  }
  return { dist, x: nx * cos + nz * sin, z: -nx * sin + nz * cos };
}
export function topOf(c, x, z) {
  if (c.peak === undefined) return c.top;
  return c.peak - (c.peak - c.top) * Math.min(1, Math.max(0, Math.hypot(x - c.x, z - c.z) - 0.4) / (c.r - 0.4));
}
