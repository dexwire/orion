// What things are made of: small pictures of steel, leather, cloth, bark, stone and so on, laid over everything that is drawn.
// They come from the Dungeon game (src/finish.js there), with more kinds for the open country. Each picture holds the lie of a surface
// (its relief), how bright it is, and how much it shines. They are drawn once when the game starts, sit together in one texture,
// and are laid on from three sides, so that no model needs to be unwrapped. The colour still comes from the model.
import * as THREE from 'three';
import { DETAILED } from './look.js';

const N = 256, { clamp, lerp } = THREE.MathUtils;
const smoothstep = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

// ---------------------------------------------------------------- the pictures

const noises = new Map();
const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise that repeats at the edges, fx by fy lumps across. */
function noise(fx, fy = fx, seed = 0) {
  const key = `${fx} ${fy} ${seed}`;
  if (noises.has(key)) return noises.get(key);
  const out = new Float32Array(N * N), g = new Float32Array(fx * fy);
  for (let j = 0; j < fy; j++) for (let i = 0; i < fx; i++) g[j * fx + i] = hash(i, j, seed);
  const X = Array.from({ length: N }, (_, x) => { const a = (x / N) * fx, i = Math.floor(a), f = a - i; return [i, (i + 1) % fx, f * f * (3 - 2 * f)]; });
  for (let y = 0; y < N; y++) {
    const b = (y / N) * fy, j = Math.floor(b), q = b - j, v = q * q * (3 - 2 * q), r0 = j * fx, r1 = ((j + 1) % fy) * fx;
    for (let x = 0; x < N; x++) { const [i, k, u] = X[x], a = g[r0 + i] + (g[r0 + k] - g[r0 + i]) * u, c = g[r1 + i] + (g[r1 + k] - g[r1 + i]) * u; out[y * N + x] = a + (c - a) * v; }
  }
  noises.set(key, out);
  return out;
}
/** Distance to the nearest of n x n scattered points and to the edge between two of them, both repeating. */
function cells(n, seed, squash = 1) {
  const near = new Float32Array(N * N), edge = new Float32Array(N * N), id = new Float32Array(N * N), m = Math.round(n * squash);
  const px = new Float32Array(n * m), py = new Float32Array(n * m), pw = new Float32Array(n * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i; px[k] = 0.15 + 0.7 * hash(i, j, seed); py[k] = 0.15 + 0.7 * hash(i, j, seed + 1); pw[k] = hash(i, j, seed + 2); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * n, v = (y / N) * m, i = Math.floor(u), j = Math.floor(v);
    let a = 9, b = 9, w = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) {
      const o = ((j + q + m) % m) * n + ((i + p + n) % n), dx = i + p + px[o] - u, dy = j + q + py[o] - v, d = Math.sqrt(dx * dx + dy * dy);
      if (d < a) { b = a; a = d; w = pw[o]; } else if (d < b) b = d;
    }
    const k = y * N + x;
    near[k] = a; edge[k] = b - a; id[k] = w;
  }
  return { near, edge, id };
}
/** Lines drawn with a pen, as a height from 0 to 1. Drawn nine times over, so that what leaves on one side comes in on the other. */
function pen(fn, blur = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N);
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  for (const x of [-N, 0, N]) for (const y of [-N, 0, N]) { g.save(); g.translate(x, y); fn(g); g.restore(); }
  const d = g.getImageData(0, 0, N, N).data;
  let out = Float32Array.from({ length: N * N }, (_, i) => d[i * 4] / 255);
  // Softened by hand, because not every browser can blur a canvas
  for (let pass = 0; pass < blur; pass++) {
    const next = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const l = (x + N - 1) % N, r = (x + 1) % N, u = ((y + N - 1) % N) * N, b = ((y + 1) % N) * N, m = y * N;
      next[m + x] = out[m + x] * 0.25 + (out[m + l] + out[m + r] + out[u + x] + out[b + x]) * 0.125 + (out[u + l] + out[u + r] + out[b + l] + out[b + r]) * 0.0625;
    }
    out = next;
  }
  return out;
}
const curl = (g, x, y, r, a, s, w) => {
  g.lineWidth = w; g.beginPath();
  for (let k = 0; k <= 26; k++) { const b = a + s * k * 0.36, q = r * (1 - k / 29); g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); }
  g.stroke();
  for (let k = 2; k < 20; k += 4) { const b = a + s * k * 0.36, q = r * (1 - k / 29), X = x + Math.cos(b) * q, Y = y + Math.sin(b) * q; g.beginPath(); g.ellipse(X + Math.cos(b) * w * 2.2, Y + Math.sin(b) * w * 2.2, w * 2.3, w * 1.1, b + s * 0.7, 0, 7); g.fill(); }
  g.beginPath(); g.arc(x, y, w * 1.4, 0, 7); g.fill();
};
const scroll = (w) => (g) => { for (const [x, y, r, a, s] of [[64, 64, 50, 0.6, 1], [192, 70, 46, 2.6, -1], [70, 194, 46, -0.6, -1], [190, 190, 52, 3.6, 1], [128, 128, 24, 0, 1], [2, 128, 24, 2, -1], [128, 4, 22, 1, -1]]) curl(g, x, y, r, a, s, w); };
const X = (k) => (k % N) / N, Y = (k) => ((k / N) | 0) / N, TAU = Math.PI * 2;
const near = (v, at, wide) => Math.exp(-(((v - at) / wide) ** 2));

/** Rows of tiles that overlap downwards: scales, shingles, feathers. shape(u, v): how far inside its outline a point of one tile is. */
function overlap(columns, rows, shape, detail) {
  return (k) => {
    const x = X(k), y = Y(k);
    let best = -9, bright = 0.3;
    for (let r = 0; r < 3; r++) {
      const V = y * rows - r * 0.55, row = Math.floor(V), v = V - row, wrapped = ((row % rows) + rows) % rows, U = x * columns + (wrapped % 2) * 0.5, u = U - Math.floor(U) - 0.5;
      const inside = shape(u, v);
      if (inside <= 0) continue;
      const id = hash(((Math.floor(U) % columns) + columns) % columns, wrapped, 5), [more, light] = detail(u, v, id, inside), h = 1.2 - r * 0.9 + v * 0.75 + more;
      if (h > best) { best = h; bright = light; }
    }
    return [best * 2.2, bright, 0.5];
  };
}

/** Each gives [height, brightness, roughness round 0.5] for a point. tiles: how many fit into a metre, metal and rough: null leaves what the material says. dirt: [r, g, b, how much] gathers in the hollows. */
const KINDS = {
  plain: { tiles: 1.5, bump: 0.35, dirt: [0.3, 0.27, 0.22, 0.2], make: () => { const a = noise(32), b = noise(96), c = noise(5, 5, 7); return (k) => [a[k] * 0.5 + b[k] * 0.3, 0.44 + 0.07 * a[k] + 0.06 * c[k], 0.5]; } },
  steel: { tiles: 2, metal: 0.9, rough: 0.32, bump: 0.5, dirt: [0.10, 0.09, 0.08, 0.5], make: () => { const a = noise(9), b = noise(128, 6, 1), c = noise(200, 10, 2), d = cells(7, 3), s = pen((g) => { for (let i = 0; i < 34; i++) { const x = hash(i, 1, 0) * N, y = hash(i, 2, 0) * N, t = hash(i, 3, 0) * 6.3, l = 14 + 50 * hash(i, 4, 0); g.globalAlpha = 0.3 + 0.7 * hash(i, 5, 0); g.lineWidth = 0.8 + hash(i, 6, 0); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } }, 0); return (k) => { const dent = smoothstep(d.near[k], 0.05, 0.42); return [a[k] * 1.4 + dent * 0.8 + b[k] * 0.12 - s[k] * 0.5, 0.40 + 0.10 * b[k] + 0.08 * a[k] - 0.10 * s[k] + 0.04 * dent, 0.34 + 0.18 * c[k] + 0.18 * a[k] - 0.1 * s[k]]; }; } },
  engraved: { tiles: 3, metal: 0.92, rough: 0.3, bump: 0.95, dirt: [0.10, 0.05, 0.02, 0.75], make: () => { const s = pen(scroll(5), 1), a = noise(12), b = noise(110, 110, 3); return (k) => [s[k] * 2.6 + b[k] * 0.22, 0.30 + 0.24 * s[k] + 0.08 * a[k], 0.72 - 0.34 * s[k] + 0.1 * a[k]]; } },
  iron: { tiles: 2.4, metal: 0.8, rough: 0.5, bump: 0.8, dirt: [0.16, 0.08, 0.04, 0.5], make: () => { const a = noise(10, 10, 1), b = noise(40, 40, 2), c = noise(120, 120, 3), p = cells(26, 9); return (k) => { const pit = 1 - smoothstep(p.near[k], 0.04, 0.05 + 0.34 * p.id[k] ** 3); return [a[k] * 1.6 + b[k] * 0.9 + c[k] * 0.35 - pit * 1.6, 0.34 + 0.22 * a[k] + 0.10 * b[k] - 0.18 * pit, 0.30 + 0.34 * a[k] + 0.12 * b[k]]; }; } },
  cloth: { tiles: 1.7, bump: 0.75, dirt: [0.15, 0.12, 0.10, 0.3], make: () => { const a = noise(6, 6, 1), b = noise(64, 64, 2); return (k) => { const x = k % N, y = (k / N) | 0, u = Math.sin((x / N) * 201.06), v = Math.sin((y / N) * 201.06), over = ((x >> 3) + (y >> 3)) % 2 ? Math.abs(u) : Math.abs(v); return [over * 0.9 + a[k] * 1.6 + b[k] * 0.3, 0.38 + 0.14 * over + 0.12 * a[k], 0.55]; }; } },
  leather: { tiles: 1.8, rough: 0.6, bump: 0.95, dirt: [0.10, 0.06, 0.04, 0.5], make: () => { const c = cells(22, 5), a = noise(8, 8, 3), b = noise(80, 80, 4); return (k) => { const e = smoothstep(c.edge[k], 0, 0.22); return [e * 1.4 + a[k] * 1.2 + b[k] * 0.2, 0.34 + 0.16 * e + 0.12 * a[k], 0.68 - 0.22 * e]; }; } },
  skin: { tiles: 2.2, rough: 0.55, bump: 0.45, dirt: [0.22, 0.10, 0.06, 0.25], make: () => { const c = cells(30, 5), a = noise(9, 9, 3), b = noise(90, 90, 4), d = noise(20, 20, 6); return (k) => { const e = smoothstep(c.edge[k], 0, 0.3); return [e * 0.8 + a[k] * 0.9 + b[k] * 0.3, 0.42 + 0.06 * e + 0.12 * (a[k] - 0.5) + 0.08 * (d[k] - 0.5), 0.6 - 0.15 * e]; }; } },
  scales: { tiles: 1.6, rough: 0.42, bump: 0.95, dirt: [0.14, 0.03, 0.02, 0.6], make: () => { const a = noise(60, 60, 2); return ((f) => (k) => { const o = f(k); return [o[0], o[1] + 0.05 * (a[k] - 0.5), 0.45]; })(overlap(14, 18, (u, v) => 0.48 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.45) / 0.55) ** 2)) - Math.abs(u), (u, v, id, e) => [smoothstep(e, 0, 0.16) * 0.5 - Math.abs(u) * 0.3, 0.26 + 0.18 * smoothstep(e, 0, 0.12) + 0.08 * id + 0.07 * v])); } },
  fur: { tiles: 1.3, rough: 0.85, bump: 0.9, dirt: [0.1, 0.07, 0.05, 0.35], make: () => { const a = noise(84, 10, 1), b = noise(128, 18, 2), c = noise(12, 9, 3); return (k) => { const h = a[k] * 0.45 + b[k] * 0.35 + c[k] * 0.4; return [h * 2.8, 0.3 + 0.32 * h, 0.5]; }; } },
  feather: { tiles: 1.6, rough: 0.72, bump: 0.8, dirt: [0.12, 0.08, 0.06, 0.4], make: () => overlap(6, 8, (u, v) => 0.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.3) / 0.7) ** 2)) - Math.abs(u), (u, v, id, e) => { const barb = 0.5 + 0.5 * Math.sin(v * 34 + Math.abs(u) * 40), shaft = near(u, 0, 0.035); return [barb * 0.1 + shaft * 0.25 - Math.abs(u) * 0.9, 0.26 + 0.18 * smoothstep(e, 0, 0.12) + 0.07 * barb + 0.10 * shaft + 0.08 * id]; }) },
  // One feather: its shaft down the middle, barbs that slant away from it, and here and there a split
  vane: { tiles: 1, rough: 0.55, bump: 0.85, dirt: [0.10, 0.08, 0.08, 0.45], make: () => { const a = noise(5, 9, 1), b = noise(24, 60, 2); return (k) => { const x = X(k), y = Y(k), u = Math.abs(x - 0.5) * 2, shaft = near(u, 0, 0.05), t = (y + u * 0.30) % 1, barb = 0.5 + 0.5 * Math.sin(t * TAU * 22), split = near((t * 3) % 1, 0.5, 0.05) * smoothstep(u, 0.35, 0.8) * smoothstep(a[k], 0.45, 0.65); return [barb * 0.55 * (1 - shaft) + shaft * 2.6 - split * 2 + (1 - u) * 1.2 + b[k] * 0.3, 0.36 + 0.10 * barb + 0.12 * shaft - 0.24 * split - 0.10 * smoothstep(u, 0.75, 1) + 0.10 * a[k], 0.5]; }; } },
  bone: { tiles: 2.4, rough: 0.42, bump: 0.7, dirt: [0.28, 0.17, 0.08, 0.6], make: () => { const a = noise(46, 4, 1), b = noise(7, 7, 2), p = cells(20, 7, 0.4), d = noise(100, 100, 3); return (k) => { const pore = 1 - smoothstep(p.near[k], 0.03, 0.03 + 0.18 * p.id[k] ** 2), cr = near(a[k], 0.5, 0.05) * smoothstep(b[k], 0.4, 0.7); return [b[k] * 1.3 + d[k] * 0.2 - pore * 1.2 - cr * 0.9, 0.50 + 0.08 * (b[k] - 0.5) - 0.2 * pore - 0.16 * cr, 0.5 + 0.2 * b[k]]; }; } },
  jelly: { tiles: 1.4, rough: 0.08, bump: 0.25, dirt: [0.1, 0.2, 0.15, 0.05], make: () => { const a = noise(6, 6, 1), c = cells(9, 6, 0.5); return (k) => { const b = 1 - smoothstep(c.near[k], 0.1, 0.22); return [a[k] * 1.5, 0.44 + 0.1 * a[k] + 0.07 * b, 0.4]; }; } },
  bark: { tiles: 0.5, rough: 0.92, bump: 1.25, dirt: [0.05, 0.07, 0.03, 0.55], make: () => { const a = noise(26, 3, 1), b = noise(60, 7, 2), c = noise(9, 5, 3), d = noise(90, 90, 5); return (k) => { const h = Math.min(1, Math.abs(a[k] * 0.6 + b[k] * 0.25 + c[k] * 0.35 - 0.6) * 3.2); return [h * 3.0 + b[k] * 0.8 + d[k] * 0.3, 0.22 + 0.34 * h + 0.10 * c[k], 0.55 + 0.1 * d[k]]; }; } },
  // Sawn timber: grain along the piece, with a knot now and then
  wood: { tiles: 0.9, rough: 0.72, bump: 0.8, dirt: [0.07, 0.04, 0.02, 0.5], make: () => { const a = noise(44, 2, 1), b = noise(110, 5, 2), c = noise(6, 3, 3), d = noise(18, 2, 4); return (k) => { const x = X(k), y = Y(k); let knot = 0, bend = 0; for (const [q, w] of [[0.24, 0.3], [0.7, 0.78]]) { const r = Math.hypot((x - q) * 3.2, y - w); knot = Math.max(knot, near(r, 0, 0.075)); bend += near(r, 0, 0.2); } const line = 0.5 + 0.5 * Math.sin((x * 9 + c[k] * 1.3 + bend * 1.1) * TAU), crack = near(d[k], 0.5, 0.025) * smoothstep(c[k], 0.45, 0.7); return [line * 0.8 + a[k] * 1.3 + b[k] * 0.6 - crack * 2.6 - knot, 0.30 + 0.12 * line + 0.13 * a[k] + 0.05 * b[k] - 0.2 * crack - 0.18 * knot, 0.5 + 0.15 * a[k]]; }; } },
  rock: { tiles: 0.4, rough: 0.9, bump: 1.15, dirt: [0.08, 0.08, 0.07, 0.5], make: () => {
    // Weathered layers with pits, lumps and a few cracks that do not close up into tiles
    const c = cells(4, 2), a = noise(5, 9, 3), b = noise(13, 22, 4), d = noise(60, 70, 5), f = noise(3, 26, 6), e = noise(34, 34, 8), q = noise(7, 7, 9);
    return (k) => { const crack = (1 - smoothstep(c.edge[k], 0, 0.03 + 0.06 * b[k])) * smoothstep(q[k], 0.45, 0.75), layer = f[k] * 0.6 + b[k] * 0.4, pit = smoothstep(e[k], 0.62, 0.8); return [a[k] * 2.6 + layer * 3.2 + d[k] * 0.7 + e[k] * 0.9 - crack * 2.4 - pit * 0.8, 0.34 + 0.13 * a[k] + 0.16 * layer + 0.07 * d[k] - 0.16 * crack - 0.05 * pit, 0.55 + 0.1 * d[k]]; };
  } },
  // Courses of dressed stone, 2 metres by 2 for one picture
  ashlar: { tiles: 0.5, rough: 0.88, bump: 1.15, dirt: [0.11, 0.12, 0.08, 0.6], make: () => { const a = noise(9, 9, 3), b = noise(34, 34, 4), d = noise(90, 90, 5), f = noise(5, 5, 6); return (k) => { const x = X(k), y = Y(k) * 5, row = Math.floor(y), count = 3, off = hash(row, 3, 2); let u = x * count + off, i = Math.floor(u); u -= i; const cut = 0.5 + (hash(((i % count) + count) % count, row, 1) - 0.5) * 0.5, right = u > cut, w = right ? 1 - cut : cut, uu = right ? (u - cut) / w : u / w, id = hash((((i % count) + count) % count) * 2 + (right ? 1 : 0), row, 9), v = y - row, e = Math.min(Math.min(uu, 1 - uu) * w * (N / count), Math.min(v, 1 - v) * (N / 5)) + (b[k] - 0.5) * 3.4, inside = smoothstep(e, 0.8, 4.2); return [inside * 3.4 + a[k] * 1.4 * inside + b[k] * 1.1 + d[k] * 0.4 + id * 0.8, (0.33 + 0.13 * id + 0.09 * a[k] + 0.08 * b[k] + 0.04 * d[k] + 0.05 * (f[k] - 0.5)) * lerp(0.5, 1, inside), 0.55]; }; } },
  shingle: { tiles: 0.55, rough: 0.8, bump: 1.1, dirt: [0.05, 0.05, 0.04, 0.55], make: () => { const a = noise(50, 6, 1), b = noise(70, 70, 2); const f = overlap(8, 8, (u, v) => 0.485 - 0.16 * smoothstep(v, 0.72, 1) - Math.abs(u), (u, v, id, e) => [smoothstep(e, 0, 0.05) * 0.4, (0.27 + 0.2 * id) * (0.65 + 0.35 * smoothstep(e, 0, 0.06)) + 0.08 * v]); return (k) => { const o = f(k); return [o[0] + a[k] * 0.8 + b[k] * 0.4, o[1] + 0.10 * (a[k] - 0.5) + 0.06 * (b[k] - 0.5), 0.5]; }; } },
  thatch: { tiles: 0.7, rough: 0.95, bump: 1.1, dirt: [0.12, 0.08, 0.03, 0.55], make: () => { const a = noise(90, 5, 1), b = noise(130, 9, 2), c = noise(12, 6, 3); return (k) => { const row = (Y(k) * 4 + a[k] * 0.12) % 1, h = a[k] * 0.55 + b[k] * 0.45; return [h * 2.6 + row * 1.8 + c[k], 0.16 + 0.42 * h + 0.12 * row, 0.5]; }; } },
  marble: { tiles: 0.8, rough: 0.45, bump: 0.5, dirt: [0.20, 0.20, 0.17, 0.35], make: () => { const a = noise(5, 5, 1), b = noise(11, 11, 2), c = noise(27, 27, 3), d = noise(90, 90, 4), p = cells(5, 4); return (k) => { const w = a[k] * 0.55 + b[k] * 0.30 + c[k] * 0.15, vein = near(w, 0.5, 0.02), v2 = near(b[k] * 0.6 + c[k] * 0.4, 0.46, 0.022), chip = 1 - smoothstep(p.edge[k], 0, 0.018 + 0.03 * c[k]), crack = chip * smoothstep(a[k] * 0.7 + c[k] * 0.3, 0.56, 0.72); return [b[k] * 0.8 + d[k] * 0.22 - crack * 2.2 - vein * 0.25, 0.54 - 0.15 * vein - 0.07 * v2 - 0.24 * crack + 0.10 * (c[k] - 0.5), 0.40 + 0.25 * b[k] + 0.4 * crack]; }; } },
  // Slag with red cracks: the hollows of this one glow, see below
  crust: { tiles: 0.75, rough: 0.8, bump: 1.25, dirt: [0.03, 0.02, 0.02, 0.6], make: () => { const c = cells(7, 2), e = cells(19, 8), a = noise(14, 14, 3), b = noise(70, 70, 4); return (k) => { const h = smoothstep(c.edge[k], 0, 0.13), q = smoothstep(e.edge[k], 0, 0.16); return [h * 2.4 + q * 0.6 + a[k] + b[k] * 0.4, 0.14 + 0.26 * h + 0.06 * q + 0.10 * a[k], 0.5 + 0.2 * b[k]]; }; } },
  frost: { tiles: 0.9, rough: 0.2, bump: 0.75, dirt: [0.08, 0.20, 0.36, 0.35], make: () => { const c = cells(6, 3), d = cells(15, 6), a = noise(30, 30, 2); return (k) => { const e = 1 - smoothstep(c.edge[k], 0, 0.06), f = 1 - smoothstep(d.edge[k], 0, 0.07); return [c.id[k] * 0.35 + d.id[k] * 0.12 - e * 0.1 - f * 0.05 + a[k] * 0.35, 0.44 + 0.16 * e + 0.05 * f + 0.05 * c.id[k], 0.35 + 0.3 * f + 0.2 * a[k]]; }; } },
  petal: { tiles: 1.2, rough: 0.55, bump: 0.6, dirt: [0.14, 0.03, 0.08, 0.35], make: () => { const a = noise(44, 3, 1), b = noise(90, 5, 2), c = noise(7, 5, 3); return (k) => [a[k] * 1.2 + b[k] * 0.6 + c[k] * 1.6, 0.36 + 0.14 * a[k] + 0.12 * c[k], 0.45 + 0.2 * c[k]]; } },
  leaf: { tiles: 1.6, rough: 0.6, bump: 0.7, dirt: [0.02, 0.06, 0.02, 0.45], make: () => { const a = noise(8, 8, 1), b = noise(60, 60, 2); return (k) => { const x = X(k), y = Y(k), u = Math.abs(((x * 2) % 1) - 0.5) * 2, vein = near(u, 0, 0.05), side = near(Math.sin((y * 6 + u * 0.7) * TAU), 0, 0.32) * (1 - u * 0.4); return [-vein * 1.4 - side * 0.7 + a[k] * 0.9 + b[k] * 0.2, 0.40 + 0.12 * vein + 0.08 * side + 0.12 * (a[k] - 0.5), 0.45 + 0.2 * a[k]]; }; } },
  // Twigs with leaves and with needles, on cards. The last value cuts them out.
  sprig: { tiles: 1, rough: 0.7, bump: 0.7, dirt: [0.03, 0.07, 0.02, 0.3], cut: true, make: () => twig((g, one) => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 14 + Math.sqrt(i / 46) * 86; one(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a + (hash(i, 1, 1) - 0.5) * 1.6, 17 + hash(i, 2, 1) * 9, 8 + hash(i, 3, 1) * 3.5, i); } }) },
  needles: { tiles: 1, rough: 0.75, bump: 0.6, dirt: [0.02, 0.05, 0.03, 0.3], cut: true, make: () => twig((g, one) => { let n = 0; for (let t = 0; t < 1; t += 0.034) for (const s of [-1, 1]) for (const w of [0.55, 1]) { const l = (1 - t * 0.72) * 66 * w; one(128 + s * l * 0.62, 6 + t * 228 + l * 0.34, s > 0 ? 0.62 : Math.PI - 0.62, l * 0.62, 3.6, n++); } for (let i = 0; i < 9; i++) one(128, 20 + i * 26, 1.57, 18, 4, n++); }) },
  grass: { tiles: 0.4, rough: 0.95, bump: 0.95, dirt: [0.06, 0.09, 0.02, 0.5], make: () => { const a = noise(5, 5, 8), h = pen((g) => { for (let i = 0; i < 2600; i++) { const x = hash(i, 1, 3) * N, y = hash(i, 2, 3) * N, t = -1.57 + (hash(i, 3, 3) - 0.5) * 2.2, l = 6 + hash(i, 4, 3) * 13, v = Math.floor(60 + (i / 2600) * 120 + hash(i, 5, 3) * 75); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.1 + hash(i, 6, 3) * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } }, 0); return (k) => [h[k] * 3.2 + a[k], 0.18 + 0.42 * h[k] + 0.10 * a[k], 0.5]; } },
  // Dead leaves and moss under the trees
  litter: { tiles: 0.35, rough: 0.95, bump: 1, dirt: [0.05, 0.04, 0.02, 0.55], make: () => { const a = noise(6, 6, 8), h = pen((g) => { for (let i = 0; i < 620; i++) { const x = hash(i, 1, 4) * N, y = hash(i, 2, 4) * N, v = Math.floor(50 + (i / 620) * 90 + hash(i, 5, 4) * 110), t = hash(i, 3, 4) * 6.3, l = 4 + hash(i, 4, 4) * 5.5; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, l, l * 0.45, t, 0, 7); g.fill(); g.strokeStyle = `rgb(${v * 0.6 | 0},${v * 0.6 | 0},${v * 0.6 | 0})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - Math.cos(t) * l, y - Math.sin(t) * l); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } }, 0); return (k) => [h[k] * 2.6 + a[k] * 1.5, 0.18 + 0.45 * h[k] + 0.08 * a[k], 0.5]; } },
  earth: { tiles: 0.32, rough: 0.97, bump: 1.05, dirt: [0.10, 0.07, 0.04, 0.4], make: () => { const c = cells(11, 4), e = cells(27, 6), a = noise(5, 5, 1), b = noise(26, 26, 2), d = noise(100, 100, 3); return (k) => { const stone = smoothstep(0.32 * c.id[k] - c.near[k], 0, 0.1), grit = smoothstep(0.26 * e.id[k] - e.near[k], 0, 0.1); return [a[k] * 2.4 + b[k] * 1.6 + d[k] * 0.5 + stone * 2.4 + grit * 1.1, 0.32 + 0.12 * a[k] + 0.10 * b[k] + 0.05 * d[k] + 0.13 * stone + 0.07 * grit, 0.5]; }; } },
  sand: { tiles: 0.3, rough: 0.92, bump: 0.8, dirt: [0.35, 0.22, 0.1, 0.2], make: () => { const a = noise(5, 5, 1), b = noise(12, 12, 4), d = noise(120, 120, 3); return (k) => { const t = Y(k) * 11 + Math.sin(X(k) * TAU) * 0.5 + (a[k] - 0.5) * 1.6 + (b[k] - 0.5) * 0.5, w = t - Math.floor(t), ripple = w < 0.7 ? w / 0.7 : (1 - w) / 0.3; return [ripple * 2.2 + a[k] * 2 + d[k] * 0.5, 0.40 + 0.09 * ripple + 0.07 * a[k] + 0.05 * d[k], 0.5]; }; } },
  snow: { tiles: 0.28, rough: 0.6, bump: 0.7, dirt: [0.45, 0.55, 0.75, 0.3], make: () => { const a = noise(4, 6, 1), b = noise(13, 13, 2), d = noise(128, 128, 3); return (k) => [a[k] * 4 + b[k] * 1.4 + d[k] * 0.35, 0.46 + 0.05 * a[k] + 0.03 * b[k] + 0.02 * d[k], 0.3 + 0.9 * d[k] * d[k]]; } },
  cobble: { tiles: 0.42, rough: 0.8, bump: 1.2, dirt: [0.12, 0.11, 0.07, 0.65], make: () => { const c = cells(9, 11), a = noise(8, 8, 1), b = noise(50, 50, 2), d = noise(100, 100, 3); return (k) => { const e = smoothstep(c.edge[k] + (b[k] - 0.5) * 0.06, 0.03, 0.3); return [Math.sqrt(e) * 4.2 + a[k] + b[k] * 0.7 + d[k] * 0.3, (0.32 + 0.16 * c.id[k] + 0.07 * a[k] + 0.06 * b[k]) * lerp(0.42, 1, smoothstep(e, 0, 0.35)), 0.5]; }; } },
};
/** Leaves on a card: one(x, y, turn, length, width, number) puts one down. */
function twig(fn) {
  const shape = (paint) => pen((g) => fn(g, (x, y, t, l, w, i) => {
    g.save(); g.translate(x, y); g.rotate(t);
    g.fillStyle = paint(i); g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, -w * 1.5, l, 0); g.quadraticCurveTo(-l * 0.1, w * 1.5, -l, 0); g.fill();
    if (paint(0) !== '#fff' && w > 5) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * 0.8, 0); g.stroke(); }
    g.restore();
  }), 0);
  const inside = shape(() => '#fff'), light = shape((i) => { const v = Math.floor(95 + hash(i, 7, 7) * 160); return `rgb(${v},${v},${v})`; });
  return (k) => [light[k] * 2.4 * inside[k], inside[k] > 0.05 ? 0.2 + 0.42 * light[k] : 0.4, inside[k]];
}

export const SURFACES = Object.keys(KINDS);
const list = Object.values(KINDS), id = Object.fromEntries(SURFACES.map((name, i) => [name, i]));
/** The number of a surface, as it is stored for each point of a model. */
export function surfaceOf(name) {
  if (!(name in id)) throw new Error(`no surface ${name}`);
  return id[name];
}

let picture = null;
function pictures() {
  if (picture) return picture;
  const out = new Uint8Array(N * N * 4 * list.length), H = new Float32Array(N * N), B = new Float32Array(N * N);
  list.forEach(({ make, cut }, l) => {
    const f = make(), at = l * N * N * 4;
    let sum = 0, count = 0;
    for (let k = 0; k < N * N; k++) {
      const [h, b, r] = f(k);
      H[k] = h; B[k] = b;
      if (!cut || r > 0.5) { sum += b; count++; }
      out[at + k * 4 + 3] = clamp(r, 0, 1) * 255;
    }
    // Every picture is equally bright on the whole, so that it leaves the colours of the models alone.
    const even = 0.5 / (sum / count);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (H[y * N + ((x + 1) % N)] - H[y * N + ((x + N - 1) % N)]) * 1.1, v = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * 1.1, i = at + (y * N + x) * 4, q = 1 / Math.sqrt(1 + u * u + v * v);
      out[i] = (0.5 - 0.5 * u * q) * 255; out[i + 1] = (0.5 - 0.5 * v * q) * 255; out[i + 2] = clamp(B[y * N + x] * even, 0, 1) * 255;
    }
  });
  noises.clear();
  picture = new THREE.DataArrayTexture(out, N, N, list.length);
  Object.assign(picture, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: lean ? 1 : 4, needsUpdate: true });
  return picture;
}

// ---------------------------------------------------------------- the shader

/** Tablets and phones look a surface up from one side only. */
const lean = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const f = (v) => v.toFixed(3), vec4 = (v) => `vec4(${v.map(f).join(',')})`;
export const LOOKUP = `
  uniform sampler2DArray uSurfaces;
  const vec4 SURFACE[${list.length}] = vec4[${list.length}](${list.map((s) => vec4([s.tiles, s.metal ?? -1, s.rough ?? -1, s.bump])).join(',')});
  const vec4 DIRT[${list.length}] = vec4[${list.length}](${list.map((s) => vec4(s.dirt)).join(',')});
  /** p: a place on the thing, in metres. side: how much it faces each way. slope: which way the surface rises there. Returns brightness and shine. */
  vec2 surfaceAt(vec3 p, vec3 dx, vec3 dy, vec3 side, float layer, out vec3 slope) {
    vec2 seen = vec2(0.0); slope = vec3(0.0);
    if (side.x > 0.0) { vec4 t = textureGrad(uSurfaces, vec3(p.z, -p.y, layer), vec2(dx.z, -dx.y), vec2(dy.z, -dy.y)); vec2 s = t.rg * 2.0 - 1.0; slope += vec3(0.0, s.y, -s.x) * side.x; seen += t.ba * side.x; }
    if (side.y > 0.0) { vec4 t = textureGrad(uSurfaces, vec3(p.x, -p.z, layer), vec2(dx.x, -dx.z), vec2(dy.x, -dy.z)); vec2 s = t.rg * 2.0 - 1.0; slope += vec3(-s.x, 0.0, s.y) * side.y; seen += t.ba * side.y; }
    if (side.z > 0.0) { vec4 t = textureGrad(uSurfaces, vec3(p.x, -p.y, layer), vec2(dx.x, -dx.y), vec2(dy.x, -dy.y)); vec2 s = t.rg * 2.0 - 1.0; slope += vec3(-s.x, s.y, 0.0) * side.z; seen += t.ba * side.z; }
    return seen;
  }
  vec3 sidesOf(vec3 n) {
    vec3 a = abs(n);
    ${lean ? 'return a.x > a.y && a.x > a.z ? vec3(1.0, 0.0, 0.0) : a.y > a.z ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);' : 'a = pow(a / max(a.x, max(a.y, a.z)), vec3(5.0)); a = max(a - 0.12, 0.0); return a / (a.x + a.y + a.z);'}
  }
  /** Turns the light the way the surface rises. dh: how much it rises from one pixel to the next. */
  vec3 leaned(vec3 n, vec3 at, vec2 dh, float facing) {
    vec3 px = dFdx(at), py = dFdy(at), r1 = cross(py, n), r2 = cross(n, px);
    float det = dot(px, r1) * facing;
    return normalize(abs(det) * n - sign(det) * (dh.x * r1 + dh.y * r2));
  }`;

/**
 * Lays the pictures over a standard material. Goes on top of whatever the material does already.
 * The model needs `lay` (the place on the thing), `layN` (which way it faces there) and `surf` (which surface); `wear` is optional: how deep in a corner a point lies.
 * fine: how many times smaller the pattern is, for characters. rim: light catches the edges. cut: leaves out what is not leaf, for cards with twigs. veins: { value: color } that glows in the deepest cracks.
 */
export function surfaced(material, { fine = 1, rim = false, cut = false, veins = null } = {}) {
  if (!DETAILED) return material;
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `${key} surfaced ${fine} ${rim} ${cut} ${Boolean(veins)}`;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uSurfaces = { value: pictures() };
    shader.vertexShader = `attribute vec3 lay, layN; attribute float surf, wear; flat varying float vSurf; varying vec3 vLay, vLayN; varying float vWear;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vLay = lay; vLayN = layN; vWear = wear;');
    shader.fragmentShader = `precision highp sampler2DArray;\nflat varying float vSurf; varying vec3 vLay, vLayN; varying float vWear;\n${LOOKUP}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        int kind = int(vSurf + 0.5);
        vec4 made = SURFACE[kind], dirt = DIRT[kind];
        float tiles = made.x * (kind == ${id.vane} || kind == ${id.sprig} || kind == ${id.needles} ? 1.0 : ${f(fine)});
        vec3 layX = dFdx(vLay), layY = dFdy(vLay), slope;
        vec2 seen = surfaceAt(vLay * tiles, layX * tiles, layY * tiles, sidesOf(vLayN), float(kind), slope);
        ${cut ? 'if (seen.y < 0.42) discard; seen.y = 0.5;' : ''}
        float hollow = clamp(vWear * 1.1 + (0.42 - seen.x) * 1.5, 0.0, 1.0) * dirt.a;
        diffuseColor.rgb *= seen.x * 1.9 + 0.05;
        diffuseColor.rgb = mix(diffuseColor.rgb, dirt.rgb * (dot(diffuseColor.rgb, vec3(0.4)) + 0.02), hollow);
        float worn = smoothstep(0.56, 0.86, seen.x) * (1.0 - vWear);
        diffuseColor.rgb *= 1.0 + worn * 0.35;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp((made.z < 0.0 ? roughness : made.z) + (seen.y - 0.5) * 0.6 + hollow * 0.3 - worn * 0.1, 0.06, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = (made.y < 0.0 ? metalness : made.y) * (1.0 - hollow * 0.7);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = leaned(normal, -vViewPosition, vec2(dot(slope, layX), dot(slope, layY)) * made.w * ${f(rim ? 0.8 : 1)}, faceDirection);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float open = 1.0 - vWear * 0.75;
        reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= open * open; reflectedLight.directSpecular *= open; reflectedLight.directDiffuse *= mix(1.0, open, 0.5);`);
    if (veins) {
      shader.uniforms.uVeins = veins;
      shader.fragmentShader = `uniform vec3 uVeins;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat vein = smoothstep(0.36, 0.16, seen.x); totalEmissiveRadiance += uVeins * vein * vein * 3.2;');
    }
    if (rim) shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += (diffuseColor.rgb * 0.7 + vec3(0.05, 0.06, 0.08)) * edge * (0.35 + 0.65 * max(0.0, normal.y));
        if (kind == ${id.jelly}) totalEmissiveRadiance += diffuseColor.rgb * (0.16 + 0.75 * edge + 0.3 * pow(max(0.0, -normal.y * 0.6 + 0.4), 2.0)); // light goes right through jelly`);
  };
  return material;
}

/** What the open ground is made of, in the order of the two attributes groundA and groundB. */
export const GROUNDS = ['grass', 'litter', 'sand', 'snow', 'rock', 'earth', 'cobble', 'crust'];
/** The same for the ground: up to eight surfaces that run into each other, the higher parts of one over the lower parts of the next. */
export function grounded(material) {
  const before = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'grounded';
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uSurfaces = { value: pictures() };
    shader.vertexShader = `attribute vec4 groundA, groundB; varying vec4 vGroundA, vGroundB; varying vec3 vLay, vLayN;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroundA = groundA; vGroundB = groundB; vLay = position; vLayN = normal;');
    shader.fragmentShader = `precision highp sampler2DArray;\nvarying vec4 vGroundA, vGroundB; varying vec3 vLay, vLayN;\n${LOOKUP}
      const int GROUND[8] = int[8](${GROUNDS.map((name) => id[name]).join(',')});\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 layX = dFdx(vLay), layY = dFdy(vLay), slope = vec3(0.0), rise, sides = sidesOf(vLayN);
        float share[8] = float[8](vGroundA.x, vGroundA.y, vGroundA.z, vGroundA.w, vGroundB.x, vGroundB.y, vGroundB.z, vGroundB.w);
        float sum = 0.0, bright = 0.0, shine = 0.0, rough = 0.0; vec4 dirt = vec4(0.0);
        for (int i = 0; i < 8; i++) {
          if (share[i] < 0.04) continue;
          int kind = GROUND[i]; vec4 made = SURFACE[kind];
          vec2 seen = surfaceAt(vLay * made.x, layX * made.x, layY * made.x, i == 4 ? sides : vec3(0.0, 1.0, 0.0), float(kind), rise);
          float w = share[i] * share[i] * (0.15 + 1.7 * seen.x * seen.x);
          bright += seen.x * w; shine += seen.y * w; rough += made.z * w; slope += rise * made.w * w; dirt += DIRT[kind] * w; sum += w;
        }
        sum = max(sum, 0.0001);
        bright /= sum; shine /= sum; rough /= sum; slope /= sum; dirt /= sum;
        // Broad patches, so that the pattern does not show from afar
        float broad = texture(uSurfaces, vec3(vLay.xz * 0.021, ${id.plain}.0)).b + texture(uSurfaces, vec3(vLay.zx * 0.0083, ${id.rock}.0)).b - 1.0;
        float hollow = clamp((0.4 - bright) * 1.9, 0.0, 1.0) * dirt.a;
        diffuseColor.rgb *= (bright * 1.75 + 0.12) * (1.0 + broad * 0.7);
        // Layers of stone run level through every cliff, strongest in red clay
        float cliff = smoothstep(0.35, 0.8, vGroundB.x);
        if (cliff > 0.0) {
          float h = vLay.y * 0.62 + (texture(uSurfaces, vec3(vLay.xz * 0.013, ${id.plain}.0)).b - 0.5) * 5.0 + (bright - 0.5) * 0.7, red = smoothstep(0.03, 0.22, diffuseColor.r - diffuseColor.b * 1.25), i = floor(h), t = h - i;
          float a = fract(sin(i * 12.9) * 43758.5), b = fract(sin((i + 1.0) * 12.9) * 43758.5), band = mix(a, b, smoothstep(0.82, 1.0, t));
          vec3 clay = band < 0.5 ? mix(vec3(0.62, 0.46, 0.42), vec3(1.0), band * 2.0) : mix(vec3(1.0), vec3(1.32, 1.28, 1.22), band * 2.0 - 1.0);
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.82 + band * 0.34), clay, red), cliff);
        }
        diffuseColor.rgb = mix(diffuseColor.rgb, dirt.rgb * (dot(diffuseColor.rgb, vec3(0.4)) + 0.02), hollow);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough + (shine - 0.5) * 0.5, 0.2, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = leaned(normal, -vViewPosition, vec2(dot(slope, layX), dot(slope, layY)) * 0.9, faceDirection);`);
  };
  return material;
}

/** For a skin of rock that has only positions and normals, such as the caves. The floor is trodden earth, the rest is rock. */
export function rocky(material) {
  const before = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'rocky';
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uSurfaces = { value: pictures() };
    shader.vertexShader = `varying vec3 vLay, vLayN;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay = position; vLayN = normal;');
    shader.fragmentShader = `precision highp sampler2DArray;\nvarying vec3 vLay, vLayN;\n${LOOKUP}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 layX = dFdx(vLay), layY = dFdy(vLay), slope, fine, sides = sidesOf(vLayN);
        float floorHere = smoothstep(0.72, 0.9, vLayN.y);
        vec2 seen = surfaceAt(vLay * 0.23, layX * 0.23, layY * 0.23, sides, ${id.rock}.0, slope);
        vec2 more = floorHere > 0.5 ? surfaceAt(vLay * 0.32, layX * 0.32, layY * 0.32, vec3(0.0, 1.0, 0.0), ${id.earth}.0, fine) : surfaceAt(vLay * 0.9, layX * 0.9, layY * 0.9, sides, ${id.rock}.0, fine);
        slope = mix(slope * 1.5 + fine * 0.6, fine * 1.1 + slope * 0.3, floorHere);
        float bright = mix(seen.x * 0.62 + more.x * 0.38, more.x * 0.8 + seen.x * 0.2, floorHere), hollow = clamp((0.4 - bright) * 2.0, 0.0, 1.0) * 0.6;
        diffuseColor.rgb *= bright * 1.8 + 0.1;
        diffuseColor.rgb *= 1.0 - hollow * 0.7;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + (seen.y - 0.5) * 0.6, 0.2, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 dh = vec2(dot(slope, layX), dot(slope, layY));
        normal = leaned(normal, -vViewPosition, dh, faceDirection);`);
  };
  return material;
}

// ---------------------------------------------------------------- hollows

const WAYS = Array.from({ length: 14 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
/** Works out how deep in a corner each point of a model lies, from 0 to 1. Walks a grid of filled cells, cheap enough to do while loading. geometries: all that belong to one thing. */
export function weather(geometries) {
  const box = new THREE.Box3(), size = new THREE.Vector3();
  for (const g of geometries) { g.computeBoundingBox(); box.union(g.boundingBox); }
  box.getSize(size);
  const cell = Math.max(0.02, Math.max(size.x, size.y, size.z) / 72), o = box.min.clone().subScalar(cell * 2);
  const [nx, ny, nz] = [size.x, size.y, size.z].map((v) => Math.ceil(v / cell) + 5), full = new Uint8Array(nx * ny * nz);
  for (const g of geometries) {
    const P = g.attributes.position.array, I = g.index.array;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const long = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2]), Math.hypot(P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2]));
      const m = Math.max(1, Math.min(40, Math.ceil(long / cell)));
      for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) {
        const s = u / m, t = v / m, r = 1 - s - t;
        full[Math.floor((P[a] * r + P[b] * s + P[c] * t - o.x) / cell) + nx * (Math.floor((P[a + 1] * r + P[b + 1] * s + P[c + 1] * t - o.y) / cell) + ny * Math.floor((P[a + 2] * r + P[b + 2] * s + P[c + 2] * t - o.z) / cell))] = 1;
      }
    }
  }
  const at = (x, y, z) => { const i = Math.floor((x - o.x) / cell), j = Math.floor((y - o.y) / cell), k = Math.floor((z - o.z) / cell); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? 0 : full[i + nx * (j + ny * k)]; };
  for (const g of geometries) {
    const P = g.attributes.position, Q = g.attributes.normal, wear = g.attributes.wear.array;
    for (let i = 0; i < P.count; i++) {
      const ax = Q.getX(i), ay = Q.getY(i), az = Q.getZ(i), x = P.getX(i) + ax * cell * 1.4, y = P.getY(i) + ay * cell * 1.4, z = P.getZ(i) + az * cell * 1.4;
      let dark = 0, all = 0;
      for (const [a, b, c] of WAYS) {
        const dot = a * ax + b * ay + c * az;
        if (dot < 0.15) continue;
        all += dot;
        for (const q of [1.2, 2.4, 4.2, 7]) if (at(x + a * q * cell, y + b * q * cell, z + c * q * cell)) { dark += dot * (1 - q / 9); break; }
      }
      wear[i] = Math.min(1, (dark / Math.max(all, 1e-3)) * 1.05);
    }
  }
}
