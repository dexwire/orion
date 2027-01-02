// The sculpted bodies, ready made. Working them out takes several seconds, so `npm run bake` does it once
// and stores each one in a file of its own in bodies/. If a file cannot be loaded, that body is made on the spot.
import * as THREE from 'three';
import { clothOf } from './clothes.js';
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
    const index = g.index.array, { veil } = g.userData;
    parts.push(Int32Array.from(index, (v, i) => v - (i ? index[i - 1] : 0)));
    if (veil) parts.push(veil);
    return { name, points, corners: index.length, ...(veil ? { veil: veil.length } : {}) };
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
  for (const { name, points, corners, veil } of list) {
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
    if (veil) g.userData.veil = take(Uint8Array, veil);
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
      const file = await fetch(new URL(`./bodies/${fileOf(name)}`, import.meta.url), { cache: 'no-cache' }); // never one of an older version
      if (!file.ok) throw new Error(`${fileOf(name)}: ${file.status}`);
      Object.assign(ready, unpack(new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())).geometries);
    } catch (error) { console.warn('Making a body from scratch.', error); }
  })());
  return coming.get(name);
}));

/** Everything that was asked for so far, for the bake. */
export const made = {};

export function bodyOf(name, clay) {
  if (!made[name]) { made[name] = clad(ready[name] ?? clay.build(), { hair: /^(Sledge|raven|owl|tails feathers|hair crest)/.test(name) ? 'feather' : 'fur' }); delete ready[name]; }
  return made[name];
}

/** A skin with clothes over it as one geometry. What the clothes hide is left out, and where they lie close the skin gets less light. */
function joined(skin, clothes, veil) {
  const out = new THREE.BufferGeometry(), n = skin.attributes.position.count;
  for (const [name, a] of Object.entries(skin.attributes)) { const b = clothes.attributes[name], list = new a.array.constructor(a.array.length + b.array.length); list.set(a.array); list.set(b.array, a.array.length); out.setAttribute(name, new THREE.BufferAttribute(list, a.itemSize)); }
  const c = out.attributes.color.array, from = skin.index.array, index = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] *= (veil[i] || 255) / 255;
  for (let i = 0; i < from.length; i += 3) if (veil[from[i]] || veil[from[i + 1]] || veil[from[i + 2]]) index.push(from[i], from[i + 1], from[i + 2]);
  for (const i of clothes.index.array) index.push(n + i); out.setIndex(index); return out;
}
/** For the bake: every skin, and every set of clothes with the veil it throws over its skin. */
export const parts = { thin: null, skins: {}, clothes: {} };
/** Some body in some clothes. clay: its layers, of which the first `base` are the skin. wear: the name of the clothes, or nothing for no clothes. */
export function dressedOf(name, wear, clay, base) {
  const key = `${name} ${clothOf(wear)}`; if (made[key]) return made[key];
  const thin = parts.thin ?? ((g) => g), skin = ready[name] ?? (parts.skins[name] ??= thin(clay.build(0, base)));
  let clothes = ready[key]; if (!clothes) { clothes = thin(clay.build(base), 0.32); clothes.userData.veil = clay.veil(skin, base); parts.clothes[key] = clothes; }
  const g = joined(skin, clothes, clothes.userData.veil); delete ready[key];
  return (made[key] = clad(g, { hair: /^(raven|owl)/.test(name) ? 'feather' : 'fur' }));
}
