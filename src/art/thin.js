// Takes points out of a finely sculpted skin where it is nearly flat, and leaves them where it bends. Used while baking.
// Each point that goes is drawn onto a neighbour that stays, so colours, bones and the direction a point faces need no new values.
import * as THREE from 'three';

/** keep: the share of triangles to keep. */
export function thinned(g, keep) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, K = g.attributes.grain.array, I = Array.from(g.index.array), points = P.length / 3, faces = I.length / 3;
  const Q = new Float64Array(points * 10), alive = new Uint8Array(faces).fill(1), at = Array.from({ length: points }, () => new Set()), stamp = new Uint32Array(points);
  const plane = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z) || 1e-12; return [x / l, y / l, z / l, l]; };
  const add = (v, a, b, c, d, w) => { const o = v * 10; Q[o] += a * a * w; Q[o + 1] += a * b * w; Q[o + 2] += a * c * w; Q[o + 3] += a * d * w; Q[o + 4] += b * b * w; Q[o + 5] += b * c * w; Q[o + 6] += b * d * w; Q[o + 7] += c * c * w; Q[o + 8] += c * d * w; Q[o + 9] += d * d * w; };
  const edges = new Map(), key = (a, b) => (a < b ? a * points + b : b * points + a);
  for (let f = 0; f < faces; f++) {
    const [a, b, c] = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]], [x, y, z, l] = plane(a, b, c), d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
    for (const v of [a, b, c]) { at[v].add(f); add(v, x, y, z, d, l * 1e4); }
    for (const [p, q] of [[a, b], [b, c], [c, a]]) edges.set(key(p, q), (edges.get(key(p, q)) ?? 0) + 1);
  }
  const rim = new Uint8Array(points); for (const [k, n] of edges) if (n !== 2) { rim[Math.floor(k / points)] = 1; rim[k % points] = 1; }
  /** What it costs to draw a onto b. */
  const cost = (a, b) => {
    if (rim[a] || K[a] !== K[b]) return Infinity; const x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2], o = a * 10, e = Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9];
    const turn = 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2]), l = (P[a * 3] - x) ** 2 + (P[a * 3 + 1] - y) ** 2 + (P[a * 3 + 2] - z) ** 2, hue = Math.abs(C[a * 3] - C[b * 3]) + Math.abs(C[a * 3 + 1] - C[b * 3 + 1]) + Math.abs(C[a * 3 + 2] - C[b * 3 + 2]);
    return Math.max(0, e) + l * (turn * 1.2 + hue * hue * 0.5 + 0.004) + l * l * 3;
  };
  const heap = []; // [cost, from, to, stamp of from, stamp of to]
  const push = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const offer = (a, b) => { const c = cost(a, b); if (c < Infinity) push([c, a, b, stamp[a], stamp[b]]); };
  for (const k of edges.keys()) { const a = Math.floor(k / points), b = k % points; offer(a, b); offer(b, a); }
  const round = (v) => { const s = new Set(); for (const f of at[v]) for (let i = 0; i < 3; i++) s.add(I[f * 3 + i]); s.delete(v); return s; };
  let left = faces; const goal = faces * keep;
  while (left > goal && heap.length) {
    const [, a, b, sa, sb] = pop(); if (stamp[a] !== sa || stamp[b] !== sb || !at[a].size || !at[b].size) continue;
    const ra = round(a), rb = round(b); let both = 0; for (const v of ra) if (rb.has(v)) both++; if (both !== 2) continue;
    let bad = false; const move = [], gone = [];
    for (const f of at[a]) { const t = [I[f * 3], I[f * 3 + 1], I[f * 3 + 2]]; if (t.includes(b)) { gone.push(f); continue; } const old = plane(...t), [x, y, z, l] = plane(...t.map((v) => (v === a ? b : v))); if (l < 1e-9 || x * old[0] + y * old[1] + z * old[2] < 0.35 || x * N[b * 3] + y * N[b * 3 + 1] + z * N[b * 3 + 2] < 0.1) { bad = true; break; } move.push(f); }
    if (bad) continue;
    for (const f of gone) { alive[f] = 0; left--; for (let i = 0; i < 3; i++) at[I[f * 3 + i]].delete(f); }
    for (const f of move) { for (let i = 0; i < 3; i++) if (I[f * 3 + i] === a) I[f * 3 + i] = b; at[b].add(f); }
    at[a].clear(); for (let i = 0; i < 10; i++) Q[b * 10 + i] += Q[a * 10 + i]; stamp[a]++; stamp[b]++; for (const v of round(b)) { offer(v, b); offer(b, v); }
  }
  const to = new Int32Array(points).fill(-1), used = [], index = [];
  for (let f = 0; f < faces; f++) if (alive[f]) for (let i = 0; i < 3; i++) { const v = I[f * 3 + i]; if (to[v] < 0) { to[v] = used.length; used.push(v); } index.push(to[v]); }
  const out = new THREE.BufferGeometry();
  for (const [name, { array, itemSize: w }] of Object.entries(g.attributes)) { const list = new array.constructor(used.length * w); used.forEach((v, i) => { for (let q = 0; q < w; q++) list[i * w + q] = array[v * w + q]; }); out.setAttribute(name, new THREE.BufferAttribute(list, w)); }
  out.setIndex(index); return out;
}
