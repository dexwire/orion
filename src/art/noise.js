// Small maths helpers shared by the land and the models.

/** Repeatable random numbers, so the world looks the same every time. */
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export const fade = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a + (b - a) * t;

// The land asks for the same corners over and over while it is built, and looking one up is faster than its sine.
const KEPT = 1 << 14, corners = new Float64Array(KEPT), keys = new Int32Array(KEPT * 3).fill(0x7fffffff);
function corner(x, y, z) {
  const at = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (KEPT - 1), k = at * 3;
  if (keys[k] === x && keys[k + 1] === y && keys[k + 2] === z) return corners[at];
  keys[k] = x;
  keys[k + 1] = y;
  keys[k + 2] = z;
  return (corners[at] = hash(x, y, z));
}

/** Smooth noise from 0 to 1. */
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
  const layer = (k) => mix(
    mix(corner(X, Y, k), corner(X + 1, Y, k), u),
    mix(corner(X, Y + 1, k), corner(X + 1, Y + 1, k), u), v);
  return w === 0 ? layer(Z) : mix(layer(Z), layer(Z + 1), w);
}

/** 0 below a, 1 above b, smooth between. Works with a > b too. */
export const smooth = (a, b, v) => fade(Math.min(1, Math.max(0, (v - a) / (b - a))));
