// Builds models out of simple shapes. A Kit collects coloured pieces and merges them,
// so a character made of a hundred shapes still costs only a few draw calls per moving part.
import * as THREE from 'three';
import { fade, hash, mix, noise, random, smooth } from './noise.js';
import { DETAILED } from './look.js';
import { flat } from './post.js';
import { surfaced, surfaceOf, weather } from './surface.js';

const std = (options) => new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
export const FINISH = {
  matte: surfaced(std({ roughness: 0.82 })),
  cloth: surfaced(std({ roughness: 0.95, side: THREE.DoubleSide })),
  metal: surfaced(std({ roughness: 0.34, metalness: 0.85 })),
  gloss: surfaced(std({ roughness: DETAILED ? 0.14 : 0.12 })),
  stone: surfaced(std({ roughness: 0.93, flatShading: !DETAILED })),
  ice: surfaced(std({ roughness: DETAILED ? 0.42 : 0.18, flatShading: true, emissive: '#1f5f8a', emissiveIntensity: 0.25 })),
  leafy: surfaced(std({ roughness: 0.75, side: THREE.DoubleSide }), { cut: true }), // cards with leaves on them, cut out
  glow: flat(new THREE.MeshBasicMaterial({ vertexColors: true }), 1.5),
};
// Crystals shine in their own colour, brightest at the edges.
const crystal = std({ roughness: 0.12, flatShading: true });
crystal.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance += diffuseColor.rgb * (${DETAILED ? '0.4 + 1.3' : '0.32 + 0.75'} * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0));`);
};
crystal.customProgramCacheKey = () => 'crystal';
FINISH.crystal = surfaced(crystal);

const ONE_EACH = new Set(['vane', 'sprig', 'needles']); // pictures of a single feather or twig, one on each card
const hsl = {};
/** What something is most likely made of, going by its finish, colour and size. Whoever adds a shape can say so instead. */
function likely(finish, color, shape, [sx, sy, sz]) {
  const { h, s, l } = color.getHSL(hsl, THREE.SRGBColorSpace);
  const brown = h > 0.03 && h < 0.13, green = h > 0.16 && h < 0.46 && s > 0.15;
  if (finish === 'metal') return brown && s > 0.4 ? 'engraved' : l < 0.45 ? 'iron' : 'steel';
  if (finish === 'cloth') return green ? 'leaf' : 'cloth';
  if (finish === 'leather' || finish === 'ice') return finish === 'ice' ? 'frost' : 'leather';
  if (finish === 'hair') return 'fur';
  if (finish === 'crystal') return 'frost';
  if (finish === 'stone') {
    if (shape === 'ConeGeometry' && s > 0.2) return 'shingle';
    const long = [sx, sy, sz].filter((v) => v > 1.3).length;
    return long > 1 && shape === 'BoxGeometry' ? 'ashlar' : 'rock';
  }
  if (finish === 'matte') {
    if (green) return 'leaf';
    if (brown && s > 0.16 && l < 0.62) return 'wood';
  }
  return 'plain';
}

/** Makes a ball fade out towards its edge, so it has no outline: smoke, dust, flashes. Needs a Lambert material. */
export function softEdge(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
      diffuseColor.a *= facing * facing;
      #include <opaque_fragment>`);
  };
  return material;
}

export const ball = (w = 24, h = 16) => new THREE.SphereGeometry(1, w, h);
export const box = () => new THREE.BoxGeometry(1, 1, 1);
export const cone = (radius, height, sides = 10) => new THREE.ConeGeometry(radius, height, sides);
export const rod = (top, bottom, height, sides = 12) => new THREE.CylinderGeometry(top, bottom, height, sides);
export const ring = (radius, tube, arc = Math.PI * 2) => new THREE.TorusGeometry(radius, tube, 8, 28, arc);
export const lathe = (profile, sides = 28) => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides);

/** Part of a ball with an opening `gap` radians wide facing forward (-Z), for vests and hoods. */
export const shell = (gap, top = 0, bottom = Math.PI) =>
  new THREE.SphereGeometry(1, 28, 14, Math.PI * 1.5 + gap / 2, Math.PI * 2 - gap, top, bottom - top);

/** A smooth tapering tube through the points: limbs, tails, horns, ears. */
export function limb(points, radii, sides = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const segments = points.length * 5;
  const frames = curve.computeFrenetFrames(segments);
  const positions = [];
  const index = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const at = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(at));
    const radius = mix(radii[k], radii[k + 1], fade(at - k));
    const centre = curve.getPoint(t);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      v.copy(centre)
        .addScaledVector(frames.normals[i], Math.cos(a) * radius)
        .addScaledVector(frames.binormals[i], Math.sin(a) * radius);
      positions.push(v.x, v.y, v.z);
      if (i < segments) {
        const a0 = i * sides + j, a1 = i * sides + ((j + 1) % sides);
        index.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides);
      }
    }
  }
  // Close both ends.
  for (const end of [0, segments]) {
    const c = positions.length / 3;
    const p = curve.getPoint(end / segments);
    positions.push(p.x, p.y, p.z);
    for (let j = 0; j < sides; j++) {
      const a = end * sides + j, b = end * sides + ((j + 1) % sides);
      if (end) index.push(c, a, b); else index.push(c, b, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * A pointed leaf shape for feathers, scales and torn cloth. It hangs from the origin down to y = -1,
 * is 1 wide, and faces -Z. curl bends the tip forward. Needs the cloth finish, as it has no back.
 */
export function plume(curl = 0.12) {
  const rows = DETAILED ? [[0, 0.16], [0.12, 0.36], [0.34, 0.48], [0.58, 0.49], [0.78, 0.38], [0.92, 0.2], [1, 0.02]] : [[0, 0.3], [0.2, 0.43], [0.45, 0.5], [0.72, 0.38], [0.9, 0.17], [1, 0]];
  const positions = [];
  const uv = [];
  const index = [];
  rows.forEach(([t, w], i) => {
    const z = -curl * t * t;
    positions.push(-w, -t, z + 0.06, 0, -t, z - 0.1 * (1 - t), w, -t, z + 0.06);
    uv.push(0.5 - w, t, 0.5, t, 0.5 + w, t);
    if (i === 0) return;
    const a = (i - 1) * 3, b = i * 3;
    for (const k of [0, 1]) index.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Rotation that points the Y axis of a shape along the direction [x, y, z]. */
export function pointing(x, y, z) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
}

/** Joins the points of a shape that lie in the same place, so that light runs smoothly over it. */
export function welded(g) {
  const from = g.attributes.position, seen = new Map(), at = [], index = [];
  const old = g.index?.array ?? Array.from({ length: from.count }, (_, i) => i);
  for (const i of old) {
    const p = [from.getX(i), from.getY(i), from.getZ(i)], key = p.map((v) => Math.round(v * 1e4)).join();
    if (!seen.has(key)) { seen.set(key, at.length / 3); at.push(...p); }
    index.push(seen.get(key));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  out.setIndex(index);
  return out;
}

/** The boulder of the plain look: flat faces, which come from the stone finish. */
function lump(seed, detail, lumpiness) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise(v.x * 1.6 + seed * 7.3 + 50, v.y * 1.6 + 50, v.z * 1.6 + 50);
    v.multiplyScalar(1 - lumpiness / 2 + n * lumpiness);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const spheres = new Map();
/** A boulder: a lump with a few broad faces broken off it, and worn edges between them. */
export function boulder(seed, detail = 2, lumpiness = 0.35) {
  if (!DETAILED) return lump(seed, detail, lumpiness);
  const fine = detail + 2;
  if (!spheres.has(fine)) spheres.set(fine, welded(new THREE.IcosahedronGeometry(1, fine)));
  const g = spheres.get(fine).clone();
  const p = g.attributes.position;
  const v = new THREE.Vector3(), rand = random(Math.floor(seed * 1000) + 17);
  const cuts = Array.from({ length: 13 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996 + rand() * 0.9;
    return [new THREE.Vector3(Math.cos(a) * r, y + (rand() - 0.5) * 0.4, Math.sin(a) * r).normalize(), 1 - lumpiness * (0.1 + rand() * 0.55)];
  });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let out = 1.06;
    for (const [n, far] of cuts) {
      const d = n.dot(v);
      if (d < 0.2) continue;
      const to = far / d, k = 0.07, h = Math.max(k - Math.abs(out - to), 0) / k; // the edges are worn round
      out = Math.min(out, to) - h * h * k * 0.25;
    }
    const n = noise(v.x * 1.6 + seed * 7.3 + 50, v.y * 1.6 + 50, v.z * 1.6 + 50), m = noise(v.x * 5 + seed * 3.1 + 80, v.y * 5 + 80, v.z * 5 + 80);
    v.multiplyScalar(out * (1 - lumpiness * 0.18 + n * lumpiness * 0.4 + (m - 0.5) * 0.045));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Leaves on crossed cards, scattered over a ball of radius 1. They are lit like the ball itself. Needs the finish leafy. */
export function foliage(seed, count = 60, size = 0.5) {
  const rand = random(Math.floor(seed * 1000) + 5), positions = [], normals = [], uv = [], index = [];
  const n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const y = 1 - (1.86 * (i + 0.5)) / count, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + rand() * 0.5;
    n.set(Math.cos(a) * r, y, Math.sin(a) * r);
    // Cards lean every way, so that some stand out from the edge
    t.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).cross(n).normalize();
    b.crossVectors(n, t).lerp(n, 0.25 + rand() * 0.55).normalize();
    const s = size * (0.75 + rand() * 0.5), start = positions.length / 3, out = 0.86 + rand() * 0.16;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      p.copy(n).multiplyScalar(out).addScaledVector(t, u * s * 0.5).addScaledVector(b, v * s * 0.5);
      positions.push(p.x, p.y, p.z);
      p.lerp(n, 0.5).normalize();
      normals.push(p.x, p.y, p.z);
      uv.push((u + 1) / 2 + i, (v + 1) / 2);
    }
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** One card with a twig on it, standing on the origin, 1 wide and 1 high, facing -Z, its tip bent forward. */
export function card(bend = 0.2) {
  const g = new THREE.PlaneGeometry(1, 1, 2, 3).translate(0, -0.5, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, -bend * p.getY(i) ** 2 + 0.12 * (0.25 - p.getX(i) ** 2) * 4 * -1);
  g.computeVertexNormals();
  return g;
}

/** A worn building stone, 1 x 1 x 1 before scaling. */
export function brick(seed) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const edges = [x, y, z].filter((c) => Math.abs(c) > 0.49).length;
    const wear = edges === 3 ? 0.12 : edges === 2 ? 0.05 : 0;
    const n = 1 - wear * (0.4 + hash(x + seed, y, z));
    p.setXYZ(i, x * n, y * (1 - wear * 0.6), z * n);
  }
  g.computeVertexNormals();
  return g;
}

/** A large block of stone with rounded, chipped edges, 1 x 1 x 1 before scaling. */
export function rockEdge(seed) {
  const n = 5, g = welded(new THREE.BoxGeometry(1, 1, 1, n, n, n)), p = g.attributes.position, v = new THREE.Vector3(), steps = [-0.5, -0.42, -0.16, 0.16, 0.42, 0.5], to = (c) => steps[Math.round((c + 0.5) * n)];
  for (let i = 0; i < p.count; i++) {
    v.set(to(p.getX(i)), to(p.getY(i)), to(p.getZ(i)));
    const x = Math.max(0, Math.abs(v.x) - 0.42), y = Math.max(0, Math.abs(v.y) - 0.42), z = Math.max(0, Math.abs(v.z) - 0.42), l = Math.hypot(x, y, z), k = l > 0.08 ? 0.08 / l : 1, rough = noise(v.x * 2.2 + seed + 30, v.y * 2.2 + 30, v.z * 2.2 + 30), chip = l > 0.1 ? smooth(0.55, 0.75, rough) * 0.07 : 0;
    const a = (c, e) => Math.sign(c) * (Math.min(Math.abs(c), 0.42) + e * k) * (1 - chip) * (0.97 + rough * 0.06); p.setXYZ(i, a(v.x, x), a(v.y, y), a(v.z, z));
  }
  g.computeVertexNormals(); return g;
}

export class Kit {
  parts = new Map();

  /**
   * color: base colour. top: colour to blend towards at the top of the shape.
   * paint(position, normal, color): changes the colour per point, after placement.
   * skin: what it is made of, see surface.js. Otherwise that is guessed.
   * mirror: also add a copy on the other side.
   */
  add(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], order = 'XYZ', scale = 1, top, paint, finish = 'matte', skin, mirror = false } = {}) {
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, order)), new THREE.Vector3(...s));
    this.#append(geometry, color, matrix, top, paint, finish, skin, s);
    if (mirror) this.#append(geometry, color, matrix.clone().premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)), top, paint, finish, skin, s);
    return this;
  }

  #append(geometry, color, matrix, top, paint, finish, skin, scale) {
    if (!this.parts.has(finish)) this.parts.set(finish, { positions: [], normals: [], colors: [], lays: [], faces: [], surfs: [], index: [] });
    const out = this.parts.get(finish);
    const start = out.positions.length / 3;
    const round = /^(Cylinder|Cone|Lathe)Geometry$/.test(geometry.type), sides = geometry.parameters?.radialSegments ?? 99;
    // Columns with few sides have edges
    if (DETAILED && finish === 'stone' && round && sides < 9) { geometry = geometry.toNonIndexed(); geometry.computeVertexNormals(); }
    const { position, normal, uv } = geometry.attributes;
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
    const low = new THREE.Color(color);
    const high = top && new THREE.Color(top);
    const made = skin ?? likely(finish, low, geometry.type, scale), surf = surfaceOf(made), card = ONE_EACH.has(made) && uv;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
    // The pattern lies on the piece and turns with it. Each piece gets another part of it.
    const shift = [0, 1, 2].map((i) => Math.abs((matrix.elements[12 + i] * 7.13 + start * 0.37) % 5)), wide = round ? Math.max(max.x * scale[0], max.z * scale[2]) * Math.PI * 2 : 0;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      const lx = p.x * scale[0], ly = p.y * scale[1], lz = p.z * scale[2];
      c.copy(low);
      if (high) c.lerp(high, (p.y - min.y) / (max.y - min.y || 1));
      p.applyMatrix4(matrix);
      n.fromBufferAttribute(normal, i);
      if (!DETAILED) { /* no patterns to lay */ } else if (card) {
        out.lays.push(uv.getX(i), uv.getY(i), 0);
        out.faces.push(0, 0, 1);
      } else if (round && Math.abs(n.y) < 0.95) { // wrapped around it
        out.lays.push(uv.getX(i) * wide + shift[0], ly + shift[1], 0);
        out.faces.push(0, 0, 1);
      } else {
        out.lays.push(lx + shift[0], ly + shift[1], lz + shift[2]);
        out.faces.push(n.x, n.y, n.z);
      }
      n.applyMatrix3(normalMatrix).normalize();
      paint?.(p, n, c);
      out.positions.push(p.x, p.y, p.z);
      out.normals.push(n.x, n.y, n.z);
      out.colors.push(c.r, c.g, c.b);
      if (DETAILED) out.surfs.push(surf);
    }
    const flip = matrix.determinant() < 0;
    const count = geometry.index ? geometry.index.count : position.count;
    const at = (i) => start + (geometry.index ? geometry.index.getX(i) : i);
    for (let i = 0; i < count; i += 3) {
      out.index.push(at(i), at(flip ? i + 2 : i + 1), at(flip ? i + 1 : i + 2));
    }
  }

  /** Adds everything in another kit, moved, turned and resized. */
  include(kit, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1 } = {}) {
    const matrix = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3().setScalar(scale));
    const p = new THREE.Vector3();
    for (const [finish, data] of kit.parts) {
      if (!this.parts.has(finish)) this.parts.set(finish, { positions: [], normals: [], colors: [], lays: [], faces: [], surfs: [], index: [] });
      const out = this.parts.get(finish);
      const start = out.positions.length / 3;
      for (let i = 0; i < data.positions.length; i += 3) {
        p.fromArray(data.positions, i).applyMatrix4(matrix);
        out.positions.push(p.x, p.y, p.z);
        p.fromArray(data.normals, i).transformDirection(matrix);
        out.normals.push(p.x, p.y, p.z);
        out.colors.push(data.colors[i], data.colors[i + 1], data.colors[i + 2]);
        if (!DETAILED) continue;
        out.lays.push(data.lays[i] * scale, data.lays[i + 1] * scale, data.lays[i + 2] * scale);
        out.faces.push(data.faces[i], data.faces[i + 1], data.faces[i + 2]);
      }
      for (const s of data.surfs) out.surfs.push(s);
      for (const i of data.index) out.index.push(start + i);
    }
    return this;
  }

  /** The merged shapes, by finish. worn: works out where they are in corners, which takes a moment. */
  geometries(worn = false) {
    const made = new Map([...this.parts].map(([finish, data]) => {
      const g = new THREE.BufferGeometry(), count = data.surfs.length;
      g.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
      if (DETAILED && finish !== 'glow') {
        g.setAttribute('lay', new THREE.Float32BufferAttribute(data.lays, 3));
        g.setAttribute('layN', new THREE.BufferAttribute(Int8Array.from(data.faces, (v) => Math.round(v * 127)), 3, true));
        g.setAttribute('surf', new THREE.BufferAttribute(Uint8Array.from(data.surfs), 1));
        g.setAttribute('wear', new THREE.Float32BufferAttribute(new Float32Array(count), 1));
      }
      g.setIndex(data.index);
      return [finish, g];
    }));
    const solid = [...made].filter(([finish]) => finish !== 'glow' && finish !== 'leafy').map(([, g]) => g);
    if (DETAILED && worn && solid.length) weather(solid);
    return made;
  }

  /** Returns a Group. materials can replace a finish, for example { glow: myMaterial }. */
  build(materials = {}, castShadow = true) {
    return assemble(this.geometries(), materials, castShadow);
  }
}

/** A Group of shapes from Kit.geometries(). Several can share the same ones. */
export function assemble(geometries, materials = {}, castShadow = true) {
  const group = new THREE.Group();
  for (const [finish, g] of geometries) {
    const mesh = new THREE.Mesh(g, materials[finish] ?? FINISH[finish]);
    mesh.castShadow = castShadow && finish !== 'glow' && finish !== 'leafy';
    mesh.receiveShadow = finish !== 'glow';
    group.add(mesh);
  }
  return group;
}

/** The crown of a tree or a bush: a dark heart with leaves all around it, or a lump in the plain look. */
export function crown(kit, rand, [x, y, z], [w, h], low, high, { count = 80, size = 0.62, lumpy = 0.42 } = {}) {
  if (!DETAILED) return kit.add(boulder(rand() * 90, 2, lumpy), low, { at: [x, y, z], rot: [0, rand() * 6, 0], scale: [w, h, w], top: high, finish: 'stone' });
  const from = new THREE.Color(low), to = new THREE.Color(high), dark = from.clone().multiplyScalar(0.5), seed = rand() * 90;
  kit.add(boulder(seed, 1, 0.42), dark, { at: [x, y, z], scale: [w * 0.88, h * 0.86, w * 0.88], top: from, finish: 'stone', skin: 'leaf' });
  // Light from above, and no two twigs quite alike
  return kit.add(foliage(seed, count, size), low, { at: [x, y, z], rot: [0, rand() * 6, 0], scale: [w, h, w], finish: 'leafy', skin: 'sprig',
    paint: (p, n, c) => c.copy(from).lerp(to, Math.min(1, Math.max(0, (p.y - y) / h * 0.55 + 0.45 + (noise(p.x * 1.7 + 30, p.y * 1.7 + 30, p.z * 1.7 + 30) - 0.5) * 0.7))) });
}
