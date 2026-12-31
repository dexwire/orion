// The sculpted bodies, ready made. Working them out takes several seconds, so `npm run bake` does it once
// and stores each one in a file of its own in bodies/. If a file cannot be loaded, that body is made on the spot.
import * as THREE from 'three';
import { clad } from './sculpt.js';

// name, numbers per point, type, scale. Every value is stored as its difference from the one before, which packs well.
const FIELDS = [
  ['position', 3, Int16Array, 8000], ['normal', 3, Int8Array, 127], ['color', 3, Uint8Array, 255],
  ['grain', 1, Uint8Array, 1], ['skinIndex', 4, Uint8Array, 1], ['skinWeight', 4, Uint8Array, 255],
];

/** geometries: name -> geometry. Returns the bytes before compression. */
export function pack(geometries) {
  const parts = [];
  const list = Object.entries(geometries).map(([name, g]) => {
    const points = g.attributes.position.count;
    for (const [field, wide, Type, scale] of FIELDS) {
      const from = g.attributes[field].array;
      const to = new Type(from.length);
      for (let k = 0, o = 0; k < wide; k++) {
        for (let i = 0, last = 0; i < points; i++, o++) {
          const v = Math.round(from[i * wide + k] * scale);
          to[o] = v - last;
          last = v;
        }
      }
      parts.push(to);
    }
    const index = g.index.array;
    parts.push(Int32Array.from(index, (v, i) => v - (i ? index[i - 1] : 0)));
    return { name, points, corners: index.length };
  });
  const head = new TextEncoder().encode(JSON.stringify({ list }));
  const bytes = [new Uint8Array(Uint32Array.of(head.length).buffer), head, ...parts.map((p) => new Uint8Array(p.buffer))];
  const out = new Uint8Array(bytes.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of bytes) { out.set(b, at); at += b.length; }
  return out;
}

/** The other way round. */
export function unpack(bytes) {
  const { buffer } = bytes;
  let at = bytes.byteOffset;
  const take = (Type, count) => {
    const end = at + count * Type.BYTES_PER_ELEMENT;
    const values = new Type(buffer.slice(at, end)); // a copy, because the numbers may not start on a round address
    at = end;
    return values;
  };
  const { list } = JSON.parse(new TextDecoder().decode(take(Uint8Array, take(Uint32Array, 1)[0])));
  const geometries = {};
  for (const { name, points, corners } of list) {
    const g = new THREE.BufferGeometry();
    for (const [field, wide, Type, scale] of FIELDS) {
      const from = take(Type, points * wide);
      const to = field === 'skinIndex' ? new Uint16Array(from.length) : new Float32Array(from.length);
      const wrap = new Type(1); // adds up within the range of the type, as when it was packed
      for (let k = 0, o = 0; k < wide; k++) {
        wrap[0] = 0;
        for (let i = 0; i < points; i++, o++) {
          wrap[0] += from[o];
          to[i * wide + k] = wrap[0] / scale;
        }
      }
      g.setAttribute(field, new THREE.BufferAttribute(to, wide));
    }
    // Rounding can leave the four shares of a point just off 1.
    const w = g.attributes.skinWeight.array;
    for (let i = 0; i < w.length; i += 4) {
      const sum = w[i] + w[i + 1] + w[i + 2] + w[i + 3];
      for (let k = 0; k < 4; k++) w[i + k] /= sum;
    }
    const index = Uint32Array.from(take(Int32Array, corners));
    for (let i = 1; i < corners; i++) index[i] += index[i - 1];
    g.setIndex(new THREE.BufferAttribute(index, 1));
    geometries[name] = g;
  }
  return { geometries };
}

const ready = {}, coming = new Map();
export const fileOf = (name) => `${name.toLowerCase().replaceAll(' ', '-')}.bin`;

/** Loads the bodies with these names, so that bodyOf has them at once. */
export const loadBodies = (names) => Promise.all(names.map((name) => {
  if (!coming.has(name)) coming.set(name, (async () => {
    if (typeof document === 'undefined') return; // tests and tools
    try {
      const file = await fetch(new URL(`./bodies/${fileOf(name)}`, import.meta.url));
      if (!file.ok) throw new Error(`${fileOf(name)}: ${file.status}`);
      Object.assign(ready, unpack(new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())).geometries);
    } catch (error) { console.warn('Making a body from scratch.', error); }
  })());
  return coming.get(name);
}));

/** Everything that was asked for so far, for the bake. */
export const made = {};

export function bodyOf(name, clay) {
  if (!made[name]) { made[name] = clad(ready[name] ?? clay.build(), { hair: /^(Sledge|raven|tails feathers|hair crest)/.test(name) ? 'feather' : 'fur' }); delete ready[name]; }
  return made[name];
}
