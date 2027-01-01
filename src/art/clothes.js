// Clothes for any body. They are further layers of clay over its skin, so one set of them fits everybody. They change how someone looks and nothing else.
import * as THREE from 'three';
import { Kit, ball, limb, ring, rod } from './kit.js';
import { mix, noise, smooth } from './noise.js';
import { Clay } from './sculpt.js';
import { pouch } from './heroes.js';

/** Everything one can wear, and what it is called. The shorts are what everyone starts with. */
export const OUTFITS = { sack: 'Old shorts', tunic: 'Tunic', vest: 'Open vest', straps: 'Furs and kilt', coat: 'Long coat', robe: 'Robe', plate: 'Breastplate', royal: 'Royal robe' };

const DARK = '#432a1c', BRASS = '#d9a441', IRON = '#9aa3b0';
const to = (hex) => { const c = new THREE.Color(hex); return (out, k) => out.lerp(c, Math.min(1, Math.max(0, k))); }, dirt = to('#4a3420'), patch = to('#5f5a3c'), thread = to('#e4d3a4'), ink = to('#1c1820');
const mixed = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`, along = (a, b, k, z) => [mix(a[0], b[0], k), mix(a[1], b[1], k), z];
/** Points of a closed line: where(angle). */
const loop = (where, n) => Array.from({ length: n + 1 }, (_, i) => where((i / n) * Math.PI * 2));
/** The numbers of the shapes that a garment leaves out: everything but the trunk, and the arms if it has sleeves. */
const bareOf = (skin, sleeves) => skin.shapes.flatMap((s, i) => (s.of && !s.tuft && s.of.some((b) => b !== 'head') && s.of.every((b) => /^(hips|chest|head)$/.test(b) || (sleeves && /^(arm|fore)[RL]$/.test(b))) ? [] : [i]));

/** The same cloth under both, so it is kept only once. */
export const clothOf = (wear) => (wear === 'plate' ? 'tunic' : wear);

/** A foot with toes, for whoever goes without boots. */
export function bareFoot(skin, x, k) {
  skin.limb('footR', [[x, 0.08, 0.034], [x + 0.002, 0.056, -0.05], [x + 0.006, 0.036, -0.125]], [0.042 * k, 0.045 * k, 0.041 * k], { mirror: true }).blob('footR', [x, 0.034, 0.045], [0.036 * k, 0.032, 0.034], { mirror: true });
  for (const [dx, dz, r] of [[-0.027, -0.172, 0.0195], [0.003, -0.175, 0.0155], [0.026, -0.166, 0.0145], [0.045, -0.15, 0.013]]) skin.blob('footR', [x + dx * k, 0.02, dz], [r * k, 0.018, r * 1.35], { mirror: true, blend: 0.01 });
}

/**
 * Puts clothes on a skin. f: where the shoulder (S), elbow (E), wrist (W), hips and legs (lx, L, x) of that body are; t: its girth; a1, l1, tt, k: how thick arms, legs, neck and feet are;
 * feet, furry; dz: how far back the middle of its trunk is; throat: the width of its neck, if it is unusual.
 */
export function clothe(clay, skin, f, wear) {
  const { S, E, W, lx, hips, sh, sw, t, L, a1, l1, tt, k, x, furry, dz = 0, puff = 0 } = f, deep = sh - hips;
  // Trousers are of leather, so that only the clothes above take the chosen colour.
  const waist = hips + 0.075, short = f.feet !== 'boot', cuffed = L * (short ? 0.5 : 0.34) + 0.02;
  // ---- Clothes. What is of cloth takes the colour that was chosen; linen, leather and gold keep theirs.
  const cloth = '#5a78a8', /** What hangs moves with the thighs. Below the knees the back of it is pushed up by the calves. */
    swing = (q, y, z) => { const side = q > 0 ? 'R' : 'L', v = f.legless ? 0 : smooth(hips + 0.03, hips - 0.13, y) * smooth(0.0, 0.1, Math.abs(q)) * 0.86, s = smooth(L * 0.5 + 0.1, L * 0.5 - 0.07, y) * mix(0.12, 0.92, smooth(-0.06, 0.1, z)); return [['hips', 1 - v], [`leg${side}`, v * (1 - s)], [`shin${side}`, v * s]]; };
  const trim = (o = {}) => clay.layer({ color: '#d9a94e', top: '#ecc878', grain: 'gold', blend: 0.01, cell: 0.0092, ...o });
  /** A skirt with folds, an even number or they do not meet behind, and a border sewn along its edge. gap: how wide it is open in front, as an angle that may grow downwards. */
  const skirt = (rows, { folds, deep, hem = () => 0, gap = null, border = 0.0205, edge = {}, look = {} }) => {
    clay.layer({ color: cloth, grain: 'cloth', edge: 0.008, ...look }).drape(rows, { thick: f.rock ? 0.0215 : 0.0175, z: 0.004 + dz, bones: swing, folds, deep, hem, open: gap && ((a, y) => (gap(y) - Math.abs(a)) * 0.2) });
    const top = rows[0][0], bottom = rows.at(-1)[0];
    const point = (a, y) => { let i = 0; while (i < rows.length - 2 && y < rows[i + 1][0]) i++; const [ya, xa, za] = rows[i], [yb, xb, zb] = rows[i + 1], q = Math.min(1, Math.max(0, (ya - y) / (ya - yb))), down = Math.min(1, Math.max(0, (top - y) / (top - bottom))), fold = 1 + (Math.cos(a * folds) * 0.7 + Math.cos(a * folds * 0.5 + 1.3) * 0.5) * (deep / 0.3) * down, r = 1 / Math.hypot(Math.sin(a) / (mix(xa, xb, q) * fold), Math.cos(a) / (mix(za, zb, q) * fold)); return [Math.sin(a) * r, y, 0.004 + dz - Math.cos(a) * r]; };
    if (!border) return point;
    const path = [], low = bottom + 0.012, g0 = gap ? gap(low) : 0;
    if (gap) for (let i = 0; i < 9; i++) { const y = mix(top - 0.02, low + hem(g0), i / 9); path.push(point(gap(y), y)); }
    for (let i = 0; i <= 56; i++) { const a = mix(g0, Math.PI * 2 - g0, i / 56); path.push(point(a > Math.PI ? a - Math.PI * 2 : a, low + hem(a > Math.PI ? a - Math.PI * 2 : a))); }
    if (gap) for (let i = 8; i >= 0; i--) { const y = mix(top - 0.02, low + hem(-g0), i / 9); path.push(point(-gap(y), y)); }
    trim(edge).limb(swing, path, path.map(() => border), { per: 1 });
    return point;
  };
  const throat = f.throat ?? 0.094 * tt + 0.004, /** Above 0 where a garment is open for the neck. dip: how far down in front. */ bare = (q, y, z, dip = 0) => Math.min(y - sh - 0.005 - 0.062 * smooth(-0.03, 0.03, z) + dip * smooth(0, -0.06, z) * smooth(throat, 0, Math.abs(q)), throat - Math.hypot(q, (z - 0.012) / (z < 0 ? 1 + dip * 4 : 1)));
  const cuffAt = (layer, a, b, q, r, size, o = {}) => { const c = along(a, b, q, mix(a[2], b[2], q)), d = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...d), u = [-d[1] / n, d[0] / n]; layer.limb(o.bone ?? 'foreR', loop((v) => [c[0] + u[0] * Math.sin(v) * r, c[1] + u[1] * Math.sin(v) * r, c[2] - Math.cos(v) * r], 16), size, { per: 1, mirror: true, blend: 0.008 }); };
  /** A rolled collar round the neck. dip: how far it comes down in front. */
  const collar = (o, r, dip, gap = 0, lift = 0, wide = 0.01) => { const l = clay.layer({ grain: 'cloth', color: cloth, blend: 0.02, cell: 0.0125, ...o }), pts = []; for (let i = 0; i <= 18; i++) { const a = mix(gap, Math.PI * 2 - gap, i / 18), front = (Math.cos(a) + 1) / 2; pts.push([Math.sin(a) * (throat + wide), sh + 0.07 + lift - front * dip - front ** 6 * dip * 0.6 + (1 - front) * 0.012, 0.012 - Math.cos(a) * (throat + wide + front ** 3 * dip * 0.5)]); } l.limb('chest', pts, pts.map(() => r), { per: 1 }); return l; };
  const bracer = (color = '#6b4329') => { const l = clay.layer({ color, top: mixed(color, '#c89a68', 0.3), grain: 'leather', blend: 0.01, edge: 0.008 }).limb('foreR', [along(E, W, 0.34, 0.032), along(E, W, 0.9, 0.008)], [0.06 * a1 + 0.004, 0.046 * a1 + 0.003], { mirror: true, flat: 1 }); cuffAt(trim(), E, W, 0.36, 0.061 * a1 + 0.002, 0.0095); cuffAt(trim(), E, W, 0.9, 0.046 * a1 + 0.002, 0.009); return l; };
  const belted = (y, r, color = '#4a2d1d') => clay.layer({ color, top: mixed(color, '#b88858', 0.28), grain: 'leather', blend: 0.01, edge: 0.008, cell: 0.0125 }).drape([[y + 0.034, r, r * 0.93], [y - 0.034, r + 0.004, r * 0.93 + 0.004]], { bones: () => [['hips', 1]], thick: 0.016, z: dz });
  /** Plain old shorts, patched and frayed, held up by a bit of rope. Everyone starts in these, and they cannot be dyed. */
  function shorts() {
    const end = f.legless ? hips - 0.12 : L * 0.56, ragged = (q, z) => noise(q * 40 + 20, 3, z * 40 + 20) * 0.026;
    const worn = (q, nn, c) => {
      dirt(c, smooth(0.52, 0.72, noise(q.x * 9 + 30, q.y * 7, q.z * 9 + 30)) * 0.3); dirt(c, smooth(end + 0.045, end, q.y) * 0.35);
      for (const [px, py, r, front] of [[lx + 0.02, mix(end, hips, 0.5), 0.036, -1], [-lx, mix(end, hips, 0.62), 0.04, 1]]) { // patches, sewn on with big stitches
        if (nn.z * front < 0.15) continue; const dx = q.x - px, dy = q.y - py, d = Math.max(Math.abs(dx * 0.96 + dy * 0.28), Math.abs(dy * 0.96 - dx * 0.28)) - r;
        if (d < 0) patch(c, 0.8); if (Math.abs(d + 0.008) < 0.0045 && Math.sin((Math.abs(dx) > Math.abs(dy) ? dy : dx) * 320) > -0.1) thread(c, 0.85); else if (Math.abs(d) < 0.005) dirt(c, 0.6);
      }
    };
    clay.layer({ color: '#86663f', top: '#a3835a', grain: 'linen', paint: worn, blend: 0.035, edge: 0.01, inside: (q, y, z) => Math.max(y - waist + 0.004, end + ragged(q, z) - y) })
      .blob('hips', [0, hips + 0.005, 0.004 + dz], [0.162 * t, 0.135, 0.152 * t]).limb(...(f.legless ? ['hips', [[0, hips + 0.02, 0.004], [0, hips - 0.1, 0.008], [0.01, hips - 0.2, 0.01]], [0.168, 0.164, 0.15]] : [['hips', 'legR', 'legR'], [[lx * 0.72, hips, 0], [lx, L * 0.82, -0.002], [lx + 0.014, end - 0.05, -0.02]], [0.104 * l1, 0.109 * l1, 0.106 * l1], { mirror: true }]));
    if (!f.legless) clay.layers.at(-1).blob('hips', [0, end - 0.03, 0], [0.026, 0.2, 0.4], { cut: true, blend: 0.025 }); // two legs, not a skirt
    const rope = clay.layer({ color: '#b89c68', top: '#d8c090', grain: 'linen', blend: 0.004, cell: 0.0098 }), R = 0.148 * t + 0.006, y0 = waist - 0.022, round = (k) => loop((a) => [Math.sin(a) * (R + Math.cos(a * 20 + k) * 0.006), y0 + Math.sin(a * 20 + k) * 0.007, 0.004 + dz - Math.cos(a) * (R * 0.94 + Math.cos(a * 20 + k) * 0.006)], 60);
    for (const k of [0, Math.PI]) { const pts = round(k); rope.limb('hips', pts, pts.map(() => 0.0092), { per: 1 }); }
    const fz = 0.004 + dz - R * 0.94 - 0.01; rope.blob('hips', [0.02, y0, fz], [0.02, 0.016, 0.014]).limb('hips', [[0.02, y0, fz - 0.004], [0.033, y0 - 0.055, fz - 0.012], [0.03, y0 - 0.115, fz - 0.016]], [0.0095, 0.0095, 0.013]).limb('hips', [[0.016, y0, fz - 0.004], [-0.002, y0 - 0.04, fz - 0.01], [-0.006, y0 - 0.08, fz - 0.014]], [0.009, 0.009, 0.012]);
  }
  if (wear === 'sack') return shorts();
  if (!f.legless) { const trousers = clay.layer({ color: '#5a4740', top: '#6f5950', grain: 'leather', blend: 0.05, inside: (q, y) => Math.max(y - waist, cuffed - y) })
    .blob('hips', [0, hips, 0], [0.158 * t, 0.12, 0.146 * t]).limb(['hips', 'legR', 'legR', 'shinR'], [[lx * 0.72, hips, 0], [lx, L * 0.86, 0], [lx + 0.012, L * 0.52 + 0.03, -0.033], [lx + 0.012, L * 0.3, -0.01]], [0.096, 0.103, 0.088, 0.085].map((v) => v * l1), { mirror: true });
  if (short) trousers.limb('shinR', loop((a) => [x - 0.002 + Math.sin(a) * 0.087 * l1, cuffed + 0.012, -0.026 - Math.cos(a) * 0.087 * l1], 14), 0.016, { per: 1, mirror: true, blend: 0.012, color: '#8a6a48' }); }
  if (f.feet === 'boot') {
    const top = L * 0.43 + 0.03;
    clay.layer({ color: '#56382a', top: '#7a5236', grain: 'leather', blend: 0.035, edge: 0.01, inside: (q, y) => 0.014 - y }).limb(['shinR', 'shinR', 'footR'], [[x - 0.002, top, -0.016], [x - 0.002, L * 0.25 + 0.02, 0.006], [x, 0.09, 0.022]], [0.077 * k, 0.07 * k, 0.058 * k], { mirror: true }).limb('footR', [[x, 0.064, 0.036], [x + 0.004, 0.068, -0.05], [x + 0.01, 0.05, -0.145]], [0.056 * k, 0.062 * k, 0.056 * k], { mirror: true })
      .limb('shinR', [[x - 0.002, top + 0.008, -0.016], [x - 0.002, top - 0.04, -0.014]], [0.088 * k, 0.092 * k], { mirror: true, color: '#94694a', blend: 0.008 })
      .limb('shinR', loop((a) => [x + Math.sin(a) * 0.066 * k, 0.118 + Math.cos(a) * 0.012, 0.012 - Math.cos(a) * 0.07 * k], 14), 0.013, { per: 1, mirror: true, blend: 0.006, color: '#3a2519' });
    clay.layer({ color: '#2e1e17', grain: 'leather', blend: 0.03, edge: 0.008, inside: (q, y) => Math.max(y - 0.026, -y) }).limb('footR', [[x, 0.02, 0.05], [x + 0.004, 0.02, -0.05], [x + 0.01, 0.02, -0.148]], [0.062 * k, 0.058 * k, 0.066 * k], { mirror: true });
  }

  /** Fur, or what is left of it, laid over the shoulders. */
  const mantle = (color, top, spots = 0, over = 0) => {
    const fur = clay.layer({ color, top, grain: 'hair', blend: 0.014, paint: spots ? (q, n, c) => ink(c, smooth(0.7, 0.76, noise(q.x * 26 + 50, q.y * 20, q.z * 26 + 50)) * spots) : null }), rand = (i) => noise(i * 3.7 + 9, 4.4, 7.1);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 17; i++) { const a = ((i + ring * 0.5) / 17) * Math.PI * 2 + 0.2, side = Math.abs(Math.sin(a)), off = over * smooth(0.5, -0.3, Math.cos(a)), r0 = [mix(0.085 * tt, sw * 0.86, side * 0.55 + ring * 0.2) + off * 0.4, 0.085 * tt + ring * 0.016 + off], r1 = [mix(0.12 * tt, sw * 1.1, side * 0.75 + ring * 0.16) + off * 0.4, 0.125 * tt + 0.02 + ring * 0.012 + off], fall = 0.07 + rand(i + ring * 31) * 0.035, y = sh + 0.064 - ring * 0.022 + off * 0.5;
      fur.limb('chest', [[Math.sin(a) * r0[0], y, 0.012 - Math.cos(a) * r0[1]], [Math.sin(a) * mix(r0[0], r1[0], 0.6), y - fall * 0.3, 0.012 - Math.cos(a) * mix(r0[1], r1[1], 0.7)], [Math.sin(a) * r1[0], y - fall, 0.012 - Math.cos(a) * r1[1]]], [0.03, 0.03, 0.005], { per: 2 }); }
  };
  if (wear === 'tunic' || wear === 'plate') {
    const sleeve = along(S, E, 0.74, 0), u = [E[0] - S[0], E[1] - S[1]], n = Math.hypot(...u), past = (q, y) => ((Math.abs(q) - sleeve[0]) * u[0] + (y - sleeve[1]) * u[1]) / n;
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(bare(q, y, z, 0.07), waist - 0.04 - y, Math.abs(q) > S[0] ? past(q, y) : -1) }).over(skin, 0.02 + puff, bareOf(skin, true)).limb('armR', [along(S, E, 0.3, 0.012), along(S, E, 0.8, 0.028)], [0.066 * a1 + 0.012, 0.074 * a1 + 0.016], { mirror: true });
    cuffAt(trim(), S, [E[0], E[1], 0.04], 0.72, 0.073 * a1 + 0.016, 0.011, { bone: 'armR' });
    collar({ grain: 'linen', color: '#e6dac0' }, 0.022, 0.034, 0.26, 0.012, 0.014);
    skirt([[waist, 0.158 * t + 0.01, 0.147 * t + 0.01], [hips - 0.04, 0.2 * t + 0.012, 0.19 * t + 0.012], [L * 0.62, 0.238 * t + 0.015, 0.228 * t + 0.02]], { folds: 8, deep: 0.03, hem: (a) => 0.008 * Math.cos(a * 2) });
    bracer(); belted(hips + 0.05, 0.166 * t + 0.02);
  } else if (wear === 'vest') {
    const open = (y) => 0.05 + (sh - y) * 0.1, over = 0.024;
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(bare(q, y, z), waist - 0.05 - y, y - sh - (Math.hypot(q, z) > throat + 0.022 ? 0.045 + 0.07 * tt : 0.066), z < 0 ? open(y) - Math.abs(q) : -1) }).over(skin, over + puff, bareOf(skin, false));
    const on = (s) => Array.from({ length: 9 }, (_, i) => { const y = mix(sh + 0.03, waist - 0.02, i / 8); return Clay.onto(skin, [s * (open(y) + 0.006), y, -0.6], [0, 0, 1], over + 0.002); });
    for (const s of [1, -1]) { const q = on(s); trim().limb((_, y) => (y > hips + deep * 0.4 ? [['chest', 1]] : [['hips', 1]]), q, q.map(() => 0.0115), { per: 2 }); for (const i of [2, 4, 6]) trim({ blend: 0.004 }).blob('chest', [q[i][0] + s * 0.03, q[i][1], q[i][2] - 0.002], [0.013, 0.013, 0.011]); }
    collar({}, 0.024, 0.02, 0.62, 0.002);
    skirt([[waist - 0.02, 0.16 * t + 0.01, 0.149 * t + 0.01], [hips - 0.03, 0.2 * t + 0.01, 0.19 * t + 0.01], [L * 0.7, 0.226 * t + 0.012, 0.218 * t + 0.015]], { folds: 8, deep: 0.022, gap: (y) => 0.5 + (hips - y) * 0.6, hem: (a) => 0.02 * smooth(1.4, 0.5, Math.abs(a)) });
    bracer(); belted(hips + 0.05, 0.166 * t + 0.02);
  } else if (wear === 'robe' || wear === 'royal') {
    const cuff = along(E, W, 0.76, 0), u = [W[0] - E[0], W[1] - E[1]], n = Math.hypot(...u), past = (q, y) => ((Math.abs(q) - cuff[0]) * u[0] + (y - cuff[1]) * u[1]) / n;
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(bare(q, y, z), waist - 0.04 - y, Math.abs(q) > E[0] ? past(q, y) : -1) }).over(skin, 0.02 + puff, bareOf(skin, true))
      .limb('foreR', [along(E, W, 0.05, 0.034), along(E, W, 0.5, 0.024), along(E, W, 0.86, 0.012)], [0.062 * a1, 0.074 * a1 + 0.004, 0.092 * a1 + 0.006], { mirror: true });
    cuffAt(trim(), [E[0], E[1], 0.036], [W[0], W[1], 0.006], 0.75, 0.087 * a1 + 0.006, 0.0125);
    skirt([[waist, 0.157 * t + 0.01, 0.146 * t + 0.01], [hips - 0.05, 0.196 * t + 0.01, 0.188 * t + 0.01], [L * 0.24 + 0.02, 0.262 * t + 0.02, 0.262 * t + 0.03]], { folds: 10, deep: 0.036, gap: (y) => 0.1 + (hips + 0.06 - y) * 0.7, border: 0.021 });
    skirt([[waist, 0.145 * t + 0.004, 0.134 * t + 0.004], [hips - 0.05, 0.176 * t, 0.168 * t], [L * 0.34 + 0.02, 0.222 * t, 0.222 * t + 0.008]], { folds: 10, deep: 0.03, border: 0 }); clay.layers.at(-1).grain = 'linen'; clay.layers.at(-1).shapes.forEach((s) => s.low.set('#dccfb2'));
    collar({ blend: 0.03 }, 0.023, 0.02);
    const front = [0, 0.33, 0.66, 1].map((i) => Clay.onto(skin, [0, mix(sh + 0.01, hips + 0.08, i), -0.6], [0, 0, 1], 0.022)); trim().limb((_, y) => (y > hips + deep * 0.4 ? [['chest', 1]] : [['hips', 1]]), front, front.map(() => 0.012), { per: 3 });
    belted(hips + 0.05, 0.166 * t + 0.02, wear === 'royal' ? '#8a5a1c' : '#6a4a2c'); if (wear === 'royal') mantle('#e2dccf', '#fffaf0', 0.9, 0.036);
  } else if (wear === 'coat') {
    // A long coat for the road, open in front over a linen shirt
    const open = (y) => 0.036 + (sh - y) * 0.06, cuff = along(E, W, 0.84, 0), u = [W[0] - E[0], W[1] - E[1]], n = Math.hypot(...u), past = (q, y) => ((Math.abs(q) - cuff[0]) * u[0] + (y - cuff[1]) * u[1]) / n;
    clay.layer({ color: '#d8caa8', top: '#eee4ca', grain: 'linen', blend: 0.05, inside: (q, y, z) => Math.max(bare(q, y, z, 0.03), waist - 0.05 - y) }).over(skin, 0.013 + puff, bareOf(skin, false));
    clay.layer({ color: cloth, grain: 'cloth', blend: 0.05, inside: (q, y, z) => Math.max(bare(q, y, z), waist - 0.05 - y, Math.abs(q) > E[0] ? past(q, y) : -1, z < 0 && y < sh + 0.1 ? open(y) - Math.abs(q) : -1) }).over(skin, 0.028 + puff, bareOf(skin, true))
      .limb('foreR', [along(E, W, 0.02, 0.034), along(E, W, 0.5, 0.024), along(E, W, 0.9, 0.01)], [0.06 * a1, 0.06 * a1 + 0.006, 0.062 * a1 + 0.008], { mirror: true });
    for (const q of [0.6, 0.82]) cuffAt(clay.layer({ color: '#6b4329', top: '#94694a', grain: 'leather', blend: 0.01, cell: 0.0125 }), [E[0], E[1], 0.036], [W[0], W[1], 0.006], q, 0.06 * a1 + 0.01, 0.013);
    collar({ blend: 0.03 }, 0.034, 0.012, 0.5, 0.008, 0.02);
    skirt([[waist, 0.164 * t + 0.014, 0.153 * t + 0.014], [hips - 0.05, 0.2 * t + 0.014, 0.19 * t + 0.014], [L * 0.28 + 0.02, 0.262 * t + 0.02, 0.256 * t + 0.03]], { folds: 8, deep: 0.03, gap: (y) => 0.2 + (hips + 0.06 - y) * 0.55, border: 0.016 });
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = mix(sh - 0.02, hips + 0.13, i / 3); trim({ blend: 0.004 }).blob(y > hips + deep * 0.4 ? 'chest' : 'hips', Clay.onto(skin, [s * (open(y) + 0.026), y, -0.6], [0, 0, 1], 0.029), [0.0125, 0.0125, 0.009]); }
    belted(hips + 0.05, 0.166 * t + 0.026, '#3a2519');
  } else {
    // A kilt under a broad belt, fur over the shoulders, and a strap across the chest (see the kits)
    skirt([[waist - 0.01, 0.16 * t + 0.01, 0.149 * t + 0.01], [hips - 0.04, 0.205 * t + 0.012, 0.195 * t + 0.012], [L * 0.54, 0.244 * t + 0.018, 0.238 * t + 0.02]], { folds: 10, deep: 0.032, hem: (a) => 0.03 * Math.abs(Math.sin(a * 2.5)), edge: { grain: 'leather', color: '#8a6238', top: '#a87c4c' } });
    belted(hips + 0.05, 0.167 * t + 0.02, '#4a2d1d'); bracer('#5a3a26');
    if (furry) { const l = collar({ blend: 0.02 }, 0.036, 0.075, 0, -0.012, 0.03); for (const [q, d] of [[0.03, 0.2], [0.075, 0.15]]) l.limb('chest', [[q * 0.6, sh - 0.035, -0.15 * tt - 0.012], [q, sh - 0.1, -0.165 * tt - 0.01], [q * 1.3, sh - d, -0.16 * tt - 0.014]], [0.026, 0.03, 0.02], { flat: 0.55, blend: 0.01 }); } else {
      mantle('#8f7558', '#c4ab86');
    }
  }
}

/** What is buckled and hung over them: { chest, hips, arm }, each a kit. */
export function trappings(wear, skin, { S, hips, sh, sw, t, a1, dz = 0, puff = 0, front: bulk = 0.158 * t + 0.054 + puff }) {
  const chest = new Kit(), hipKit = new Kit(), arm = new Kit(), waist = hips + 0.05, wide = 0.167 * t + 0.012;
  if (wear === 'sack' || !wear) return { chest, hips: hipKit, arm: null };
  const front = dz - (0.166 * t + 0.02) * 0.93 - 0.018;
  for (const [w, q] of [[0.036, 0.0085], [0.017, 0.004]]) hipKit.add(new THREE.TorusGeometry(w * 1.2, q, 8, 4), q > 0.005 ? BRASS : '#f0d48a', { at: [0, waist, front - 0.004], rot: [0, 0, Math.PI / 4], scale: [1.1, 1.1, 1], finish: 'metal' });
  hipKit.add(rod(0.005, 0.005, 0.05, 8), BRASS, { at: [0.012, waist, front - 0.01], rot: [0, 0, Math.PI / 2], finish: 'metal' });
  pouch(hipKit, [wide + 0.02, waist - 0.058, -0.075], 0.042, -1.1); pouch(hipKit, [-wide * 0.86, waist - 0.05, -wide * 0.62], 0.032, 0.95);
  if (wear === 'straps' || wear === 'vest') {
    const across = (s) => { const q = (x, y, z) => Clay.onto(skin, [x, y, z], [0, 0, z < 0 ? 1 : -1], 0.018); return limb([[-s * sw * 0.82, sh + 0.055, -0.02], q(-s * sw * 0.45, sh - 0.03, -0.7), q(0, mix(waist, sh, 0.5), -0.7), q(s * wide * 0.55, waist + 0.06, -0.7), [s * (wide - 0.01), waist + 0.01, -0.03]], [0.02, 0.022, 0.022, 0.022, 0.02], 8); };
    chest.add(across(1), DARK, { finish: 'leather' });
    const [bx, by, bz] = Clay.onto(skin, [0, mix(waist, sh, 0.5), -0.7], [0, 0, 1], 0.036);
    chest.add(ring(0.03, 0.009), BRASS, { at: [bx, by, bz], rot: [0, 0, 0.6], scale: [1.2, 0.95, 1], finish: 'metal' });
  }
  if (wear === 'tunic') for (let i = 0; i < 3; i++) for (const m of [1, -1]) { const q = (x, y) => Clay.onto(skin, [x, y, -0.7], [0, 0, 1], 0.027); chest.add(limb([q(-0.024 * m, sh - 0.022 - i * 0.03), q(0, sh - 0.036 - i * 0.03), q(0.024 * m, sh - 0.05 - i * 0.03)], [0.0045, 0.005, 0.0045], 6), '#efe2c4', { finish: 'leather' }); }
  if (wear === 'plate') {
    for (let i = 0; i < 3; i++) arm.add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), i % 2 ? '#8792a3' : IRON, { at: [S[0] + 0.02 + i * 0.032, sh + 0.012 - i * 0.034, 0], rot: [0, 0, -0.6 - i * 0.1], scale: [(0.112 - i * 0.006) * mix(1, a1, 0.66), 0.076, (0.12 - i * 0.005) * mix(1, a1, 0.66)], finish: 'metal' });
    arm.add(ball(12, 8), BRASS, { at: [S[0] + 0.055, sh + 0.085, 0], scale: 0.018, finish: 'metal' });
    chest.add(new THREE.SphereGeometry(1, 26, 14, 0, Math.PI, 0.25, Math.PI * 0.72), IRON, { at: [0, mix(waist, sh, 0.56), dz], rot: [0, Math.PI, 0], scale: [Math.max(0.176 * t + 0.012, sw * 0.8) + puff, (sh - waist) * 0.68, bulk], finish: 'metal' });
    chest.add(new THREE.OctahedronGeometry(1), BRASS, { at: [0, mix(waist, sh, 0.62), dz - bulk - 0.001], scale: [0.03, 0.044, 0.014], finish: 'metal' });
  }
  return { chest, hips: hipKit, arm: wear === 'plate' ? arm : null };
}
