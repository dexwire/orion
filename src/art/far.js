// A simpler shape for someone who is far away. Points that lie close together and face the same way become one. The points themselves are shared with the full shape, so it takes next to no memory.
import * as THREE from 'three';
const done = new WeakMap(), CELL = 0.055;

/** The same geometry with far fewer triangles. It is worked out once for each body. */
export function farOf(g) {
  const from = g.index; if (!from || from.count < 1500) return g; let index = done.get(from);
  if (!index) {
    const P = g.attributes.position.array, N = g.attributes.normal?.array, K = g.attributes.grain?.array, first = new Map(), to = new Uint32Array(P.length / 3), I = from.array, out = [];
    for (let i = 0; i < to.length; i++) { const o = i * 3, key = `${Math.round(P[o] / CELL)},${Math.round(P[o + 1] / CELL)},${Math.round(P[o + 2] / CELL)},${K ? K[i] : 0},${N ? (N[o] > 0) * 1 + (N[o + 2] > 0) * 2 : 0}`; const was = first.get(key); if (was === undefined) { first.set(key, i); to[i] = i; } else to[i] = was; }
    for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    index = new THREE.BufferAttribute(new Uint32Array(out), 1); done.set(from, index);
  }
  const far = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(g.attributes)) far.setAttribute(name, a); far.setIndex(index); far.boundingSphere = g.boundingSphere; return far;
}
