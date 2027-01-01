// Nobody walks up a cliff. So wherever there is ground worth standing on, there has to be a way up, and out of every hollow a way back. This finds what is cut off and lays slopes to it.

/** As steep as this (metres up for every metre) nobody gets up on foot. From EASE on it gets slower. */
export const STEEP = 1, EASE = 0.6;
const SAFE = 0.88, JUMP = 1.2, GRADE = 0.62, WORTH = 18, HOLLOW = 5;
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]];

/** map: heights, n in a row, one for each metre, half: how far it goes from the middle. reach: how far anybody can walk. keep(x, z): what may not be changed. from: where everybody begins. */
export function layTrails(map, n, half, { reach, keep, from, rounds = 4 }) {
  const size = map.length, good = new Uint8Array(size), at = (x, z) => (z + half) * n + x + half, inside = new Uint8Array(size), queue = new Int32Array(size); let laid = 0;
  for (let z = -reach; z <= reach; z++) { const w = Math.floor(Math.sqrt(reach * reach - z * z)); for (let x = -w; x <= w; x++) inside[at(x, z)] = 1; }
  const steps = WAYS.map(([x, z]) => z * n + x), far = WAYS.map(([x, z]) => Math.abs(x) === 2 || Math.abs(z) === 2);
  const judge = (x0, x1, z0, z1) => { for (let z = Math.max(-reach, z0); z <= Math.min(reach, z1); z++) for (let x = Math.max(-reach, x0); x <= Math.min(reach, x1); x++) { const i = at(x, z); good[i] = inside[i] && Math.hypot(map[i + 1] - map[i - 1], map[i + n] - map[i - n]) / 2 <= SAFE ? 1 : 0; } };
  const may = (a, b, wide) => { const d = map[b] - map[a]; return d <= 0 ? !wide || good[a] : good[a] && good[b] && d <= JUMP; };
  const flood = (back) => { const seen = new Uint8Array(size); let head = 0, tail = 0; queue[tail++] = at(...from); seen[queue[0]] = 1; while (head < tail) { const c = queue[head++]; for (let k = 0; k < 12; k++) { const o = c + steps[k]; if (!inside[o] || seen[o]) continue; if (back ? may(o, c, far[k]) : may(c, o, far[k])) { seen[o] = 1; queue[tail++] = o; } } } return seen; };
  judge(-reach, reach, -reach, reach);
  for (let round = 0; round < rounds; round++) {
    const to = flood(false), home = flood(true), done = new Uint8Array(size), cut = []; // what is cut off, in pieces
    for (let i = 0; i < size; i++) if (inside[i] && !done[i] && !(to[i] && home[i]) && (good[i] || to[i])) {
      const piece = [i]; let firm = 0; done[i] = 1; for (let k = 0; k < piece.length; k++) { const c = piece[k]; firm += good[c]; for (let q = 0; q < 8; q++) { const o = c + steps[q]; if (inside[o] && !done[o] && !(to[o] && home[o]) && (good[o] || to[o])) { done[o] = 1; piece.push(o); } } }
      if (to[i] ? piece.length >= HOLLOW : firm >= WORTH) cut.push(piece);
    }
    if (!cut.length) break;
    for (const piece of cut) laid += way(piece, to, home);
    judge(-reach, reach, -reach, reach);
  }
  return laid;

  /** The easiest line from a piece to where everybody can walk, and a slope along it. */
  function way(piece, to, home) {
    const cost = new Map(), last = new Map(), buckets = []; const push = (i, v) => { (buckets[v] ??= []).push(i); }; const firm = piece.filter((i) => good[i]); for (const i of firm.length ? firm : piece) { cost.set(i, 0); push(i, 0); }
    let end = -1; for (let v = 0; v < buckets.length && end < 0; v++) for (let k = 0; k < (buckets[v]?.length ?? 0); k++) {
      const c = buckets[v][k]; if (cost.get(c) !== v) continue; if (to[c] && home[c] && good[c]) { end = c; break; } if (v > 900) return 0;
      for (let q = 0; q < 8; q++) { const o = c + steps[q]; if (!inside[o]) continue; const x = o % n - half, z = Math.floor(o / n) - half, w = v + (q < 4 ? 2 : 3) + Math.min(24, Math.round(Math.abs(map[o] - map[c]) * 5)) + (keep(x, z) ? 120 : 0); if (w < (cost.get(o) ?? 1e9)) { cost.set(o, w); last.set(o, c); push(o, w); } }
    }
    if (end < 0) return 0; let line = [end]; while (last.has(line.at(-1))) line.push(last.get(line.at(-1)));
    const spots = line.map((i) => [i % n - half, Math.floor(i / n) - half]), more = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, rise = (Math.max(...line.map((i) => map[i])) - Math.min(...line.map((i) => map[i]))) * 0.8, out = []; for (let k = 1; k <= 6 + rise; k++) { const x = Math.round(a[0] + ((a[0] - b[0]) / l) * k), z = Math.round(a[1] + ((a[1] - b[1]) / l) * k); if (Math.hypot(x, z) > reach - 2 || keep(x, z)) break; out.push([x, z]); } return out; };
    const a = spots[0], b = spots.at(-1), all = [...more(a, spots.length > 1 ? b : [a[0] + 1, a[1]]).reverse(), ...spots, ...more(b, spots.length > 1 ? a : [b[0] - 1, b[1]])];
    const along = [0]; for (let i = 1; i < all.length; i++) along.push(along[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1])); const h = all.map(([x, z]) => map[at(x, z)]);
    const even = h.map((_, i) => { let low = -1e9, high = 1e9; for (let j = 0; j < h.length; j++) { const d = Math.abs(along[i] - along[j]) * GRADE; low = Math.max(low, h[j] - d); high = Math.min(high, h[j] + d); } return (low + high) / 2; });
    const was = new Map(), x0 = Math.min(...all.map((p) => p[0])) - 6, x1 = Math.max(...all.map((p) => p[0])) + 6, z0 = Math.min(...all.map((p) => p[1])) - 6, z1 = Math.max(...all.map((p) => p[1])) + 6;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { if (Math.hypot(x, z) > reach || keep(x, z)) continue; let sum = 0, much = 0, near = 9; for (let i = 0; i < all.length; i++) { const d = Math.hypot(all[i][0] - x, all[i][1] - z); if (d < 6) { const w = Math.exp(-d * d * 0.5); sum += even[i] * w; much += w; near = Math.min(near, d); } } if (near < 5) { const t = Math.min(1, Math.max(0, (5 - near) / 3)); was.set(at(x, z), map[at(x, z)] + (sum / much - map[at(x, z)]) * t * t * (3 - 2 * t)); } }
    for (const [i, v] of was) map[i] = v; return 1;
  }
}
