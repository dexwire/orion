// Draws the open land that world/land.js lays out: ground, plants, water, lava and weather.
import { KEEP } from '../art/shape.js';
import * as THREE from 'three';
import { Kit, ball, plume, rod, softEdge } from '../art/kit.js';
import { mix, noise, random, smooth } from '../art/noise.js';
import { asLight } from '../art/post.js';
import { windmillSails } from '../art/props.js';
import { grounded } from '../art/surface.js';
import { createFrame, createLava, createProps, createWater, seeThrough, still } from './frame.js';
import { BASE, KINDS, likeOf } from '../world/biomes.js';
import { caveMaker } from './cave.js';
import { createArena } from './arena.js';

const tone = (hex) => new THREE.Color(hex);
const GROUND = {
  meadow: [tone('#6d8f3d'), tone('#93ac50')], forest: [tone('#4e6a2e'), tone('#7a6a3a')], snow: [tone('#d3dfee'), tone('#f6faff')], volcano: [tone('#3b3335'), tone('#5e4d49')],
  desert: [tone('#cb9a58'), tone('#e9c88c')], redRock: tone('#b0693f'), swamp: [tone('#4a5230'), tone('#74763e')], canyon: [tone('#b06238'), tone('#d08f5c')], clay: ['#8f3f28', '#c9703c', '#a84f2c', '#dc9a5e', '#b85c34'].map(tone), mud: tone('#5f4f38'), redPath: tone('#d8a878'), trodden: tone('#b08048'),
  earth: [tone('#96774f'), tone('#b3936a')], packedSnow: tone('#b4c3d4'), cinder: tone('#85695c'), cobble: [tone('#8d8474'), tone('#aca28c')],
  rock: tone('#857d70'), coldRock: tone('#74808e'), ember: tone('#ff6a1c'), shore: tone('#b8d8e8'),
};

for (const k of Object.values(KINDS)) for (const key of ['ground', 'rock']) if (k[key]) k[`${key}s`] = k[key].map(tone);
const STRANGE = Object.keys(KINDS).filter((k) => !BASE.includes(k));

/** Works out the colour of the ground and what grows there, once for every metre. */
function surveyGround(land) {
  const { size, biomes, lands, trodden } = land, strange = STRANGE.filter((k) => land.kinds.includes(k));
  const half = size / 2, n = size + 1, fires = [...land.villages.map((v) => [v, v.r > 15 ? 8 : 6]), ...land.places.filter((p) => p.hold).map((p) => [p, 8])];
  const colors = new Float32Array(n * n * 3), kinds = new Float32Array(n * n * 8); // for kinds, see GROUNDS in surface.js
  const crag = new Float32Array(n * n); // how much bare cliff there is
  const cover = { grass: new Float32Array(n * n), fern: new Float32Array(n * n), flower: new Float32Array(n * n) };
  const c = new THREE.Color(), d = new THREE.Color();
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = i - half, z = j - half, k = j * n + i;
      const { forest, swamp, snow, desert, canyon, volcano, meadow } = biomes(x, z), own = strange.length ? lands(x, z) : null;
      const patch = noise(x * 0.17 + 40, z * 0.17 + 40), fine = noise(x * 0.6 + 90, z * 0.6 + 90);
      const slope = Math.hypot(land.height(x + 1, z) - land.height(x - 1, z), land.height(x, z + 1) - land.height(x, z - 1)) / 2;
      c.setRGB(0, 0, 0);
      for (const [w, [a, b], v] of [[meadow, GROUND.meadow, patch], [forest, GROUND.forest, patch * 0.6 + fine * 0.5], [swamp, GROUND.swamp, patch * 0.7 + fine * 0.4], [canyon, GROUND.canyon, patch * 0.6 + fine * 0.35], [snow, GROUND.snow, patch * 0.5 + 0.4], [volcano, GROUND.volcano, fine], [desert, GROUND.desert, 0.35 + patch * 0.4 + 0.22 * Math.sin((x * 0.7 + z * 1.6) + patch * 9)]]) {
        if (w > 0) c.add(d.copy(a).lerp(b, Math.min(1, v)).multiplyScalar(w));
      }
      if (own) for (const k of strange) if (own[k] > 0) { d.copy(KINDS[k].grounds[0]).lerp(KINDS[k].grounds[1], Math.min(1, patch * 0.65 + fine * 0.45)); const v = own[k]; const [a, b] = GROUND[KINDS[k].like]; c.r += (d.r - (a.r + b.r) / 2) * v; c.g += (d.g - (a.g + b.g) / 2) * v; c.b += (d.b - (a.b + b.b) / 2) * v; c.r = Math.max(0, c.r); c.g = Math.max(0, c.g); c.b = Math.max(0, c.b); }
      // Bare rock where it is steep
      const steep = smooth(0.75, 1.15, slope + (fine - 0.5) * 0.3); crag[k] = smooth(0.95, 1.5, slope) * smooth(land.rim + 17, land.rim + 11, Math.hypot(x, z));
      c.lerp(d.copy(GROUND.rock).lerp(GROUND.coldRock, snow).lerp(GROUND.volcano[0], volcano).lerp(GROUND.redRock, desert).multiplyScalar(0.82 + fine * 0.3), steep * 0.92);
      if (canyon > 0.02) c.lerp(d.copy(GROUND.clay[1]).lerp(GROUND.clay[2], patch).multiplyScalar(0.85 + fine * 0.3), steep * canyon);
      // Trodden paths, cobbled in the town, with a square around the well and one in the middle of each village
      const r = Math.hypot(x - land.town.x, z - land.town.z), out = Math.hypot(x, z);
      const square = smooth(15, 12.5, r + (fine - 0.5) * 3), town = smooth(41, 38, r);
      let fire = 0;
      for (const [p, wide] of fires) fire = Math.max(fire, smooth(wide, wide - 3, Math.hypot(x - p.x, z - p.z) + (fine - 0.5) * 3));
      const path = Math.max(smooth(2.2 + town, 0.8 + town, trodden(x, z) + (fine - 0.5) * 1.6), square, fire);
      d.copy(GROUND.earth[0]).lerp(GROUND.earth[1], fine).lerp(GROUND.packedSnow, snow).lerp(GROUND.cinder, volcano).lerp(GROUND.trodden, desert).lerp(GROUND.mud, swamp).lerp(GROUND.redPath, canyon);
      if (town > 0) d.lerp(GROUND.cobble[fine > 0.5 ? 1 : 0], town);
      c.lerp(d, path * 0.85);
      // A warm glow around lava, pale shores around the ice
      let heat = 0;
      // Green around the oasis
      let oasis = 0, icy = 0, wet = 0, pool = 0;
      for (const p of land.ponds) {
        if (Math.abs(x - p.x) > p.r + 10 || Math.abs(z - p.z) > p.r + 10) continue;
        const d = Math.hypot(x - p.x, z - p.z);
        if (p.oasis) oasis = Math.max(oasis, smooth(p.r + 9, p.r + 2, d + (patch - 0.5) * 6));
        if (p.ice) icy = Math.max(icy, smooth(p.r + 1.5, p.r - 1, d));
        else if (p.bog) wet = Math.max(wet, smooth(p.r + 1.5, p.r - 0.5, d));
        else pool = Math.max(pool, smooth(p.r + 1.6, p.r - 0.6, d));
      }
      if (oasis > 0) c.lerp(GROUND.meadow[0], oasis * 0.85);
      for (const p of land.pools) heat = Math.max(heat, smooth(p.r + 2.6, p.r, Math.hypot(x - p.x, z - p.z)));
      c.lerp(GROUND.ember, heat * 0.55);
      c.lerp(GROUND.shore, icy);
      c.lerp(GROUND.mud, Math.max(wet * 0.8, pool * 0.6));
      const end = land.arena ? smooth(land.arena.r + 9 + (patch - 0.5) * 6, land.arena.r + 1, Math.hypot(x - land.arena.x, z - land.arena.z)) : 0; if (end > 0) c.lerp(d.copy(GROUND.volcano[0]).multiplyScalar(0.45 + fine * 0.3), end * 0.94); // scorched around the end of the world
      c.toArray(colors, k * 3);

      const bare = Math.max(path, steep, end, heat, icy, wet, pool, smooth(land.rim - 1, land.rim + 3, out), smooth(41, 39, r) * smooth(33, 35, r));
      const lush = smooth(0.25, 0.55, patch);
      const rest = (1 - steep) * (1 - path) * (1 - icy), paved = path * town, sandy = desert + canyon * 0.45, muddy = Math.max(wet, pool);
      kinds.set([
        (meadow + swamp * 0.6 + oasis * desert) * rest * (1 - muddy) * (1 - heat), forest * rest, sandy * (1 - oasis) * rest, (snow * rest + icy) * (1 - path * 0.5),
        steep + canyon * 0.3 * rest, path * (1 - town) * (1 - snow * 0.6) + (swamp * 0.4 + canyon * 0.25) * rest + muddy, paved, (volcano * rest + heat) * (1 - steep * 0.5),
      ], k * 8);

      const indoors = Math.abs(x - KEEP.x) < KEEP.w / 2 + 1 && Math.abs(z - KEEP.z) < KEEP.d / 2 + 1; // nothing grows in the hall of the castle
      cover.grass[k] = indoors ? 0 : (meadow * (0.35 + lush * 0.65) + forest * 0.3 * lush + swamp * (0.25 + lush * 0.4) + oasis * 0.9) * (1 - bare);
      cover.fern[k] = (forest + swamp * 0.5) * smooth(0.3, 0.6, fine) * (1 - bare);
      cover.flower[k] = (meadow * smooth(0.5, 0.75, noise(x * 0.1 + 7, z * 0.1 + 7)) + forest * 0.1 + oasis * 0.3) * (1 - bare);
    }
  }
  // The ground in front of a cave stays smooth, however steep the hill above it is
  for (const { cave, x, z } of land.caves) for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const a = Math.round(x) + i, b = Math.round(z) + j, q = cave.caves.sample(a, b); if (q.d < 1 && q.inside <= 0.01) { const k = (b + half) * n + a + half; crag[k] = 0; cover.grass[k] *= 0.3; cover.fern[k] = 0; } }
  return { colors, kinds, cover, crag, n, half };
}

const CUT = 3; // how many times finer cliffs are than the rest of the ground
/** The same as noise, with a quicker way to roll its dice. */
const dice = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); });
const quick = (x, y, z) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), at = (i, j, k) => dice[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) >>> 9 & 4095];
  const a = at(X, Y, Z), b = at(X, Y + 1, Z), c = at(X, Y, Z + 1), d = at(X, Y + 1, Z + 1), p = a + (at(X + 1, Y, Z) - a) * u, q = b + (at(X + 1, Y + 1, Z) - b) * u, r = c + (at(X + 1, Y, Z + 1) - c) * u, s = d + (at(X + 1, Y + 1, Z + 1) - d) * u, l = p + (q - p) * v;
  return l + (r + (s - r) * v - l) * w;
};
/** How far a cliff stands out at some point: ledges that run level, with lumps, clefts and rubble. */
function relief(x, y, z) {
  const warp = quick(x * 0.07 + 300, y * 0.05 + 300, z * 0.07 + 300) * 5, layer = (y + warp) * 0.62, t = layer - Math.floor(layer), ledge = smooth(0, 0.22, t) * smooth(1, 0.72, t);
  const lump = quick(x * 0.24 + 100, y * 0.3 + 100, z * 0.24 + 100), cleft = 1 - Math.abs(quick(x * 0.24 + 200, y * 0.07 + 200, z * 0.24 + 200) - 0.5) * 2, fine = quick(x * 1.1 + 100, y * 1.5 + 100, z * 1.1 + 100);
  return ledge * 0.6 + lump * 1.5 + fine * 0.3 - smooth(0.78, 1, cleft) * 0.9 - 1.15; // mostly cut into the slope, so that nobody who walks along it is inside the rock
}
/** Steep ground is made of real rock: the same slope, cut finer, with stone that stands out from it. It joins the ground around it without a seam. */
function cliffs(land, { colors, kinds, crag, n, half }, pi, pj, size, out, isOpening) {
  let any = false; for (let j = pj; j <= pj + size && !any; j++) for (let i = pi; i <= pi + size; i++) if (crag[j * n + i]) { any = true; break; } if (!any) return;
  const side = size * CUT + 4, slot = (gi, gj) => (gj - pj * CUT + 1) * side + gi - pi * CUT + 1, spots = new Array(side * side), m = new THREE.Vector3(), a = [], b = [];
  /** The value of a list between four spots of the ground. */
  const blend = (list, wide, i, j, u, v, e) => { const k = (j * n + i) * wide + e, r = k + wide, d = k + n * wide; return (list[k] * (1 - u) + list[r] * u) * (1 - v) + (list[d] * (1 - u) + list[d + wide] * u) * v; };
  const split = (gi, gj) => { const i = Math.min(land.size - 1, Math.floor(gi / CUT)), j = Math.min(land.size - 1, Math.floor(gj / CUT)); return [i, j, gi / CUT - i, gj / CUT - j]; };
  /** A point of the finer grid, pushed out. */
  const at = (gi, gj) => {
    const key = slot(gi, gj); let p = spots[key]; if (p) return p;
    const x = gi / CUT - half, z = gj / CUT - half, [i, j, u, v] = split(Math.max(0, gi), Math.max(0, gj)), much = blend(crag, 1, i, j, u, v, 0); let y = land.height(x, z); p = [x, y, z];
    if (much > 0) {
      const e = 0.8, hx = land.height(x + e, z) - land.height(x - e, z), hz = land.height(x, z + e) - land.height(x, z - e); m.set(-hx, 2 * e * 0.8, -hz).normalize();
      y = mix(y, (land.height(x + 0.5, z) + land.height(x - 0.5, z) + land.height(x, z + 0.5) + land.height(x, z - 0.5)) / 4, much); const d = Math.min(0.45, relief(x, y, z)) * much; p = [x + m.x * d, y + m.y * d * 0.7, z + m.z * d];
    }
    spots[key] = p; return p;
  };
  const made = new Int32Array(side * side).fill(-1), { positions, normals, tints, first, second, index } = out;
  const point = (gi, gj) => {
    const key = slot(gi, gj); if (made[key] >= 0) return made[key]; const id = positions.length / 3; made[key] = id;
    const p = at(gi, gj), l = at(gi - 1, gj), r = at(gi + 1, gj), t = at(gi, gj - 1), d = at(gi, gj + 1); for (let q = 0; q < 3; q++) { a[q] = d[q] - t[q]; b[q] = r[q] - l[q]; }
    m.set(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]).normalize(); const [i, j, u, v] = split(gi, gj), much = blend(crag, 1, i, j, u, v, 0);
    positions.push(p[0], p[1], p[2]); normals.push(m.x, m.y, m.z); const light = mix(1, 0.72 + 0.42 * smooth(-0.1, 0.8, m.y) + 0.12 * quick(p[0] * 0.5 + 50, p[1] * 0.5 + 50, p[2] * 0.5 + 50), much); for (let e = 0; e < 3; e++) tints.push(Math.min(1, blend(colors, 3, i, j, u, v, e) * light));
    for (let e = 0; e < 4; e++) { first.push(blend(kinds, 8, i, j, u, v, e) * (1 - much)); const w = blend(kinds, 8, i, j, u, v, 4 + e); second.push(e ? w * (1 - much) : mix(w, 1, much)); } return id;
  };
  for (let j = pj; j < pj + size; j++) for (let i = pi; i < pi + size; i++) {
    const k = j * n + i; if (i >= land.size || j >= land.size || !(crag[k] || crag[k + 1] || crag[k + n] || crag[k + n + 1]) || isOpening(i - half, j - half)) continue;
    for (let v = 0; v < CUT; v++) for (let u = 0; u < CUT; u++) { const x = i * CUT + u, z = j * CUT + v, p = point(x, z), q = point(x, z + 1), r = point(x + 1, z), s = point(x + 1, z + 1); index.push(p, q, r, q, s, r); }
  }
}

/** True for the squares that hang in front of the opening of a cave. They are left out, and the rocks around it hide the edges. */
function openings(land) {
  const out = new Set();
  for (const { cave, x, z } of land.caves) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
    const a = Math.floor(x) + i, b = Math.floor(z) + j, corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => cave.caves.sample(a + u, b + v));
    if (corners.some((c) => c.d < 0.8) && corners.some((c) => c.roofed) && corners.some((c) => c.d < 90 && c.inside <= 0)) out.add(a * 1000 + b);
  }
  return (x, z) => out.has(x * 1000 + z);
}

// The ground is cut into patches, so each view only draws the ones it can see.
function createGround(land, { colors, kinds, crag, n, half }) {
  const isOpening = openings(land);
  const group = new THREE.Group();
  const material = seeThrough(grounded(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), false);
  const PATCH = 32;
  const normal = new THREE.Vector3();
  for (let pj = 0; pj < land.size; pj += PATCH) {
    for (let pi = 0; pi < land.size; pi += PATCH) {
      const positions = [], normals = [], tints = [], first = [], second = [], index = [];
      for (let j = 0; j <= PATCH; j++) {
        for (let i = 0; i <= PATCH; i++) {
          const x = pi + i - half, z = pj + j - half, k = (pj + j) * n + pi + i;
          positions.push(x, land.height(x, z), z);
          normal.set(land.height(x - 1, z) - land.height(x + 1, z), 2, land.height(x, z - 1) - land.height(x, z + 1)).normalize();
          normals.push(normal.x, normal.y, normal.z);
          tints.push(colors[k * 3], colors[k * 3 + 1], colors[k * 3 + 2]);
          for (let e = 0; e < 4; e++) { first.push(kinds[k * 8 + e]); second.push(kinds[k * 8 + 4 + e]); }
          if (i < PATCH && j < PATCH && !(crag[k] || crag[k + 1] || crag[k + n] || crag[k + n + 1]) && !isOpening(x, z)) {
            // Cut along the same diagonal as land.height.
            const a = j * (PATCH + 1) + i, b = a + PATCH + 1;
            index.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      cliffs(land, { colors, kinds, crag, n, half }, pi, pj, PATCH, { positions, normals, tints, first, second, index }, isOpening);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
      const share = (list) => new THREE.BufferAttribute(Uint8Array.from(list, (v) => Math.min(1, Math.max(0, v)) * 255), 4, true);
      g.setAttribute('groundA', share(first));
      g.setAttribute('groundB', share(second));
      g.setIndex(index);
      const mesh = new THREE.Mesh(g, material);
      mesh.receiveShadow = mesh.userData.own = true;
      group.add(mesh);
    }
  }
  return group;
}

function bladesGeometry() {
  // Five curved blades per tuft.
  const positions = [], colors = [], normals = [];
  const rand = random(5);
  const low = new THREE.Color('#4c7030'), high = new THREE.Color('#b3c665');
  for (let b = 0; b < 5; b++) {
    const a = b * 1.26 + rand(), r = 0.05 + rand() * 0.12, h = 0.26 + rand() * 0.2, w = 0.028, bend = 0.1 + rand() * 0.1;
    const cx = Math.cos(a), cz = Math.sin(a);
    const at = (side, t) => [cx * (r + bend * t * t) - cz * w * side * (1 - t), h * t, cz * (r + bend * t * t) + cx * w * side * (1 - t)];
    for (const [side, t] of [[-1, 0], [1, 0], [-1, 0.55], [1, 0], [1, 0.55], [-1, 0.55], [-1, 0.55], [1, 0.55], [0, 1]]) {
      positions.push(...at(side, t));
      normals.push(0, 1, 0);
      colors.push(...low.clone().lerp(high, t).toArray());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

function fernGeometry() {
  const kit = new Kit();
  const frond = plume(-0.5);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    kit.add(frond, '#35662c', { at: [0, 0.05, 0], rot: [2.15 + (i % 2) * 0.3, a, 0], order: 'YXZ', scale: [0.2, 0.75, 0.5], top: '#86ac48', paint: (p, n) => n.set(0, 1, 0), finish: 'cloth' });
  }
  return kit.geometries().get('cloth');
}

function flowerGeometry() {
  const kit = new Kit().add(rod(0.008, 0.01, 0.3, 4), '#5c8038', { at: [0, 0.15, 0] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    kit.add(ball(6, 4), '#ffffff', { at: [Math.cos(a) * 0.045, 0.31, Math.sin(a) * 0.045], scale: [0.035, 0.012, 0.035] });
  }
  kit.add(ball(6, 4), '#f2b632', { at: [0, 0.32, 0], scale: 0.025 });
  return kit.geometries().get('matte');
}

const PLANT_REACH = 42;

function createPlants(land, { cover, n, half }, wind) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float sway = sin(uTime * 1.7 + root.x * 0.45 + root.z * 0.3) + 0.4 * sin(uTime * 4.1 + root.x * 2.0);
      transformed.xz += vec2(0.8, 0.5) * sway * position.y * position.y * 0.45;
      // Shrink away in the distance instead of popping.
      transformed *= smoothstep(${PLANT_REACH.toFixed(1)}, ${(PLANT_REACH * 0.7).toFixed(1)}, distance(root, cameraPosition));`);
    // Blades are lit as part of the ground, whichever side is showing.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  };
  const petals = ['#ffffff', '#ffd0e0', '#c8d2ff', '#ffe08a', '#ff9d8a'];
  const kinds = [
    { cover: cover.grass, geometry: bladesGeometry(), density: 2.6, size: [0.75, 0.75], tint: (c, rand) => c.setHSL(0.2 + rand() * 0.06, 0.35, 0.72 + rand() * 0.2) },
    { cover: cover.fern, geometry: fernGeometry(), density: 0.42, size: [0.7, 0.7], tint: (c, rand) => c.setHSL(0.22, 0.2, 0.75 + rand() * 0.2) },
    { cover: cover.flower, geometry: flowerGeometry(), density: 0.3, size: [0.9, 0.7], tint: (c, rand) => c.set(petals[Math.floor(rand() * petals.length)]) },
  ];
  const CELL = 16;
  const rand = random(41);
  const m = new THREE.Object3D();
  const tint = new THREE.Color();
  const cells = [];
  const group = new THREE.Group();
  /** share(kind, x, z): how likely something grows there. height(x, z): the ground. */
  function plantCell(cx, cz, share, height) {
    const meshes = [];
    for (const kind of kinds) {
      const spots = [];
      for (let i = 0; i < kind.density * CELL * CELL; i++) {
        const x = cx + rand() * CELL, z = cz + rand() * CELL;
        if (rand() < share(kind, x, z)) spots.push([x, z]);
      }
      if (!spots.length) continue;
      const mesh = new THREE.InstancedMesh(kind.geometry, material, spots.length);
      spots.forEach(([x, z], i) => {
        m.position.set(x, height(x, z), z);
        m.rotation.y = rand() * 6.3;
        m.scale.setScalar(kind.size[0] + rand() * kind.size[1]);
        m.updateMatrix();
        mesh.setMatrixAt(i, m.matrix);
        mesh.setColorAt(i, kind.tint(tint, rand));
      });
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      mesh.userData.all = spots.length;
      mesh.userData.own = true;
      group.add(mesh);
      meshes.push(mesh);
    }
    const x = cx + CELL / 2, z = cz + CELL / 2;
    if (meshes.length) cells.push({ x, y: height(x, z), z, meshes });
  }
  const onHills = (kind, x, z) => {
    const free = !land.near(x, z).some((c) => (c.r ?? 0) > 1.2 && Math.hypot(x - c.x, z - c.z) < c.r);
    return free ? kind.cover[Math.round(z + half) * n + Math.round(x + half)] : 0;
  };
  for (let cx = -half; cx < half; cx += CELL) for (let cz = -half; cz < half; cz += CELL) plantCell(cx, cz, onHills, land.ground);
  return {
    group,
    show({ x, y, z }) {
      for (const cell of cells) {
        const visible = Math.hypot(cell.x - x, cell.y - y, cell.z - z) < PLANT_REACH + CELL * 0.7;
        for (const mesh of cell.meshes) mesh.visible = visible;
      }
    },
    setShare(share) {
      for (const cell of cells) for (const mesh of cell.meshes) mesh.count = Math.ceil(mesh.userData.all * share);
    },
  };
}

function createIce(ice) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#a5d3e8';
  ctx.fillRect(0, 0, 512, 512);
  const rand = random(19);
  for (let i = 0; i < 46; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + rand() * 0.5})`;
    ctx.lineWidth = 0.8 + rand() * 2.4;
    ctx.beginPath();
    let x = rand() * 512, y = rand() * 512, a = rand() * 6.3;
    ctx.moveTo(x, y);
    for (let k = 0; k < 7; k++) {
      a += (rand() - 0.5) * 1.1;
      x += Math.cos(a) * 34;
      y += Math.sin(a) * 34;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(ice.r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.12, metalness: 0.15 }));
  mesh.position.set(ice.x, ice.y + 0.03, ice.z);
  mesh.receiveShadow = true;
  return mesh;
}

// Low, soft patches of fog that drift over the swamp
function createMist(land, { x, z }, time) {
  const COUNT = 60, rand = random(29), m = new THREE.Object3D();
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float uTime; varying vec2 vUv; varying float vFar, vSeed;
      void main() {
        vUv = uv * 2.0 - 1.0;
        vec4 at = instanceMatrix * vec4(position, 1.0);
        vSeed = instanceMatrix[3].x;
        at.xz += vec2(sin(uTime * 0.11 + vSeed), cos(uTime * 0.09 + vSeed * 1.7)) * 3.0;
        at.y += sin(uTime * 0.3 + vSeed) * 0.15;
        vec4 mv = modelViewMatrix * at;
        vFar = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 vUv; varying float vFar, vSeed; uniform float uTime;
      void main() {
        float r = length(vUv);
        float wave = 0.75 + 0.25 * sin(vUv.x * 5.0 + vSeed + uTime * 0.2) * sin(vUv.y * 4.0 - vSeed);
        gl_FragColor = vec4(0.8, 0.86, 0.74, pow(max(0.0, 1.0 - r), 1.4) * 0.34 * wave * smoothstep(1.5, 9.0, vFar) * smoothstep(95.0, 50.0, vFar));
        ${asLight()}
      }`,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, COUNT);
  for (let i = 0, tries = 0; i < COUNT && tries < 4000; tries++) {
    const a = rand() * 6.28, out = Math.sqrt(rand()) * 78, px = x + Math.cos(a) * out, pz = z + Math.sin(a) * out;
    if (Math.hypot(px, pz) > land.rim - 8 || land.biomes(px, pz).swamp < 0.6) continue;
    m.position.set(px, land.height(px, pz) + 0.5 + rand() * 0.7, pz);
    m.scale.set(13 + rand() * 12, 1, 9 + rand() * 10);
    m.rotation.y = rand() * 6;
    m.updateMatrix();
    mesh.setMatrixAt(i++, m.matrix);
  }
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

function createSmoke(crater) {
  const COUNT = 18;
  const material = softEdge(new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.6, depthWrite: false }));
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), material, COUNT);
  mesh.frustumCulled = false;
  const m = new THREE.Object3D();
  const c = new THREE.Color();
  const dark = new THREE.Color('#4a3f42'), pale = new THREE.Color('#a8948c');
  return {
    mesh,
    update(seconds) {
      for (let i = 0; i < COUNT; i++) {
        const t = (seconds * 0.035 + i / COUNT) % 1;
        m.position.set(crater.x + t * t * 20 + Math.sin(i * 5.1 + t * 4) * (1.2 + t * 3), crater.y + 1.5 + t * 36, crater.z - t * t * 9 + Math.cos(i * 3.7 + t * 3) * (1.2 + t * 3));
        m.rotation.set(i, seconds * 0.05 + i, 0);
        m.scale.setScalar((2.2 + t * 6.5) * smooth(0, 0.08, t) * smooth(1, 0.75, t));
        m.updateMatrix();
        mesh.setMatrixAt(i, m.matrix);
        mesh.setColorAt(i, c.copy(dark).lerp(pale, t));
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}


const NEAR = 100, FAR = 190; // metres from the opening where a cave is made ready, and where it is forgotten again

/** warm(what, camera, scene): gets materials ready, see post.js. */
export function createLandView(renderer, land, warm = () => {}) {
  const { biomes, lands } = land; let arena = null, last = 0;
  const frame = createFrame(renderer, {
    sky: land.sky,
    moodAt(x, y, z) {
      const cave = land.within(x, y, z), c = cave?.caves.sample(x, z), under = cave ? smooth(-1, 8, c.inside) : 0, high = cave ? 0 : smooth(14, 34, y - land.height(x, z)), open = (1 - under) * (1 - high), share = lands(x, z), b = biomes(x, z);
      for (const name in share) share[name] *= open;
      if (high) share.sky = high;
      if (arena && !cave) { const [k, mood] = arena.mood(x, z); if (k) { for (const name in share) share[name] *= 1 - k; share[mood] = k; } }
      if (cave) { const own = cave.caves.shares(x, z)[cave.look]; share[cave.look] = own * under; share.tunnel = (1 - own) * under; }
      return { share, under, snowing: b.snow * open + (cave?.look === 'icecave' ? under * 0.12 : 0), burning: b.volcano * open + (cave?.look === 'magma' ? under * 0.7 : 0), leaves: b.forest * open + (lands(x, z).blossom ?? 0) * open, dust: (b.desert + b.canyon * 0.4) * open };
    },
  });
  const { scene, time } = frame, survey = surveyGround(land), plants = createPlants(land, survey, time), gone = new Set(), things = createProps(land.props, gone), hills = new THREE.Group();
  const smokes = land.pools.filter((p) => p.r > 8).map(createSmoke);
  hills.add(createGround(land, survey), things.group, plants.group, createLava({ pools: land.pools }, time), createWater(land.waters.slice(1).map((w) => ({ ...w, r: w.r + 0.9 })), time, false), ...land.ponds.filter((p) => p.ice).map(createIce), ...smokes.map((s) => s.mesh));
  still(hills); if (land.arena) arena = createArena(hills, land.arena, time);
  scene.add(hills);
  for (const s of land.sites) if (likeOf(s.biome) === 'swamp') hills.add(createMist(land, s, time));
  const mills = land.props.filter((p) => p.kind === 'windmill').map((mill) => {
    const sails = windmillSails().build(), axle = new THREE.Group();
    axle.position.set(mill.x, mill.y, mill.z);
    axle.rotation.y = mill.yaw;
    sails.position.set(0, 7.6, -2.7);
    axle.add(sails);
    hills.add(axle);
    return sails;
  });
  // The closest fires or crystals light up whoever stands by them. They are always here, so that nothing has to be worked out anew on the way into a cave.
  const lamps = [0, 1].map(() => new THREE.PointLight('#ffffff', 0, 12, 1.6));
  scene.add(...lamps);
  // From afar an opening is only dark
  const gloom = new THREE.MeshBasicMaterial({ color: '#0c0a10', side: THREE.BackSide }), round = new THREE.BoxGeometry(6.4, 4.9, 4.4), veils = new Map(land.caves.map(({ cave, cave: { mouth: m } }) => { const v = new THREE.Mesh(round, gloom); v.position.set(m.x + m.dx, m.y + 1.85, m.z + m.dz); v.rotation.y = Math.atan2(m.dx, m.dz); scene.add(v); return [cave, v]; }));
  const caves = new Map(); let work = null;
  const begin = (cave) => { work = { cave, steps: caveMaker(cave, survey, time, gone) }; }, toMouth = (cave, x, z) => Math.hypot(cave.mouth.x - x, cave.mouth.z - z);
  const finish = (part) => { caves.set(part.zone, part); part.group.visible = false; scene.add(part.group); };
  /** Makes the caves that somebody comes close to, a little in every picture, long before they get there. */
  function dig({ x, y, z }, dt) {
    const inside = land.within(x, y, z);
    for (const [cave, part] of caves) if (cave !== inside && toMouth(cave, x, z) > FAR) { scene.remove(part.group); part.dispose(); caves.delete(cave); }
    if (inside && !caves.has(inside)) { if (work?.cave !== inside) begin(inside); let step; do step = work.steps.next(); while (!step.done); finish(step.value); work = null; } // somebody who was put there
    if (!work) { const next = land.caves.map((d) => d.cave).filter((c) => !caves.has(c) && toMouth(c, x, z) < NEAR).sort((a, b) => toMouth(a, x, z) - toMouth(b, x, z))[0]; if (!next) return; begin(next); }
    const until = performance.now() + (toMouth(work.cave, x, z) < 30 ? 14 : 4); let step; do step = work.steps.next(); while (!step.done && performance.now() < until);
    if (step.done) { finish(step.value); work = null; }
  }
  return {
    ...frame, survey,
    arena,
    update(seconds) { time.value = seconds; arena?.update(seconds, Math.min(0.1, Math.max(0, seconds - last))); last = seconds; for (const s of mills) s.rotation.z = seconds * 0.55; for (const s of smokes) s.update(seconds); },
    prepare(camera, focus, dt, pixels, hidden = 0) {
      const { x, y, z } = focus, cave = land.within(x, y, z), inside = cave ? cave.caves.sample(x, z).inside : 0;
      dig(focus, dt); frame.prepare(camera, focus, dt, pixels, hidden);
      // Only what can be seen is drawn: a cave from within or in front of its opening, and the hills from everywhere but deep down.
      hills.visible = !cave || inside < 27;
      for (const [zone, v] of veils) v.visible = zone !== cave && !caves.get(zone)?.group.visible;
      for (const [zone, part] of caves) {
        const { mouth: m } = zone, seen = zone === cave || (!cave && toMouth(zone, x, z) < 60 && (camera.position.x - m.x) * m.dx + (camera.position.z - m.z) * m.dz < 9);
        if (!part.warm) { part.group.visible = true; part.warm = true; warm(part.group, camera, scene); } // its materials get ready before they are needed
        part.group.visible = seen; if (seen) part.show(camera, frame.mood.far, dt);
      }
      const part = caves.get(cave), close = part ? part.lights.filter((l) => Math.abs(l.x - x) < 20 && Math.abs(l.z - z) < 20).map((l) => ({ l, far: Math.hypot(l.x - x, l.y - y - 1, l.z - z) })).sort((a, b) => a.far - b.far) : [];
      lamps.forEach((lamp, i) => { const at = close[i]; lamp.intensity = at ? 9 * at.l.power * smooth(at.l.reach * 1.5, 1, at.far) * smooth(0, 8, inside) : 0; if (at) { lamp.position.set(at.l.x, at.l.y, at.l.z); lamp.color.copy(at.l.color); } });
      if (hills.visible) { plants.show(camera.position); things.show(camera.position, frame.mood.far); }
    },
    /** Takes something out of the picture that was picked up, or puts it back. */
    hide(id, off) { if (gone.has(id) === off) return; if (off) gone.add(id); else gone.delete(id); things.changed(id); for (const part of caves.values()) part.changed(id); },
    setGrass(share) { plants.setShare(share); },
    dispose() { arena?.dispose(); for (const part of caves.values()) part.dispose(); round.dispose(); gloom.dispose(); things.dispose(); frame.dispose(); },
  };
}
