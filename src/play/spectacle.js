// What each kind of power looks like: ice grows out of the ground in spikes, shadow reaches up with hands, light comes down in shafts, sound rolls out in hoops.
// Everything here is made of a few small shapes. Each of them is drawn in one go, however many there are, and not at all while there are none.
import * as THREE from 'three';
import { boulder, limb } from '../art/kit.js';
import { random } from '../art/noise.js';
import { flat } from '../art/post.js';
import { ELEMENTS } from '../rules/moves.js';

const shapes = {}; // made once, for every world
const TAU = Math.PI * 2, { sin, cos, min, max, floor, abs } = Math;
const MOST = 110; // of one shape at once

/** One shape out of several, with colours from its foot to its tip. parts: [geometry, colour below, colour above]. */
export function shape(...parts) {
  const at = [], normal = [], color = [], c = new THREE.Color(), d = new THREE.Color();
  for (const [g0, low, high = low] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { at.push(p.getX(i), p.getY(i), p.getZ(i)); normal.push(n.getX(i), n.getY(i), n.getZ(i)); c.set(low).lerp(d.set(high), (p.getY(i) - a.y) / (b.y - a.y || 1)); color.push(c.r, c.g, c.b); }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return out;
}
/** A flat outline, a little thick. points: [x, y]. */
const cut = (points, deep = 0.08) => { const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2); };
const arcOf = (r, from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cos(a) * r, sin(a) * r]; });
const moonOf = (thick = 0.42) => [...arcOf(0.5, -2.2, 2.2, 16), ...arcOf(0.5 - thick * 0.25, 2.05, -2.05, 16).map(([x, y]) => [x + thick * 0.42, y])];

/** Broken stone has edges. */
const facets = (g0) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); return g; };
const crag = (r, tall, seed) => { const rand = random(seed), g = new THREE.CylinderGeometry(r * 0.3, r, tall, 6, 2).translate(0, tall / 2, 0), p = g.attributes.position, by = {}; for (let i = 0; i < p.count; i++) { const k = (by[`${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`] ??= [0.75 + rand() * 0.5, (rand() - 0.5) * 0.16 * tall]); p.setXYZ(i, p.getX(i) * k[0], p.getY(i) + (p.getY(i) > 0.01 ? k[1] : 0), p.getZ(i) * k[0]); } return facets(g); };
/** Bends something as a flame does. */
const lick = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y * y * 0.34; p.setX(i, p.getX(i) + Math.sin(y * 5.5) * k); p.setZ(i, p.getZ(i) + Math.cos(y * 4.5 + 1) * k * 0.7); } return g; };

/** The shapes: [material, geometry]. Each stands on the ground, is about 1 tall and faces -Z. lit: like a thing. glow: like light. clear: see-through. */
const SHAPES = {
  ice: ['gem', () => shape([new THREE.CylinderGeometry(0.1, 0.17, 0.62, 6).translate(0, 0.31, 0), '#3f9fe0', '#a8e4ff'], [new THREE.ConeGeometry(0.1, 0.38, 6).translate(0, 0.81, 0), '#a8e4ff', '#ffffff'], [new THREE.ConeGeometry(0.08, 0.5, 5).rotateZ(-0.5).translate(0.17, 0.2, 0.05), '#4aa8e8', '#e8faff'])],
  shard: ['ruby', () => shape([new THREE.ConeGeometry(0.16, 1, 5).translate(0, 0.5, 0), '#8a0c20', '#ff5a6a'], [new THREE.ConeGeometry(0.08, 0.5, 5).rotateZ(-0.5).translate(0.17, 0.2, 0.05), '#8a0c20', '#ff5a6a'])],
  rock: ['lit', () => shape([crag(0.3, 1, 1), '#574e44', '#b3a68e'], [crag(0.2, 0.6, 2).rotateZ(-0.35).translate(0.2, 0, 0.06), '#574e44', '#a3967f'], [crag(0.17, 0.42, 3).rotateZ(0.5).rotateY(0.6).translate(-0.18, 0, -0.04), '#574e44', '#9a8d78'])],
  lump: ['lit', () => shape([facets(boulder(9, 1, 0.35).scale(0.5, 0.5, 0.5)), '#6f6557', '#b0a48e'])],
  vine: ['lit', () => { const p = []; for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([sin(t * 4.6) * 0.16 * (0.4 + t), t * 0.95 - max(0, t - 0.75) * 0.7, cos(t * 4.6) * 0.16 * (0.4 + t) - 0.06]); } const parts = [[limb(p, p.map((_, i) => 0.062 * (1 - i / 9.6)), 6), '#3a5a24', '#6fc23a']]; for (let i = 1; i < 8; i++) { const [x, y, z] = p[i], a = i * 2.4; parts.push([new THREE.ConeGeometry(0.022, 0.13, 4).rotateZ(-1.2).rotateY(a).translate(x + cos(a) * 0.06, y, z - sin(a) * 0.06), '#8a5a3a', '#e0c890']); if (i % 2) parts.push([new THREE.SphereGeometry(1, 6, 4).scale(0.11, 0.015, 0.05).translate(0.1, 0, 0).rotateZ(0.5).rotateY(a + 1.5).translate(x, y, z), '#4f9a2e', '#9ae04c']); } return shape(...parts); }],
  hand: ['lit', () => { const parts = [[limb([[0, 0, 0], [0.01, 0.3, 0], [0, 0.56, 0]], [0.085, 0.052, 0.075], 7), '#140a22', '#5a2f8a'], [new THREE.SphereGeometry(1, 8, 6).scale(0.12, 0.13, 0.055).translate(0, 0.63, 0), '#4a2674', '#6a38a0']]; for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.065, up = 0.25 - abs(i - 1.4) * 0.03; parts.push([limb([[x, 0.7, 0], [x * 1.35, 0.7 + up * 0.55, -0.03], [x * 1.5, 0.7 + up * 0.95, -0.13], [x * 1.4, 0.7 + up, -0.22]], [0.034, 0.028, 0.024, 0.004], 5), '#6a38a0', '#c89aff']); } parts.push([limb([[0.09, 0.6, 0], [0.19, 0.68, -0.05], [0.2, 0.77, -0.13]], [0.036, 0.028, 0.004], 5), '#6a38a0', '#c89aff']); return shape(...parts); }],
  skull: ['glow', () => { const dark = '#1a0a2a'; return shape([new THREE.SphereGeometry(0.36, 14, 10).scale(0.92, 1, 1).translate(0, 0.62, 0), '#7a3fc0', '#e8d0ff'], [new THREE.BoxGeometry(0.36, 0.24, 0.34).translate(0, 0.27, -0.07), '#6a34a8', '#b88af0'], [new THREE.SphereGeometry(0.1, 8, 6).translate(-0.14, 0.6, -0.3), dark], [new THREE.SphereGeometry(0.1, 8, 6).translate(0.14, 0.6, -0.3), dark], [new THREE.ConeGeometry(0.05, 0.12, 4).translate(0, 0.44, -0.36), dark], ...[-0.1, 0, 0.1].map((x) => [new THREE.BoxGeometry(0.025, 0.13, 0.03).translate(x, 0.22, -0.245), dark])).rotateY(Math.PI); }],
  flame: ['light', () => lick(shape([new THREE.LatheGeometry([[0, 0], [0.2, 0.08], [0.26, 0.24], [0.19, 0.5], [0.08, 0.8], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)).reduce((m, q, i, l) => (i ? [...m, l[i - 1].clone().lerp(q, 0.5), q] : [q]), []), 9), '#ff7a18', '#a01c04'], [new THREE.LatheGeometry([[0, 0.02], [0.11, 0.08], [0.14, 0.2], [0.08, 0.42], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 7), '#ffe070', '#ff8a20']))],
  shaft: ['light', () => shape(...[0.5, 0.44, 0.37, 0.29, 0.2, 0.1].map((r) => [new THREE.CylinderGeometry(r, r, 1, 22, 1, true).translate(0, 0.5, 0), '#484848', '#000000']))],
  rod: ['light', () => shape([new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true).translate(0, 0.5, 0), '#ffffff'])],
  hoop: ['light', () => shape([new THREE.TorusGeometry(0.5, 0.0135, 6, 48).rotateX(Math.PI / 2), '#ffffff'])],
  moon: ['glow', () => shape([cut(moonOf(), 0.1), '#8fa4ff', '#ffffff'])],
  slash: ['light', () => shape([cut([...arcOf(1, -1.15, 1.15, 18), ...arcOf(0.93, 1.1, -1.1, 18).map(([x, y]) => [x * (0.84 + 0.16 * abs(y)), y])], 0.01).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), '#ffffff'])],
  rip: ['light', () => shape([cut([...arcOf(1, -1.1, 1.1, 18), ...arcOf(1, 1.1, -1.1, 18).map(([x, y]) => [x - 0.2 * (1 - (y / 0.9) ** 2), y])], 0.01).translate(-0.86, 0, 0), '#ffffff'])],
  drop: ['water', () => shape([new THREE.LatheGeometry([[0, 0], [0.17, 0.06], [0.24, 0.24], [0.16, 0.5], [0.05, 0.82], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 9), '#2a7ae0', '#d8f4ff'])],
  crest: ['water', () => { const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10; p.push(new THREE.Vector2(0.06 + 0.42 * (1 - t) ** 1.5 - max(0, t - 0.6) * 1.1, t)); } const g = new THREE.BufferGeometry(), v = [], n = 7; const at = (i, j) => { const x = (j / n - 0.5) * 1.5, h = 1 - (abs(j / n - 0.5) * 1.5) ** 2 * 0.75; return [x, p[i].y * h, p[i].x]; }; for (let i = 0; i < 10; i++) for (let j = 0; j < n; j++) v.push(...at(i, j), ...at(i, j + 1), ...at(i + 1, j), ...at(i + 1, j), ...at(i, j + 1), ...at(i + 1, j + 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return shape([g, '#1f6fd0', '#f4fcff']); }],
  bubble: ['water', () => shape([new THREE.SphereGeometry(0.5, 14, 10), '#9fc8c0', '#ffffff'])],
  note: ['glow', () => shape([new THREE.SphereGeometry(0.15, 9, 7).scale(1.25, 0.9, 0.5).rotateZ(0.35).translate(-0.08, 0.14, 0), '#ffffff'], [new THREE.BoxGeometry(0.055, 0.76, 0.06).translate(0.09, 0.53, 0), '#ffffff'], [cut([[0.07, 0.92], [0.36, 0.68], [0.34, 0.46], [0.27, 0.6], [0.07, 0.72]], 0.06), '#ffffff'])],
  leaf: ['lit', () => shape([new THREE.SphereGeometry(1, 8, 4).scale(0.16, 0.5, 0.02).translate(0, 0.5, 0), '#4f9a2e', '#b4f060'])],
  petal: ['lit', () => shape(...[0, 1, 2, 3, 4].map((i) => [new THREE.SphereGeometry(1, 7, 4).scale(0.17, 0.05, 0.27).translate(0, 0, 0.3).rotateX(-0.35).rotateY((i * TAU) / 5), '#ff8ac0', '#ffe4f2']), [new THREE.SphereGeometry(0.13, 7, 5).translate(0, 0.05, 0), '#ffd23c'])],
  star: ['glow', () => shape([cut(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.2 : 0.48, a = (i * TAU) / 10 + Math.PI / 2; return [cos(a) * r, sin(a) * r]; }), 0.12), '#ffffff'])],
  heart: ['glow', () => { const h = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * TAU; return [0.03 * 16 * sin(t) ** 3, 0.03 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))]; }); return shape([cut(h, 0.14), '#ff3c84', '#ff9ac8']); }],
  zed: ['glow', () => shape([cut([[-0.3, 0.4], [0.3, 0.4], [0.3, 0.24], [-0.06, -0.24], [0.3, -0.24], [0.3, -0.4], [-0.3, -0.4], [-0.3, -0.24], [0.06, 0.24], [-0.3, 0.24]], 0.1), '#ffffff'])],
  eye: ['glow', () => shape([new THREE.SphereGeometry(0.5, 16, 10).scale(1, 0.56, 0.3), '#d8c0e8', '#ffffff'], [new THREE.SphereGeometry(0.24, 12, 8).scale(1, 1, 0.5).translate(0, 0, -0.08), '#a02ae0', '#d070ff'], [new THREE.SphereGeometry(0.12, 10, 6).scale(0.5, 1.5, 0.5).translate(0, 0, -0.17), '#12041c']).rotateY(Math.PI)],
  void: ['dark', () => shape([new THREE.SphereGeometry(0.5, 20, 14), '#000000'])],
  glob: ['goo', () => shape([new THREE.LatheGeometry([[0, 0], [0.17, 0.06], [0.24, 0.24], [0.16, 0.5], [0.05, 0.82], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 9), '#b0b0b0', '#ffffff'])],
  fizz: ['goo', () => shape([new THREE.SphereGeometry(0.5, 14, 10), '#a0a0a0', '#ffffff'])],
  blade: ['lit', () => shape([cut([[-0.055, 0.28], [0.055, 0.28], [0.075, 0.85], [0, 1], [-0.075, 0.85]], 0.03), '#b8c8dc', '#ffffff'], [new THREE.BoxGeometry(0.34, 0.05, 0.07).translate(0, 0.26, 0), '#d8a83c'], [new THREE.CylinderGeometry(0.03, 0.035, 0.24, 7).translate(0, 0.12, 0), '#5a3a24'])],
  cloud: ['mist', () => shape(...[[0, 0, 0, 1], [0.8, -0.1, 0.2, 0.72], [-0.8, -0.05, -0.1, 0.78], [0.3, 0.1, -0.7, 0.7], [-0.3, 0.05, 0.7, 0.74]].map(([x, y, z, s]) => [new THREE.SphereGeometry(s * 0.5, 10, 7).scale(1, 0.55, 1).translate(x * 0.5, y, z * 0.5), '#8a8f9c', '#ffffff']))],
  hand1: ['glow', () => shape([new THREE.BoxGeometry(0.05, 0.5, 0.02).translate(0, 0.22, 0), '#ffffff'])], // of a clock
};

function materials() {
  const own = { vertexColors: true }, crystal = new THREE.MeshStandardMaterial({ ...own, roughness: 0.15, flatShading: true, emissive: '#2a78b8', emissiveIntensity: 0.55 });
  return {
    lit: new THREE.MeshStandardMaterial({ ...own, roughness: 0.7, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.04 }), gem: crystal, ruby: new THREE.MeshStandardMaterial({ ...own, roughness: 0.12, flatShading: true, emissive: '#a00c20', emissiveIntensity: 0.6 }), glow: flat(new THREE.MeshBasicMaterial({ ...own, side: THREE.DoubleSide }), 1.7), dark: new THREE.MeshBasicMaterial({ color: '#05020c' }),
    light: flat(new THREE.MeshBasicMaterial({ ...own, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 1.9), water: new THREE.MeshStandardMaterial({ ...own, transparent: true, opacity: 0.72, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false, emissive: '#1a5aa0', emissiveIntensity: 0.35 }), goo: new THREE.MeshStandardMaterial({ ...own, transparent: true, opacity: 0.85, roughness: 0.08, emissive: '#ffffff', emissiveIntensity: 0.05 }), mist: new THREE.MeshLambertMaterial({ ...own, transparent: true, opacity: 0.55, depthWrite: false }),
  };
}

/** e: what effects.js has: { pictures, sparks(n, at, how), puff(at, n, speed, size), floor(x, z, y) } */
export function createSpectacle(scene, e) {
  const made = materials(), pieces = {}, d = new THREE.Object3D(), tint = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(), rand = random(31);
  for (const [name, [material, make]] of Object.entries(SHAPES)) {
    const mesh = new THREE.InstancedMesh((shapes[name] ??= make()), made[material], MOST); mesh.frustumCulled = false; mesh.castShadow = false; mesh.visible = false; mesh.count = 0; if (made[material].transparent) mesh.renderOrder = 6; mesh.setColorAt(0, tint.set('#ffffff')); scene.add(mesh); pieces[name] = { mesh, n: 0 };
  }
  const tinted = {}, acts = [], colors = (el) => ELEMENTS[el] ?? ELEMENTS.force, of = (at) => e.floor(at.x, at.z, at.y);
  /** One more of a shape, for this frame only. s: its size, or [wide, tall, deep]. much: how bright it is. */
  function put(name, x, y, z, s, color = '#ffffff', rx = 0, ry = 0, rz = 0, much = 1) {
    const p = pieces[name]; if (p.n >= MOST) return; d.position.set(x, y, z); d.rotation.set(rx, ry, rz, 'YXZ'); if (s.length) d.scale.set(...s); else d.scale.setScalar(s); d.updateMatrix(); p.mesh.setMatrixAt(p.n, d.matrix); tint.set(color); if (much !== 1) tint.multiplyScalar(max(0, much)); p.mesh.setColorAt(p.n++, tint);
  }
  /** A straight piece of light from one spot to another. */
  function beam(a, b, wide, color, much = 1) { const p = pieces.rod; if (p.n >= MOST) return; way.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = way.length() || 0.01; d.position.set(a.x, a.y, a.z); d.quaternion.setFromUnitVectors(up, way.divideScalar(l)); d.scale.set(wide, l, wide); d.updateMatrix(); p.mesh.setMatrixAt(p.n, d.matrix); p.mesh.setColorAt(p.n++, tint.set(color).multiplyScalar(max(0, much))); }
  /** run(t, age): draws it, t from 0 to 1. Returning false ends it. */
  const act = (life, run, delay = 0) => { if (acts.length < 260) acts.push({ life, run, age: -delay }); };
  const pop = (t, life, inn = 0.1, out = 0.22) => { const a = t * life; return min(1, a / inn) * (1 + 0.25 * max(0, 1 - abs(a - inn * 1.3) / inn)) * min(1, (life - a) / out); };
  const few = () => (acts.length > 120 ? 0.4 : acts.length > 60 ? 0.7 : 1); // many at once: each of them makes do with less
  const some = (n) => max(1, Math.round(n * few()));

  /** Something shoots up out of the ground, stands there, and goes. lean: how far it tips outwards from `out`. */
  function sprout(name, at, { tall = 1, wide = tall, life = 0.9, delay = 0, lean = 0, out = rand() * TAU, color, turn = rand() * TAU, sway = 0 } = {}) {
    const y = of(at) - 0.06, seed = rand() * 9; act(life, (t, age) => { const k = pop(t, life), s = sway && sin(age * 9 + seed) * sway; put(name, at.x, y, at.z, [wide * min(1, k * 1.2), tall * k, wide * min(1, k * 1.2)], color, 0, turn, 0); if (lean || s) lastLean(name, lean + s, out); }, delay);
  }
  const leaning = new THREE.Quaternion(), side = new THREE.Vector3();
  function lastLean(name, much, out) { side.set(cos(out), 0, -sin(out)); leaning.setFromAxisAngle(side, much); d.quaternion.premultiply(leaning); d.updateMatrix(); pieces[name].mesh.setMatrixAt(pieces[name].n - 1, d.matrix); }
  const round = (at, r, n, run, turn = rand() * TAU) => { n = some(n); for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU; run({ x: at.x + sin(a) * r, y: at.y, z: at.z + cos(a) * r }, a, i, n); } };
  /** A hoop that grows or shrinks. tip: turned up, as [rx, ry]. */
  function hoop(at, from, to, life, color, { delay = 0, rise = 0, tip, much = 1, wide = 1 } = {}) { act(life, (t) => { const s = from + (to - from) * (1 - (1 - t) ** 2); put('hoop', at.x, at.y + rise * t, at.z, [s * 2, wide * (1.2 + s * 1.5), s * 2], color, tip?.[0] ?? 0, tip?.[1] ?? 0, 0, much * (1 - t) ** 1.2 * min(1, t * 8)); }, delay); }
  function shaft(at, r, tall, life, color, delay = 0, much = 1) { act(life, (t) => { const k = min(1, t * 9) * (1 - t) ** 1.3; put('shaft', at.x, at.y - 0.05, at.z, [r * (0.5 + 0.5 * min(1, t * 6)) * 2 * (0.6 + 0.4 * k), tall, r * 2 * (0.6 + 0.4 * k)], color, 0, 0, 0, k * much); }, delay); }
  /** Things flung out, which fall again. */
  function fling(name, at, n, { speed = 3, rise = 4, size = 0.3, life = 0.9, pull = 11, color, spin = 6, r = 0.2 } = {}) {
    for (let i = 0, m = some(n); i < m; i++) { const a = rand() * TAU, v = speed * (0.5 + rand() * 0.8), u = rise * (0.6 + rand() * 0.7), s = size * (0.6 + rand() * 0.7), q = rand() * TAU, w = (rand() - 0.5) * 2 * spin; act(life * (0.7 + rand() * 0.5), (t, age) => put(name, at.x + sin(a) * (r + v * age), at.y + u * age - (pull * age * age) / 2, at.z + cos(a) * (r + v * age), s * min(1, (1 - t) * 3), color, q + w * age, a, w * age * 0.6)); }
  }
  /** Things that hang in the air and drift up. */
  function drift(name, at, n, { r = 1, size = 0.3, life = 1.2, rise = 1, color, turn = 0, delay = 0, face = false } = {}) {
    for (let i = 0, m = some(n); i < m; i++) { const a = rand() * TAU, q = r * Math.sqrt(rand()), s = size * (0.6 + rand() * 0.7), y = rand() * 0.5, v = rise * (0.6 + rand() * 0.7), w = rand() * TAU; act(life * (0.7 + rand() * 0.5), (t, age) => { const k = a + turn * age; put(name, at.x + sin(k) * q, at.y + y + v * age, at.z + cos(k) * q, s * min(1, t * 6) * min(1, (1 - t) * 4), color, 0, face ? e.yaw() : w + age * 2, face ? sin(age * 5 + w) * 0.3 : 0); }, delay + rand() * 0.2); }
  }
const claw = (at, size, color, n = 3, tip = 0.6) => { const y = e.yaw(); for (let i = 0; i < n; i++) act(0.36, (t) => { const k = min(1, t * 4), o = (i - (n - 1) / 2) * 0.34 * size; for (const [w, c, much] of [[1, color, 1], [0.5, '#ffffff', 0.9]]) put('rip', at.x + cos(y) * o + sin(y) * 0.5, at.y, at.z - sin(y) * o + cos(y) * 0.5, [size * w, size * k * (0.7 + w * 0.3), 1], c, 0, y, tip, (1 - t) ** 1.3 * much); }, i * 0.05); };
  const clock = (at, r, life, color, flat_ = true, speed = 9) => { const y = e.yaw(), x = flat_ ? 0 : Math.PI / 2; act(life, (t, age) => { const k = min(1, t * 7) * min(1, (1 - t) * 4), turn = age * speed; put('hoop', at.x, at.y, at.z, [r * 2 * k, 2.4, r * 2 * k], color, x, y, 0, k); put('hoop', at.x, at.y, at.z, [r * 1.72 * k, 1.6, r * 1.72 * k], color, x, y, 0, k * 0.5);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, sx = sin(a) * r * 0.86 * k, sy = cos(a) * r * 0.86 * k; if (flat_) put('hand1', at.x + sx, at.y, at.z + sy, [0.6 + r * 0.2, r * (i % 3 ? 0.14 : 0.3), 1], color, Math.PI / 2, a, 0, k); else put('hand1', at.x + cos(y) * sx, at.y + sy, at.z - sin(y) * sx, [0.6 + r * 0.2, r * (i % 3 ? 0.14 : 0.3), 1], color, 0, y, -a, k); }
    for (const [l, v] of [[1.5, 1], [1, 0.12]]) if (flat_) put('hand1', at.x, at.y + 0.02, at.z, [0.7 + r * 0.25, r * l, 1], '#ffffff', Math.PI / 2, turn * v, 0, k); else put('hand1', at.x, at.y, at.z, [0.7 + r * 0.25, r * l, 1], '#ffffff', 0, y, -turn * v, k); }); };
  /** Light that jumps from a to b, anew many times a second. */
  function zig(a, b, color, { life = 0.3, wide = 0.09, wild = 0.6, n = 7 } = {}) {
    let last = -1, line = []; act(life, (t, age) => { const beat = floor(age * 24); if (beat !== last) { last = beat; line = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, j = sin(k * Math.PI) * wild; return { x: a.x + (b.x - a.x) * k + (rand() - 0.5) * 2 * j, y: a.y + (b.y - a.y) * k + (rand() - 0.5) * 2 * j, z: a.z + (b.z - a.z) * k + (rand() - 0.5) * 2 * j }; }); } const k = 1 - t * t; for (let i = 0; i < n; i++) { beam(line[i], line[i + 1], wide * 2.4, color, k * 0.45); beam(line[i], line[i + 1], wide * 0.7, '#dfeaff', k); } });
  }
  /** Small shapes that run from a to b. how(k, t): where beside the line. */
  function run(name, a, b, { n = 8, time = 0.22, life = 0.5, size = 0.3, color, high = 0, twist = 0, spin = 4, lit } = {}) {
    n = some(n); const yaw = Math.atan2(a.x - b.x, a.z - b.z), c = cos(yaw), s = sin(yaw); for (let i = 0; i < n; i++) { const k = (i + 1) / n, o = twist * sin(k * 9), u = twist * cos(k * 9) + high * sin(k * Math.PI), x = a.x + (b.x - a.x) * k + c * o, y = a.y + (b.y - a.y) * k + u, z = a.z + (b.z - a.z) * k - s * o; act(life, (t, age) => put(name, x, y, z, size * pop(t, life, 0.06, 0.2), color, lit ? 0 : age * spin, yaw, lit ? 0 : i), k * time); }
  }
  const low = (at) => ({ x: at.x, y: of(at) + 0.08, z: at.z }), higher = (at, h) => ({ x: at.x, y: at.y + h, z: at.z });

  // ---------------------------------------------------------------- What each kind of power does
  /** It lands on somebody, or on a spot. big: 1 for a usual blow. */
  const IMPACT = {
    fire(at, big) { round(at, 0.45 * big, 6, (p, a, i) => sprout('flame', p, { tall: (1.1 + rand() * 0.7) * big, wide: 0.95 * big, life: 0.5 + rand() * 0.25, lean: 0.25, out: a, delay: i * 0.015, sway: 0.1 })); sprout('flame', at, { tall: 2.1 * big, wide: 1.3 * big, life: 0.55, sway: 0.06 }); },
    ice(at, big) { round(at, 0.42 * big, 7, (p, a, i) => sprout('ice', p, { tall: (0.9 + rand() * 0.7) * big, wide: 1.1 * big, life: 0.9 + rand() * 0.3, lean: 0.5, out: a, delay: i * 0.02 })); fling('ice', higher(at, 0.6), 5, { size: 0.28 * big, speed: 3 }); },
    storm(at, big) { const top = { x: at.x + (rand() - 0.5) * 2, y: at.y + 7, z: at.z + (rand() - 0.5) * 2 }; zig(top, at, '#5a8cff', { life: 0.34, wide: 0.08 * big, wild: 0.8, n: 9 }); round(at, 1.3 * big, 4, (p) => zig(higher(at, 0.5), higher(p, 0.1), '#6aa0ff', { life: 0.3, wide: 0.04, wild: 0.3, n: 4 })); },
    stone(at, big) { round(at, 0.5 * big, 6, (p, a, i) => sprout('rock', p, { tall: (0.9 + rand() * 0.6) * big, wide: 1.2 * big, life: 0.9, lean: 0.45, out: a, delay: i * 0.015 })); fling('lump', higher(at, 0.3), 5, { size: 0.3 * big, rise: 5 }); e.puff(low(at), 8, 2.4, 0.26); },
    life(at, big) { round(at, 0.55 * big, 6, (p, a, i) => sprout('vine', p, { tall: (1.3 + rand() * 0.5) * big, wide: 1.5 * big, life: 1.1, lean: -0.38, out: a, delay: i * 0.025 })); fling('leaf', higher(at, 0.7), 8, { size: 0.28, speed: 2, rise: 3, pull: 5, life: 1.1 }); },
    shadow(at, big) { round(at, 0.6 * big, 5, (p, a, i) => sprout('hand', p, { tall: (1.3 + rand() * 0.5) * big, wide: 1.5 * big, life: 0.95, lean: -0.3, out: a, turn: a, delay: i * 0.03, sway: 0.1 })); const y = e.yaw(); act(0.7, (t) => put('skull', at.x, at.y + 1.1 + t * 1.1, at.z, 0.7 * big * min(1, t * 6) * (1 + t * 0.4), '#ffffff', -0.1, y, 0, (1 - t) ** 0.8)); },
    light(at, big) { shaft(at, 0.62 * big, 9, 0.6, '#ffe27a'); round(at, 0.1, 8, (p, a) => beam1(higher(at, 0.9), a, 1.6 * big, '#fff0a0', 0.32)); hoop(low(at), 0.3, 1.5 * big, 0.4, '#ffe27a'); },
    moon(at, big) { const y = e.yaw(); for (const q of [-1, 1]) act(0.42, (t) => { const s = 1.7 * big * (0.5 + 0.5 * min(1, t * 4)), o = (1 - min(1, t * 2.4)) * 1.5 * q; put('moon', at.x + cos(y) * o, at.y + 0.9 + o * 0.4, at.z - sin(y) * o, [s, s, s * 0.4], '#dfe4ff', 0, y, (q > 0 ? 0.5 : 3.6) + t, min(1, (1 - t) * 2.5)); }, q > 0 ? 0 : 0.09); shaft(at, 0.5 * big, 6, 0.6, '#8ea0ff', 0.1, 0.7); drift('star', higher(at, 0.4), 5, { size: 0.16, color: '#dfe6ff', r: 0.8 }); },
    mind(at, big) { const y = e.yaw(); for (let i = 0; i < 4; i++) hoop(higher(at, 1.25), 1.25 * big, 0.1, 0.45, i % 2 ? '#ff9aff' : '#b44aff', { delay: i * 0.07, tip: [Math.PI / 2, y + (i - 1.5) * 0.5], wide: 1.2 }); act(0.75, (t) => put('eye', at.x, at.y + 2.2, at.z, [0.9 * big * min(1, t * 6), 0.9 * big * min(1, t * 6, (1 - t) * 5), 0.9], '#ffffff', 0, y)); },
    water(at, big) { round(at, 0.5 * big, 6, (p, a, i) => { act(0.55, (t) => { const o = 0.3 + t * 0.9 * big, k = sin(min(1, t * 1.15) * Math.PI); put('crest', at.x + sin(a) * o, low(at).y - 0.1, at.z + cos(a) * o, [0.9 * big, 1.25 * big * k, 0.9 * big], '#ffffff', 0, a + Math.PI, 0); }, i * 0.008); }); fling('drop', higher(at, 0.5), 10, { size: 0.26, speed: 2.6, rise: 5.5 }); },
    sound(at, big) { const y = e.yaw(); for (let i = 0; i < 4; i++) hoop(higher(at, 0.9), 0.15, 1.5 * big, 0.42, i % 2 ? '#ffd0f0' : '#ff4ab4', { delay: i * 0.06, tip: [Math.PI / 2, y], wide: 1.5 }); drift('note', higher(at, 0.9), 4, { size: 0.5, color: '#ffc0ea', r: 0.9, rise: 1.6, face: true }); },
    time(at, big) { clock(higher(at, 1), 0.95 * big, 0.8, '#3ce8d8', false, 15); hoop(low(at), 1.5 * big, 0.3, 0.5, '#3ce8d8'); },
    poison(at, big) { fling('glob', higher(at, 0.5), 9, { size: 0.3 * big, color: '#a8f03c', speed: 2.2, rise: 4.5 }); drift('fizz', higher(at, 0.1), 8, { size: 0.34 * big, color: '#b4f04c', r: 0.7, rise: 1.5 }); e.pictures.decal('splat', low(at), 2.3 * big, 1.6, '#4f8a10'); },
    blood(at, big) { claw(higher(at, 1), 1.5 * big, '#ff2444'); fling('glob', higher(at, 0.9), 8, { size: 0.24, color: '#e01432', speed: 3, rise: 3.5 }); e.pictures.decal('splat', low(at), 1.7 * big, 1.4, '#8a0c20'); },
    gravity(at, big) { const c = higher(at, 1); act(0.6, (t) => { const s = 1.25 * big * sin(min(1, t * 1.1) * Math.PI) ** 0.6; put('void', c.x, c.y, c.z, s); put('hoop', c.x, c.y, c.z, [s * 2.4, 5, s * 2.4], '#8a70ff', 0.5, t * 5, 0.3, 1 - t); put('hoop', c.x, c.y, c.z, [s * 1.9, 4, s * 1.9], '#e0d4ff', -0.35, t * 7, 0.2, 1 - t); }); round(c, 1.7 * big, 7, (p, a) => { const o = rand(), h = rand() * 1.4 - 0.5; act(0.42, (t) => { const k = (1 - t) ** 1.4; put('lump', c.x + (p.x - c.x) * k, c.y + h * k, c.z + (p.z - c.z) * k, 0.26 * (0.4 + k) * (0.6 + o), '#a8a0d0', t * 7, a, 0); }); }); },
    gold(at, big) { fling('star', higher(at, 0.8), 9, { size: 0.3 * big, color: '#ffcf3c', speed: 3, rise: 4 }); hoop(higher(at, 0.9), 0.2, 1.2 * big, 0.35, '#ffcf5a', { tip: [Math.PI / 2, e.yaw()] }); },
    rage(at, big) { claw(higher(at, 1), 1.6 * big, '#ff3a1c', 4); sprout('flame', at, { tall: 1.6 * big, wide: 1.2 * big, life: 0.4, color: '#ff5a5a' }); },
    steel(at, big) { const a = rand() * 0.8 + 0.2; claw(higher(at, 1), 1.5 * big, '#dfeaff', 1, a); if (big > 1.05) act(0.3, () => {}, 0), claw(higher(at, 1), 1.5 * big, '#ffffff', 1, -a - 0.4); },
    force(at, big) { const y = e.yaw(); hoop(higher(at, 0.9), 0.2, 1.3 * big, 0.3, '#ffd8a0', { tip: [Math.PI / 2, y], wide: 2 }); fling('lump', higher(at, 0.2), 4, { size: 0.2 * big }); },
  };
  /** A ray that lies flat or stands out from a spot. */
  function beam1(c, a, l, color, life) { act(life, (t) => { const q = min(1, t * 4) * l, k = (1 - t) ** 1.2, h = sin(a * 3) * 0.35; beam({ x: c.x + sin(a) * q * 0.25, y: c.y + h * q * 0.25, z: c.z + cos(a) * q * 0.25 }, { x: c.x + sin(a) * q, y: c.y + h * q, z: c.z + cos(a) * q }, 0.09 * k, color, k); }); }
  /** Out from the middle, ring by ring: run(spot, angle, delay, how far out from 0 to 1). */
  const outwards = (at, r, run, { gap = 1.15, from = 0.35, speed = 15 } = {}) => { const rings = max(1, min(4, Math.round(r / 2.2))); for (let j = 0; j < rings; j++) { const q = r * (rings === 1 ? 0.68 : from + ((0.92 - from) * j) / (rings - 1)); round(at, q, min(20, (q * TAU) / gap), (p, a) => run(p, a, q / speed + rand() * 0.03, q / r)); } };
  const NOVA = {
    fire(at, r) { outwards(at, r, (p, a, t, k) => sprout('flame', p, { tall: 1.3 + rand() + k * 0.5, wide: 1.2, life: 0.55, delay: t, lean: 0.3, out: a, sway: 0.1 }), { gap: 1.3 }); },
    ice(at, r) { e.pictures.decal('frost', at, r * 2.1, 2.2, '#bfeaff'); outwards(at, r, (p, a, t, k) => sprout('ice', p, { tall: 0.8 + k * 1.1 + rand() * 0.6, wide: 1.25 + k * 0.5, life: 1.15, delay: t, lean: 0.45, out: a }), { gap: 1.1 }); },
    storm(at, r) { round(at, r * 0.9, 7, (p, a, i) => act(0.01, () => zig(higher(at, 1.2), higher(p, 0.15), '#5a8cff', { life: 0.36, wide: 0.05, wild: 0.7 }), i * 0.03)); round(at, r * 0.6, 4, (p, a, i) => act(0.01, () => zig(higher(p, 8), p, '#7aa4ff', { life: 0.3, wide: 0.08, wild: 0.9, n: 9 }), 0.05 + i * 0.07)); },
    stone(at, r) { outwards(at, r, (p, a, t, k) => sprout('rock', p, { tall: 0.8 + k * 0.9 + rand() * 0.5, wide: 1.5, life: 1, delay: t, lean: 0.4, out: a }), { gap: 1.35 }); fling('lump', higher(at, 0.3), 10, { size: 0.4, speed: r * 0.9, rise: 6 }); },
    life(at, r) { e.pictures.decal('roots', at, r * 2, 2.2, '#5aa838'); outwards(at, r, (p, a, t) => sprout('vine', p, { tall: 1.3 + rand() * 0.9, wide: 1.9, life: 1.4, delay: t, lean: -0.3, out: a }), { gap: 1.5 }); round(at, r * 0.5, 6, (p) => sprout('petal', p, { tall: 1.1, wide: 1.1, life: 1.5, delay: 0.2 + rand() * 0.2 })); },
    shadow(at, r) { e.pictures.decal('dark', at, r * 2.2, 1.6, '#1a0a2c', true); outwards(at, r, (p, a, t) => sprout('hand', p, { tall: 1.5 + rand() * 0.9, wide: 1.9, life: 1.2, delay: t, lean: -0.25, out: a, turn: a, sway: 0.12 }), { gap: 1.6 }); },
    light(at, r) { e.pictures.decal('sun', at, r * 2.2, 1.1, '#ffdf70'); shaft(at, min(2.2, r * 0.3), 14, 0.8, '#ffe68a'); round(at, r * 0.72, 8, (p, a, i) => shaft(p, 0.34, 7, 0.55, '#ffdf70', 0.08 + i * 0.025)); round(at, 1, 14, (p, a) => beam1(higher(at, 1), a, r, '#fff2b0', 0.42)); },
    moon(at, r) { e.pictures.decal('moons', at, r * 2, 1.8, '#a8b6ff'); const y = e.yaw(); act(1, (t) => { const s = min(1.7, r * 0.34) * min(1, t * 6) * min(1, (1 - t) * 4); put('moon', at.x, at.y + 2.2 + t * 0.3, at.z, [s, s, s * 0.35], '#eef1ff', 0, y, 0.5 + t * 0.4); }); round(at, r * 0.65, 7, (p, a, i) => shaft(p, 0.4, 5, 0.9, '#8ea0ff', i * 0.05, 0.75)); drift('star', at, 10, { r: r * 0.8, size: 0.2, color: '#dfe6ff', rise: 1.6 }); },
    mind(at, r) { e.pictures.decal('spiral', at, r * 2.1, 1.3, '#c45cff', false, 3); const y = e.yaw(); for (let i = 0; i < 5; i++) hoop(higher(at, 0.2), r, r * 0.12, 0.7, i % 2 ? '#ff9aff' : '#a044ff', { delay: i * 0.1, rise: 2.4, wide: 1.1 }); act(1, (t) => { const s = 1.3 * min(1, t * 7); put('eye', at.x, at.y + 2.6, at.z, [s, s * min(1, (1 - t) * 6), s], '#ffffff', 0, y); }); },
    water(at, r) { e.pictures.decal('whirl', at, r * 2, 1, '#8fd4ff', false, 5); for (const j of [0, 1]) { const n = some(max(8, min(18, r * 2.4))); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + j * 0.2, w = (r * TAU * 0.8) / n; act(0.75, (t) => { const o = r * (0.12 + 0.86 * (1 - (1 - t) ** 1.7)), k = sin(min(1, t * 1.1 + 0.06) * Math.PI); const s = w * (0.25 + 0.75 * (o / r)) * 1.15; put('crest', at.x + sin(a) * o, at.y - 0.15, at.z + cos(a) * o, [s, (1.1 + min(1.5, r * 0.16)) * k * (1 - j * 0.35), max(0.8, s * 0.7)], '#ffffff', 0, a + Math.PI); }, j * 0.16); } } fling('drop', higher(at, 0.4), 16, { size: 0.3, speed: r * 0.8, rise: 6.5 }); },
    sound(at, r) { for (let i = 0; i < 6; i++) hoop(higher(at, 0.25 + i * 0.42), 0.3, r * (1 - i * 0.09), 0.5, i % 2 ? '#ffc8ec' : '#ff3cae', { delay: (i % 3) * 0.1, wide: 0.9 }); drift('note', higher(at, 0.6), 9, { size: 0.7, color: '#ffb4e6', r: r * 0.7, rise: 2.2, face: true }); },
    time(at, r) { clock(higher(at, 0.12), r * 0.95, 1.25, '#3ce8d8', true, 10); for (let i = 0; i < 3; i++) hoop(higher(at, 0.3), r, r * 0.2, 0.7, '#8afff0', { delay: i * 0.14, rise: 1.5 }); },
    poison(at, r) { e.pictures.decal('splat', at, r * 2.2, 2.2, '#4f8a10'); fling('glob', higher(at, 0.5), 16, { size: 0.42, color: '#a8f03c', speed: r * 0.9, rise: 5 }); drift('fizz', at, 14, { size: 0.5, color: '#b4f04c', r: r * 0.85, rise: 1.5, life: 1.4 }); },
    blood(at, r) { e.pictures.decal('splat', at, r * 2.2, 2, '#6a0a18'); outwards(at, r, (p, a, t) => sprout('shard', p, { tall: 1.1 + rand() * 0.8, wide: 1.2, life: 0.9, delay: t, lean: 0.4, out: a }), { gap: 1.3 }); fling('glob', higher(at, 0.5), 12, { size: 0.35, color: '#e01432', speed: r * 0.8, rise: 5 }); },
    gravity(at, r) { e.pictures.decal('whirl', at, r * 2.2, 1.3, '#6a50ff', false, -6); const c = higher(at, 1.7), s0 = min(3.2, 0.7 + r * 0.24); act(1, (t) => { const s = s0 * sin(min(1, t * 1.08) * Math.PI) ** 0.5; put('void', c.x, c.y, c.z, s); for (let i = 0; i < 3; i++) put('hoop', c.x, c.y, c.z, [s * (1.7 + i * 0.5), 6, s * (1.7 + i * 0.5)], i % 2 ? '#e8deff' : '#7a5cff', 0.35 - i * 0.12, t * 6, 0.25, 1.1 - t); }); round(at, r * 0.75, 12, (p, a) => { const s = 0.2 + rand() * 0.25, h = 1 + rand() * 1.8, w = rand() * 4, v = rand() * 0.25; act(1.1, (t) => { const k = t < 0.72 ? 1 - (1 - t / 0.72) ** 3 : max(0, 1 - ((t - 0.72) / 0.28) ** 2); put('lump', p.x, at.y + h * k, p.z, s * min(1, t * 8, (1 - t) * 9), '#b8b0d8', w + t * 3, a, t * 2); }, v); }); },
    gold(at, r) { e.pictures.decal('rune', at, r * 2, 1.3, '#ffc83c', false, 1); fling('star', higher(at, 0.6), 14, { size: 0.36, color: '#ffcf3c', speed: r * 0.9, rise: 5 }); shaft(at, min(1.4, r * 0.25), 6, 0.5, '#ffd05a', 0, 0.7); },
    rage(at, r) { outwards(at, r, (p, a, t) => sprout('flame', p, { tall: 1 + rand() * 0.8, wide: 1, life: 0.4, delay: t, lean: 0.5, out: a, color: '#ff4a4a' }), { gap: 1.7 }); for (let i = 0; i < 2; i++) hoop(higher(at, 0.4 + i * 0.8), 0.4, r, 0.36, '#ff4a30', { delay: i * 0.07, wide: 2 }); },
    steel(at, r) { for (let i = 0; i < 6; i++) act(0.34, (t) => { const s = r * (0.55 + 0.45 * min(1, t * 3)); put('slash', at.x, at.y + 0.6 + (i % 3) * 0.35, at.z, [s, 1, s], '#dfeaff', 0, (i / 6) * TAU + t * 3.4, 0, (1 - t) ** 1.4); }, (i % 3) * 0.05); },
    force(at, r) { outwards(at, r, (p, a, t) => sprout('rock', p, { tall: 0.5 + rand() * 0.5, wide: 1.1, life: 0.6, delay: t, lean: 0.6, out: a }), { gap: 1.9 }); hoop(higher(at, 0.3), 0.4, r, 0.35, '#ffd8a0', { wide: 2.5 }); },
  };
  NOVA.web = () => {}; IMPACT.web = () => {};

  // What stays: [shape, how many for its size, { tall, wide, lean, sway, rise }], the picture under it, and how fast that turns
  const FIELD = {
    fire: [['flame', 2.6, { tall: 1.5, wide: 1.25, sway: 0.16 }]], ice: [['ice', 1.9, { tall: 0.85, wide: 1.2, lean: 0.35 }], 'frost', '#bfeaff'], life: [['vine', 1.3, { tall: 1, wide: 1.5, sway: 0.08 }, 'petal', 0.9], 'roots', '#5aa838'], shadow: [['hand', 1.5, { tall: 1.5, wide: 1.8, sway: 0.2 }], 'dark', '#1a0a2c'],
    poison: [['fizz', 2.6, { size: 0.5, rise: 1.5, color: '#b4f04c' }], 'splat', '#4f8a10'], water: [['drop', 2, { size: 0.34, rise: 2.2 }], 'whirl', '#8fd4ff', 2.4], moon: [['star', 1.8, { size: 0.2, rise: 1, color: '#e4e9ff' }], 'moons', '#a8b6ff', 0.25], light: [['star', 1.6, { size: 0.2, rise: 1.6, color: '#fff0a0' }], 'sun', '#ffdf70', 0.3],
    time: [[], null], mind: [['eye', 0.9, { size: 0.5, rise: 0.8, face: true }], 'spiral', '#c45cff', 1.4], sound: [['note', 1.3, { size: 0.55, rise: 1.5, color: '#ffb4e6', face: true }], null], stone: [['rock', 1.1, { tall: 0.6, wide: 1.2, lean: 0.3 }], 'whirl', '#a88a58', 1], gold: [['star', 1.4, { size: 0.28, rise: 1.4, color: '#ffcf3c' }], 'rune', '#ffc83c', 0.5],
    gravity: [[], 'whirl', '#6a50ff', -2.6], blood: [['glob', 1.6, { size: 0.3, rise: 1.4, color: '#e01432' }], 'splat', '#6a0a18'], steel: [[], null], rage: [['flame', 1.6, { tall: 0.9, wide: 0.9, sway: 0.2, color: '#ff5a4a' }], null], storm: [[], 'whirl', '#7aa4ff', 4], force: [[], null], web: [[], null],
  };
  /** f: a field as in powers.js, which moves with whoever it follows. It goes on for as long as f.left says. */
  function field(f) {
    const [[name, per, how = {}, other, rare], under, color, turn = 0] = FIELD[f.el] ?? [[]], r = f.len ? 1 : f.r, spots = f.spots, go = (x, z) => ({ x, y: e.floor(x, z, f.y), z }), moving = !!f.who, n = name ? some(spots ? spots.length * 3 : min(26, per * r * (r > 4 ? 1.1 : 1.5))) : 0, all = [];
    for (let i = 0; i < n; i++) { const s = spots?.[i % spots.length], a = i * 2.4, q = s ? 0 : r * Math.sqrt((i + 0.5) / n) * 0.92, off = s ? [(rand() - 0.5) * 1.3, (rand() - 0.5) * 0.7] : [sin(a) * q, cos(a) * q]; all.push({ x: off[0], z: off[1], s, a, w: rand() * TAU, k: 0.65 + rand() * 0.6, name: other && i % 3 === 0 ? other : name, at: moving ? null : go((s?.x ?? f.x) + off[0], (s?.z ?? f.z) + off[1]) }); }
    if (under && !spots && !moving) e.pictures.decal(under, { x: f.x, y: f.y, z: f.z }, r * 2.05, f.time, color, under === 'dark', turn);
    const shine = { light: ['#ffe68a', 1], moon: ['#8ea0ff', 0.8] }[f.el], roof = f.rain && ({ storm: '#4a5068', ice: '#c8d8e8', water: '#6a84a0', poison: '#7a9a3a', stone: '#8a7a68' }[f.el]), hours = f.el === 'time' && !spots;
    act(f.time + 1, (t, age) => {
      if (f.left <= 0) return false; const on = min(1, age * 3.5, f.left * 3);
      if (!f.rain) for (const q of all) { const x = q.at?.x ?? f.x + q.x, z = q.at?.z ?? f.z + q.z, y = q.at?.y ?? f.y;
        if (how.rise) { const c = (age * 0.55 + q.w) % 1, s = how.size * q.k * min(1, c * 6, (1 - c) * 5) * on; put(q.name, x + sin(age + q.w) * 0.12, y + c * how.rise, z + cos(age + q.w) * 0.12, how.face ? [s, s, s] : s, how.color, 0, how.face ? e.yaw() : q.w + age, 0); } else {
          const s = on * q.k, beat = name === 'flame' ? 0.75 + 0.3 * sin(age * 11 + q.w * 5) : q.name === 'hand' ? 0.55 + 0.45 * sin(age * 1.7 + q.w) : 1; if (q.name === 'petal') { put('petal', x, y + 0.08 * s, z, 0.7 * s, undefined, 0, q.w); continue; } put(q.name, x, y - 0.05, z, [how.wide * s, how.tall * s * beat, how.wide * s], how.color, 0, q.w); lastLean(q.name, (how.lean ?? 0) + sin(age * 3.2 + q.w) * (how.sway ?? 0), q.a); } }
      if (shine && !f.rain) put('shaft', f.x, f.y - 0.05, f.z, [r * 2, 7, r * 2], shine[0], 0, 0, 0, on * (0.16 + 0.03 * sin(age * 3)) * shine[1]);
      if (roof) for (let i = 0; i < 9; i++) { const a = i * 2.4 + age * 0.12, q = r * Math.sqrt(i / 9) * 0.9, s = (1.9 + (i % 3) * 0.5) * on * min(1.7, r / 4.2); put('cloud', f.x + sin(a) * q, f.y + 8.5 + sin(age + i) * 0.15, f.z + cos(a) * q, [s, s * 0.8, s], roof, 0, i); }
      if (hours && f.hands !== floor(age / 1.1)) { f.hands = floor(age / 1.1); clock({ x: f.x, y: f.y + 0.1, z: f.z }, r * 0.92, 1.5, '#3ce8d8', true, 1.6); }
      if (f.el === 'sound' && f.beats !== floor(age / 0.4)) { f.beats = floor(age / 0.4); hoop({ x: f.x, y: f.y + 0.4, z: f.z }, 0.2, r, 0.7, '#ff5cc0', { wide: 1.6 }); }
      if (f.el === 'gravity' && !moving) { const s = (0.9 + r * 0.16) * on * (1 + sin(age * 6) * 0.04), y = f.y + 1.5; put('void', f.x, y, f.z, s); for (let i = 0; i < 3; i++) put('hoop', f.x, y, f.z, [s * (1.7 + i * 0.5), 6, s * (1.7 + i * 0.5)], i % 2 ? '#e8deff' : '#7a5cff', 0.35 - i * 0.12, age * 2, 0.22, on * 0.9); for (let i = 0; i < 8; i++) { const c = (age * 0.7 + i / 8) % 1, q = r * (1 - c), a = i * 2.4 + age * 3; put('lump', f.x + sin(a) * q, f.y + 0.3 + c * 1.2, f.z + cos(a) * q, 0.3 * on * min(1, (1 - c) * 2.5), '#b8b0d8', age * 3 + i, a, 0); } }
      if (f.el === 'steel' && !f.rain && !spots) for (let i = 0; i < 6; i++) { const a = age * 7 + (i / 6) * TAU; put('blade', f.x + sin(a) * r * 0.72, f.y + 0.9, f.z + cos(a) * r * 0.72, 1.1 * on, undefined, Math.PI / 2, a + Math.PI / 2, 0); }
      if (f.el === 'storm' && !f.rain && Math.random() < 0.12) { const a = rand() * TAU, q = r * 0.8; zig({ x: f.x, y: f.y + 1, z: f.z }, { x: f.x + sin(a) * q, y: f.y + 0.2, z: f.z + cos(a) * q }, '#7aa4ff', { life: 0.16, wide: 0.04, wild: 0.3, n: 5 }); }
    });
  }
  /** One of many that come down. */
  const FALL = {
    fire(at) { act(0.2, (t) => { const h = 9 * (1 - t), x = at.x - h * 0.35; put('lump', x, at.y + h, at.z, 0.7, '#ff9a5a', t * 9, 0, 0); for (let i = 0; i < 3; i++) put('flame', x - i * 0.25, at.y + h + i * 0.5, at.z, [1.3, 1.7, 1.3], undefined, 0, i, 0.3); }); act(0.01, () => IMPACT.fire(at, 0.8), 0.18); },
    ice(at) { act(0.16, (t) => put('ice', at.x - (1 - t), at.y + 8 * (1 - t) + 1, at.z, [1, 1.5, 1], undefined, Math.PI, 0, 0)); act(0.01, () => { sprout('ice', at, { tall: 0.8, wide: 1, life: 0.5, lean: 0.3 }); fling('ice', higher(at, 0.3), 3, { size: 0.25 }); }, 0.15); },
    light(at) { shaft(at, 0.5, 11, 0.42, '#ffe27a'); }, moon(at) { shaft(at, 0.5, 9, 0.5, '#8ea0ff'); },
    steel(at) { act(0.14, (t) => put('blade', at.x, at.y + 8 * (1 - t) + 0.9, at.z, 1.1, undefined, Math.PI, at.x, 0)); act(0.6, (t) => put('blade', at.x, at.y + 0.85, at.z, 1.1 * min(1, (1 - t) * 4), undefined, Math.PI - 0.15, at.x, 0.1), 0.14); },
    stone(at) { act(0.18, (t) => put('lump', at.x, at.y + 9 * (1 - t), at.z, 1.1, undefined, t * 5, at.x, 0)); act(0.01, () => { fling('lump', higher(at, 0.2), 4, { size: 0.35 }); e.puff(low(at), 4, 2, 0.25); }, 0.17); },
    water(at) { act(0.16, (t) => put('drop', at.x, at.y + 8 * (1 - t), at.z, [0.8, 1.2, 0.8])); act(0.01, () => fling('drop', higher(at, 0.2), 4, { size: 0.24 }), 0.15); },
    poison(at) { act(0.16, (t) => put('glob', at.x, at.y + 8 * (1 - t), at.z, [0.8, 1.2, 0.8], '#a8f03c')); act(0.01, () => drift('fizz', at, 3, { size: 0.35, color: '#b4f04c', r: 0.5 }), 0.15); },
  };
  const none = () => false; let calm = 0;

  // From one to another. a, b: the spots. They have the height of a chest.
  const LINE = {
    storm: (a, b, m) => { zig(a, b, '#4a80ff', { life: 0.36, wide: 0.1 * m, wild: 0.55, n: 8 }); zig(a, b, '#8ab0ff', { life: 0.24, wide: 0.04, wild: 0.9, n: 9 }); },
    light: (a, b, m) => ray(a, b, '#ffdf6a', 0.18 * m), moon: (a, b, m) => ray(a, b, '#93a5ff', 0.18 * m), ice: (a, b) => run('ice', a, b, { n: 9, size: 0.5, life: 0.4, time: 0.12, twist: 0.08, spin: 2 }), fire: (a, b) => run('flame', a, b, { n: 9, size: 0.85, life: 0.28, time: 0.14, twist: 0.1, lit: true }),
    life: (a, b) => { run('leaf', a, b, { n: 12, size: 0.42, life: 0.55, time: 0.16, twist: 0.2 }); rope(a, b, '#4f9a2e', 0.16); }, shadow: (a, b) => { for (const q of [0, 2.1, 4.2]) curl(a, b, q % 4 ? '#8a3ce8' : '#4a1890', q, 0.22); run('skull', a, b, { n: 2, size: 0.5, life: 0.25, time: 0.16, lit: true }); }, mind: (a, b) => { curl(a, b, '#ff8aff', 0, 0.28); curl(a, b, '#a040ff', Math.PI, 0.28); },
    water: (a, b) => run('drop', a, b, { n: 16, size: 0.5, life: 0.3, time: 0.16, high: 0.5, twist: 0.06 }), sound: (a, b) => { const yaw = Math.atan2(a.x - b.x, a.z - b.z); for (let i = 1; i < 7; i++) { const k = i / 7; hoop({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }, 0.15, 0.3 + k * 0.5, 0.28, i % 2 ? '#ffc8ec' : '#ff3cae', { delay: k * 0.14, tip: [Math.PI / 2, yaw], wide: 2 }); } },
    time: (a, b) => { const yaw = Math.atan2(a.x - b.x, a.z - b.z); for (let i = 1; i < 6; i++) { const k = i / 6, p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; hoop(p, 0.45, 0.45, 0.35, '#3ce8d8', { delay: k * 0.12, tip: [Math.PI / 2, yaw], wide: 1.6 }); } rope(a, b, '#b4fff6', 0.05, true); },
    poison: (a, b) => run('glob', a, b, { n: 12, size: 0.42, life: 0.32, time: 0.16, high: 0.35, color: '#a8f03c', twist: 0.08 }), blood: (a, b) => { curl(a, b, '#ff1c3c', 0, 0.14); curl(a, b, '#a00820', 3, 0.14); }, gravity: (a, b) => { curl(a, b, '#7a5cff', 0, 0.34); run('lump', a, b, { n: 6, size: 0.3, life: 0.4, time: 0.14, color: '#b8b0d8', twist: 0.3 }); },
    gold: (a, b) => run('star', a, b, { n: 9, size: 0.34, life: 0.35, time: 0.14, color: '#ffcf3c', twist: 0.1 }), steel: (a, b) => { const yaw = Math.atan2(a.x - b.x, a.z - b.z); act(0.16, (t) => put('blade', a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, 0.9, undefined, -Math.PI / 2, yaw, t * 20)); rope(a, b, '#dfeaff', 0.04, true); },
    rage: (a, b) => run('flame', a, b, { n: 7, size: 0.6, life: 0.25, time: 0.12, color: '#ff4a4a', lit: true }), force: (a, b) => rope(a, b, '#ffd8a0', 0.1, true), stone: (a, b) => run('lump', a, b, { n: 8, size: 0.35, life: 0.35, time: 0.14, twist: 0.1 }),
  };
  function ray(a, b, color, wide) { act(0.4, (t) => { const k = min(1, t * 8) * (1 - t) ** 1.2; beam(a, b, wide * 2.4 * k, color, k * 0.55); beam(a, b, wide * k, '#ffffff', k * 1.3); }); }
  function rope(a, b, color, wide, thin) { act(0.3, (t) => beam(a, b, wide * (1 - t), color, 1 - (thin ? t : 0))); }
  function curl(a, b, color, from, wide) { const n = 14, yaw = Math.atan2(a.x - b.x, a.z - b.z), p = (i, age) => { const k = i / n, w = from + k * 11 - age * 16, o = sin(w) * wide * sin(k * Math.PI), u = cos(w) * wide * sin(k * Math.PI); return { x: a.x + (b.x - a.x) * k + cos(yaw) * o, y: a.y + (b.y - a.y) * k + u, z: a.z + (b.z - a.z) * k - sin(yaw) * o }; }; act(0.4, (t, age) => { const m = min(n, floor(t * n * 3) + 1), k = (1 - t) ** 0.8; let q = p(0, age); for (let i = 1; i <= m; i++) { const s = p(i, age); beam(q, s, 0.1 * k, color, 1.2 * k); q = s; } }); }

  // Straight ahead: a breath, a wave, a row of spikes. o: how far along, k: 0 to 1
  const AHEAD = {
    fire: (p, a, k) => sprout('flame', p, { tall: 1 + k * 1.3, wide: 1 + k * 0.7, life: 0.42, lean: 0.55, out: a, sway: 0.1 }), ice: (p, a, k) => sprout('ice', p, { tall: 0.8 + k * 1.1, wide: 1.2 + k * 0.5, life: 1, lean: 0.35, out: a }), stone: (p, a, k) => sprout('rock', p, { tall: 0.9 + k * 0.9, wide: 1.5, life: 1, lean: 0.35, out: a }), life: (p, a, k) => sprout('vine', p, { tall: 1.1 + k * 0.7, wide: 1.7, life: 1.1, lean: 0.3, out: a }), shadow: (p, a) => sprout('hand', p, { tall: 1.6, wide: 1.8, life: 0.9, lean: 0.25, out: a, turn: a + Math.PI, sway: 0.1 }),
    water: (p, a, k) => act(0.5, (t) => put('crest', p.x + sin(a) * t, of(p) - 0.15, p.z + cos(a) * t, [1.5, (1.2 + k * 0.7) * sin(min(1, t + 0.1) * Math.PI), 1.2], '#ffffff', 0, a + Math.PI)), light: (p) => shaft({ ...p, y: of(p) }, 0.45, 6, 0.4, '#ffe27a'), moon: (p) => shaft({ ...p, y: of(p) }, 0.45, 5, 0.5, '#8ea0ff'), sound: (p, a, k) => hoop(higher(p, 0.9), 0.3, 0.5 + k * 1.5, 0.34, '#ff5cc0', { tip: [Math.PI / 2, a], wide: 2 }), storm: (p, a, k) => hoop(higher(p, 0.8), 0.3, 0.5 + k * 1.3, 0.34, '#a8c4ff', { tip: [Math.PI / 2 + 0.2, a], wide: 1.3, rise: 0.3 }),
    poison: (p) => drift('fizz', { ...p, y: of(p) + 0.3 }, 2, { size: 0.5, color: '#b4f04c', r: 0.6, life: 0.9 }), blood: (p, a) => sprout('shard', p, { tall: 1.2, wide: 1, life: 0.6, lean: 0.5, out: a }), gravity: (p, a) => sprout('rock', p, { tall: 1, wide: 1.2, life: 0.6, color: '#a8a0d8' }), rage: (p, a) => sprout('flame', p, { tall: 1, wide: 1, life: 0.35, lean: 0.6, out: a, color: '#ff4a4a' }), force: (p, a) => sprout('rock', p, { tall: 0.7, wide: 1.1, life: 0.5, lean: 0.6, out: a }), gold: (p) => drift('star', { ...p, y: of(p) + 0.4 }, 2, { size: 0.3, color: '#ffcf3c', r: 0.5, life: 0.6 }), time: (p, a) => hoop(higher(p, 0.9), 0.7, 0.7, 0.34, '#3ce8d8', { tip: [Math.PI / 2, a], wide: 1.6 }), mind: (p, a, k) => hoop(higher(p, 0.9), 0.5 + k, 0.2, 0.4, '#d070ff', { tip: [Math.PI / 2, a], wide: 1.6 }),
  };
  // What rises round somebody who makes themselves stronger, safer or whole
  const AURA = { fire: ['flame', 0.55], ice: ['ice', 0.5], stone: ['lump', 0.34], life: ['leaf', 0.42], moon: ['moon', 0.34, '#dfe4ff'], light: ['star', 0.3, '#ffe68a'], gold: ['star', 0.3, '#ffcf3c'], shadow: ['skull', 0.3], mind: ['eye', 0.34], water: ['bubble', 0.4], sound: ['note', 0.5, '#ffb4e6'], time: null, poison: ['fizz', 0.34, '#b4f04c'], blood: ['glob', 0.34, '#e01432'], gravity: ['lump', 0.34, '#b8b0d8'], rage: ['flame', 0.5, '#ff4a4a'], storm: null, web: null };

  const api = {
    /** Whether an element has a look of its own here. */
    knows: (el) => !!NOVA[el],
    impact(at, el, big = 1) { (IMPACT[el] ?? IMPACT.force)(at, big); }, nova(at, r, el) { (NOVA[el] ?? NOVA.force)({ x: at.x, y: of(at) + 0.02, z: at.z }, r); }, field,
    fall(at, el) { const f = FALL[el]; if (f) f(at); return !!f; }, line(a, b, el, much = 1) { const l = LINE[el]; if (l) l(a, b, much); return !!l; },
    /** yaw: which way it goes. o: metres ahead. k: how far along, 0 to 1. */
    ahead(p, yaw, el, k) { AHEAD[el]?.(p, yaw + Math.PI, k); },
    /** One wide cut in front of somebody. */
    sweep(at, yaw, r, color) { for (const i of [0, 1]) act(0.3, (t) => put('slash', at.x, at.y + 0.85 + i * 0.25, at.z, [r * min(1, 0.5 + t * 3), 1, r * min(1, 0.5 + t * 3)], i ? '#ffffff' : color, 0, yaw, i ? 0.12 : -0.1, (1 - t) ** 1.4), i * 0.04); },
    /** who: whoever it goes round, who may walk on. */
    aura(who, el) {
      if (el === 'time') { act(0.9, (t) => put('hoop', who.x, who.y + 0.1 + t * 1.7, who.z, [1.5, 2.5, 1.5], '#3ce8d8', 0.15, 0, 0, (1 - t) * min(1, t * 6))); clock({ x: who.x, y: who.y + 0.1, z: who.z }, 1.1, 0.9, '#3ce8d8', true, 14); return; }
      if (el === 'storm') { for (let i = 0; i < 5; i++) act(0.01, () => { const a = rand() * TAU, b = a + 2; zig({ x: who.x + sin(a) * 0.6, y: who.y + 0.1, z: who.z + cos(a) * 0.6 }, { x: who.x + sin(b) * 0.5, y: who.y + 1.8, z: who.z + cos(b) * 0.5 }, '#6a9cff', { life: 0.2, wide: 0.04, wild: 0.25, n: 5 }); }, i * 0.11); return; }
      if (!AURA[el]) return; const [name, size, color] = AURA[el], n = some(7), face = ['moon', 'star', 'eye', 'note', 'skull'].includes(name); for (let i = 0; i < n; i++) act(0.95, (t, age) => { const a = (i / n) * TAU + age * 6, r = 0.85 - t * 0.25, s = size * min(1, t * 6, (1 - t) * 4); put(name, who.x + sin(a) * r, who.y + 0.15 + t * 1.8, who.z + cos(a) * r, s, color, 0, face ? e.yaw() : a, face ? 0 : age * 3); }, i * 0.02);
    },
    /** The strongest of a path: the sky answers first. */
    grand(at, r, el) { const [a, b] = colors(el), c = { x: at.x, y: of(at), z: at.z }; shaft(c, min(2.6, r * 0.34), 24, 0.9, a, 0, 0.4); shaft(c, min(0.9, r * 0.12), 26, 0.6, b, 0, 0.5); for (let i = 0; i < 3; i++) hoop(higher(c, 0.3), 0.5, r * 1.25, 0.6, i % 2 ? b : a, { delay: i * 0.13, wide: 3, rise: 0.5 }); },
    /** What a foe suffers from, for this frame. f.fx: as in foes.js. */
    suffers(f, time) {
      const { fx } = f, r = f.r * 1.15, top = f.y + f.tall + 0.12, y = e.yaw();
      if (fx.charm > 0) for (let i = 0; i < 3; i++) { const c = (time * 0.7 + i / 3) % 1; put('heart', f.x + sin(i * 2.1 + time) * 0.4, top - 0.35 + c * 0.5, f.z + cos(i * 2.1 + time) * 0.4, 0.34 * min(1, c * 5, (1 - c) * 4), undefined, 0, y); }
      else if (fx.sleep > 0) for (let i = 0; i < 3; i++) { const c = (time * 0.45 + i / 3) % 1; put('zed', f.x + cos(y) * (0.3 + c * 0.6), top - 0.15 + c * 0.45, f.z - sin(y) * (0.3 + c * 0.6), (0.2 + c * 0.3) * min(1, c * 5, (1 - c) * 4), '#b8c8ff', 0, y, sin(c * 6) * 0.2); }
      else if (fx.stun > 0.15 && f.heldEl !== 'ice') for (let i = 0; i < 4; i++) { const a = time * 4.5 + (i / 4) * TAU; put('star', f.x + sin(a) * (r * 0.5 + 0.22), top - 0.05 + sin(a * 2) * 0.05, f.z + cos(a) * (r * 0.5 + 0.22), 0.24, '#ffe05a', 0, a); }
      const stuck = max(fx.root ?? 0, f.heldEl === 'ice' || f.heldEl === 'time' || f.heldEl === 'stone' ? fx.stun ?? 0 : 0); if (!(stuck > 0.05) || f.heldEl === 'web') return; const on = min(1, stuck * 5), seed = f.r * 50;
      if (f.heldEl === 'ice') for (let i = 0; i < 7; i++) { const a = i * 0.9 + seed; put('ice', f.x + sin(a) * r * 0.75, f.y - 0.05, f.z + cos(a) * r * 0.75, [r * 2.3, f.tall * (0.5 + (i % 3) * 0.16) * on, r * 2.3], undefined, 0, a); }
      else if (f.heldEl === 'time') { for (let i = 0; i < 3; i++) put('hoop', f.x, f.y + f.tall * (0.2 + i * 0.3), f.z, [r * 2.6, 3, r * 2.6], '#3ce8d8', sin(time * 0.8 + i) * 0.3, 0, cos(time + i) * 0.2, on); } else if (f.heldEl === 'shadow') for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + seed; put('hand', f.x + sin(a) * r * 1.05, f.y - 0.05, f.z + cos(a) * r * 1.05, [1.5, f.tall * 0.75 * on * (1 + sin(time * 4 + i) * 0.06), 1.5], undefined, 0, a); lastLean('hand', -0.28, a); }
      else if (f.heldEl === 'stone') for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed; put('rock', f.x + sin(a) * r * 0.9, f.y - 0.08, f.z + cos(a) * r * 0.9, [1.1, f.tall * 0.5 * on, 1.1], undefined, 0, a); } else if (f.heldEl === 'water') put('bubble', f.x, f.y + f.tall * 0.52, f.z, [r * 3.1 * on, f.tall * 1.25 * on, r * 3.1 * on], '#8fd0ff');
      else if (f.heldEl === 'life' || f.heldEl === 'poison') for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + seed; put('vine', f.x + sin(a) * r * 0.95, f.y - 0.05, f.z + cos(a) * r * 0.95, [1.5, f.tall * (0.7 + (i % 2) * 0.25) * on, 1.5], undefined, 0, a); lastLean('vine', -0.24, a); } else for (let i = 0; i < 3; i++) put('hoop', f.x, f.y + f.tall * (0.22 + i * 0.24), f.z, [r * 2.2, 3.4, r * 2.2], colors(f.heldEl)[0], 0.12 * (i - 1), time, 0.1, on);
    },
    /** run: draws the last things of this frame, such as what foes suffer from. */
    update(dt, run) {
      for (const k in pieces) pieces[k].n = 0;
      for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; a.age += dt; if (a.age < 0) continue; if (a.run(min(1, a.age / a.life), a.age) === false || a.age >= a.life) acts.splice(i, 1); }
      run?.(); for (const k in pieces) { const { mesh, n } = pieces[k]; mesh.visible = n > 0; if (!n && !mesh.count) continue; mesh.count = n; if (!n) continue; mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.clearUpdateRanges(); mesh.instanceColor.addUpdateRange(0, n * 3); mesh.instanceColor.needsUpdate = true; }
    },
    /** All shapes at once, for as long as their materials get ready. */
    ready(on) { for (const k in pieces) { const m = pieces[k].mesh; m.visible = on; m.count = on ? 1 : 0; } },
    /** What flies for an element, and how fast it turns on its way. Its tip is at -Z. */
    bolt(el) {
      const g = new THREE.Group(), body = new THREE.Group(), [a, b] = colors(el), add = (name, s, at = [0, 0, 0], rot = [0, 0, 0], color) => { const m = new THREE.Mesh(shapes[name], color ? (tinted[name + color] ??= Object.assign(made[SHAPES[name][0]].clone(), { color: new THREE.Color(color), onBeforeCompile: made[SHAPES[name][0]].onBeforeCompile, customProgramCacheKey: made[SHAPES[name][0]].customProgramCacheKey })) : made[SHAPES[name][0]]); m.scale.set(...(s.length ? s : [s, s, s])); m.position.set(...at); m.rotation.set(...rot); body.add(m); return m; }, ahead = -Math.PI / 2, back = Math.PI / 2, ring = (s, z, c, thick = 3) => add('hoop', [s, thick, s], [0, 0, z], [back, 0, 0], c);
      let spin = 5;
      if (el === 'fire') { add('lump', 0.36, [0, 0, 0], [0, 0, 0], '#ff8a3c'); for (let i = 0; i < 3; i++) add('flame', [0.62, 1.05, 0.62], [sin(i * 2.1) * 0.06, cos(i * 2.1) * 0.06, -0.14], [back, 0, i]); }
      else if (el === 'ice') { add('ice', [0.75, 1, 0.75], [0, 0, 0.35], [ahead, 0, 0]); add('ice', [0.5, 0.6, 0.5], [0.05, 0, 0.3], [ahead, 0.4, 0]); add('ice', [0.5, 0.6, 0.5], [-0.05, 0, 0.3], [ahead, -0.4, 0]); }
      else if (el === 'storm') { for (let i = 0; i < 6; i++) { const w = i * 1.05; add('rod', [0.03, 0.42, 0.03], [sin(w) * 0.06, cos(w) * 0.06, 0], [i * 1.3, i, w], i % 2 ? b : a); } add('bubble', 0.24, [0, 0, 0], [0, 0, 0], '#cfe0ff'); spin = 17; }
      else if (el === 'life') { add('petal', 0.5, [0, 0, -0.1], [ahead, 0, 0]); for (let i = 0; i < 4; i++) add('leaf', [0.5, 0.62, 0.5], [0, 0, 0], [back + 0.35 * cos(i * 1.57), 0.35 * sin(i * 1.57), 0]); spin = 9; }
      else if (el === 'shadow') { add('skull', 0.62, [0, -0.36, 0], [0, Math.PI, 0]); for (let i = 0; i < 2; i++) add('flame', [0.5, 1, 0.5], [0, 0, 0.1], [back, 0, i], '#b060ff'); spin = 0; }
      else if (el === 'light') { add('rod', [0.06, 1.5, 0.06], [0, 0, 0.7], [ahead, 0, 0], '#ffffff'); add('rod', [0.16, 1.2, 0.16], [0, 0, 0.6], [ahead, 0, 0], a); ring(0.5, 0, a); }
      else if (el === 'moon') { add('moon', [0.7, 0.7, 0.5], [0.08, 0, 0], [0, 0, 0], '#dfe4ff'); spin = 13; }
      else if (el === 'mind') { add('eye', 0.42, [0, 0, 0], [0, Math.PI, 0]); ring(0.5, 0.1, '#ff8aff'); ring(0.7, 0.28, '#a040ff'); ring(0.86, 0.48, '#7a2ae0', 2); spin = 0; }
      else if (el === 'water') { add('drop', [0.85, 1.05, 0.85], [0, 0, -0.25], [back, 0, 0]); add('drop', 0.3, [0.15, 0.08, 0.5], [back, 0, 0]); add('drop', 0.24, [-0.13, -0.05, 0.65], [back, 0, 0]); }
      else if (el === 'sound') { add('note', 0.55, [0, -0.25, 0], [0, Math.PI, 0], '#ffe0f4'); for (let i = 0; i < 3; i++) ring(0.45 + i * 0.22, -0.15 + i * 0.2, i % 2 ? '#ffc8ec' : '#ff3cae', 4); spin = 0; }
      else if (el === 'time') { ring(0.62, 0, a, 4); ring(0.5, 0, b, 2); add('hand1', [1.4, 0.5, 1], [0, 0, 0], [0, 0, 0], '#ffffff'); add('hand1', [1.4, 0.34, 1], [0, 0, 0], [0, 0, 1.9], '#ffffff'); spin = 13; }
      else if (el === 'poison') { add('glob', [0.9, 0.85, 0.9], [0, 0, -0.2], [back, 0, 0], '#a8f03c'); add('fizz', 0.2, [0.12, 0.1, 0.35], [0, 0, 0], '#c8ff6a'); add('fizz', 0.15, [-0.1, 0.02, 0.5], [0, 0, 0], '#c8ff6a'); }
      else if (el === 'blood') { add('shard', [0.55, 1, 0.55], [0, 0, 0.35], [ahead, 0, 0]); add('glob', 0.3, [0, 0, 0.3], [back, 0, 0], '#e01432'); }
      else if (el === 'gravity') { add('void', 0.36); add('hoop', [0.75, 5, 0.75], [0, 0, 0], [0.5, 0, 0.2], a); add('hoop', [0.6, 4, 0.6], [0, 0, 0], [-0.7, 0, 0.5], b); spin = 7; }
      else if (el === 'gold') { add('star', 0.6, [0, 0, 0], [0, 0, 0], '#ffcf3c'); spin = 12; }
      else return null;
      body.scale.setScalar(1.45); g.add(body); g.userData.spin = (age) => { if (spin) body.rotation.z = age * spin; }; return g;
    },
    afflicted: null, count: () => acts.length,
  };
  return api;
}
