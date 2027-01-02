// What every place shares: sky, haze, light, shadows, weather, and all the still things in it, each finish in one mesh.
import * as THREE from 'three';
import { FINISH } from '../art/kit.js';
import { mix, random, smooth } from '../art/noise.js';
import { asLight } from '../art/post.js';
import { PROPS } from '../art/props.js';

export const SUN = new THREE.Vector3(-0.7, 0.66, 0.3).normalize();

// How each biome looks: haze and its distances, sky from top to horizon, and light.
export const MOODS = {
  meadow: { fog: '#d9cfae', near: 40, far: 150, top: '#3f7fae', middle: '#9cc4c4', low: '#f3d9a4', sun: '#ffdca6', power: 3.4, fill: 0.6 },
  forest: { fog: '#b5c08c', near: 20, far: 105, top: '#5a98a8', middle: '#a9c9a4', low: '#e9e0a0', sun: '#ffe2a0', power: 3.9, fill: 1.0 },
  snow: { fog: '#cfdcec', near: 26, far: 135, top: '#4478b8', middle: '#a4c6e6', low: '#eef2f6', sun: '#fff0dc', power: 2.7, fill: 0.7 },
  // A slight fog lies over the swamp.
  swamp: { fog: '#93a183', near: 7, far: 78, top: '#5f8a86', middle: '#9db39a', low: '#d0cf9c', sun: '#f4e2a8', power: 2.5, fill: 0.95 },
  canyon: { fog: '#dba67c', near: 38, far: 155, top: '#3f7fb4', middle: '#a4c4c8', low: '#f8c896', sun: '#ffd09a', power: 3.7, fill: 0.65 },
  volcano: { fog: '#96604e', near: 24, far: 120, top: '#4a3c50', middle: '#a0604e', low: '#f0a05c', sun: '#ffae78', power: 2.8, fill: 0.7 },
  desert: { fog: '#ecc890', near: 45, far: 165, top: '#3f86b8', middle: '#9cc8cc', low: '#fbdc9c', sun: '#ffd890', power: 3.7, fill: 0.65 },
  // And the stranger lands
  blossom: { fog: '#f0d4d4', near: 34, far: 140, top: '#5a9ac4', middle: '#c4d0e0', low: '#fbd8d4', sun: '#ffe2cc', power: 3.3, fill: 0.75 },
  autumn: { fog: '#dcb684', near: 24, far: 112, top: '#5f8fa4', middle: '#c8c0a0', low: '#f6c888', sun: '#ffc880', power: 3.6, fill: 0.85 },
  jungle: { fog: '#8fb48a', near: 14, far: 88, top: '#3f8f9c', middle: '#8cc49c', low: '#d8e8a4', sun: '#fff0b0', power: 3.5, fill: 1.05 },
  savanna: { fog: '#e6cf96', near: 34, far: 150, top: '#4f94c0', middle: '#c8d0b4', low: '#fbe0a0', sun: '#ffd890', power: 3.8, fill: 0.8 },
  gloom: { fog: '#7c868a', near: 8, far: 76, top: '#3f4a58', middle: '#77848c', low: '#a8aca4', sun: '#d8e0e4', power: 1.7, fill: 0.95 },
  // Where the world ends, before and after its boss has fallen
  end: { fog: '#3a1c24', near: 30, far: 190, top: '#0d0a18', middle: '#33162a', low: '#c8502a', sun: '#ffa070', power: 1.9, fill: 0.62, shine: 0.5 },
  dawn: { fog: '#f0cf9c', near: 50, far: 200, top: '#3f86c8', middle: '#b8d0d8', low: '#ffe0a0', sun: '#ffe2a8', power: 4.0, fill: 0.85 },
  // Up on the owls' island, with a view over the whole valley
  sky: { fog: '#c2d9e8', near: 60, far: 185, top: '#2f6fb8', middle: '#8cc4e8', low: '#f4e6cc', sun: '#fff0cc', power: 3.5, fill: 0.75 },
  // Below the ground, the sun stands for a faint light from above.
  tunnel: { fog: '#2a2630', near: 6, far: 60, top: '#4478b8', middle: '#a4c6e6', low: '#e6e2d8', sun: '#c8c4e0', power: 0.9, fill: 0.5, shine: 0.3 },
  crystal: { fog: '#33276a', near: 10, far: 68, top: '#2a2050', middle: '#33276a', low: '#4a3a90', sun: '#b8b4ff', power: 1.3, fill: 0.75, shine: 0.45 },
  colony: { fog: '#4a2c1c', near: 8, far: 60, top: '#4a2c1c', middle: '#4a2c1c', low: '#6a4028', sun: '#ffcf94', power: 1.5, fill: 0.7, shine: 0.35 },
  icecave: { fog: '#4f8cb8', near: 10, far: 72, top: '#2f6a9a', middle: '#4f8cb8', low: '#9cd4f0', sun: '#d8f0ff', power: 1.5, fill: 0.85, shine: 0.6 },
  magma: { fog: '#5c2416', near: 8, far: 66, top: '#3a1610', middle: '#5c2416', low: '#a0482c', sun: '#ffb084', power: 1.2, fill: 0.7, shine: 0.35 },
  goldmine: { fog: '#4a3414', near: 8, far: 64, top: '#33240f', middle: '#4a3414', low: '#7a5a24', sun: '#ffe0a0', power: 1.4, fill: 0.72, shine: 0.45 },
  grotto: { fog: '#1c4e58', near: 9, far: 66, top: '#16343f', middle: '#1c4e58', low: '#3f8a84', sun: '#b8f4ff', power: 1.2, fill: 0.74, shine: 0.5 },
  roots: { fog: '#3c2c1a', near: 8, far: 62, top: '#2a2014', middle: '#3c2c1a', low: '#6a5a34', sun: '#ffe0a8', power: 1.25, fill: 0.74, shine: 0.4 },
  crypt: { fog: '#2c2a38', near: 8, far: 62, top: '#1c1a26', middle: '#2c2a38', low: '#4a4458', sun: '#c8c0ec', power: 1.15, fill: 0.62, shine: 0.34 },
  shrooms: { fog: '#1f4a50', near: 8, far: 64, top: '#1a3a48', middle: '#1f4a50', low: '#3a7a70', sun: '#a8ffdc', power: 1.1, fill: 0.7, shine: 0.4 },
};
const ALOFT = { shine: 0.6 }; // how much light comes from the sky itself, unless a mood says otherwise
for (const [name, mood] of Object.entries(MOODS)) MOODS[name] = { ...ALOFT, ...mood };
for (const mood of Object.values(MOODS)) for (const key of ['fog', 'top', 'middle', 'low', 'sun']) mood[key] = new THREE.Color(mood[key]);

function createSky() {
  const uniforms = { uTop: { value: new THREE.Color() }, uMiddle: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: SUN } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 uTop, uMiddle, uLow, uSun;
      void main() {
        vec3 dir = normalize(vDir);
        float h = max(0.0, dir.y);
        vec3 c = mix(uLow, uMiddle, min(1.0, h * 3.2));
        c = mix(c, uTop, clamp((h - 0.2) * 1.5, 0.0, 1.0));
        float glow = max(0.0, dot(dir, uSun));
        c = mix(c, vec3(1.0, 0.9, 0.62), pow(glow, 6.0) * 0.5) + vec3(1.0, 0.85, 0.5) * pow(glow, 600.0) * 3.0;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  sky.scale.setScalar(170);
  return { sky, uniforms };
}

// All still things share one mesh per finish. Each view and each shadow skips what it can't see.
// Where the hero is, seen from the camera that is drawing now.
const heroInView = { value: new THREE.Vector3() }, around = { value: 1 }, hiding = { value: 0 }; // hiding: whether something solid is in between. around: how much wider and higher than the hero one can look through

/** Leaves, walls and hills between the camera and its hero turn see-through, dot by dot. near: also what is right in front of the lens. */
export function seeThrough(finish, near = true) {
  const material = finish.clone();
  const own = finish.onBeforeCompile;
  material.customProgramCacheKey = () => `see-through ${near} ${finish.customProgramCacheKey()}`;
  material.onBeforeCompile = (shader) => {
    own.call(finish, shader);
    shader.uniforms.uHero = heroInView; shader.uniforms.uAround = around; shader.uniforms.uHidden = hiding;
    if (finish.isMeshBasicMaterial) { // the others know this already
      shader.vertexShader = `varying vec3 vViewPosition;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\nvViewPosition = -mvPosition.xyz;');
      shader.fragmentShader = `varying vec3 vViewPosition;\n${shader.fragmentShader}`;
    }
    shader.fragmentShader = `uniform vec3 uHero; uniform float uAround, uHidden;\n${shader.fragmentShader}`.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float heroFar = length(uHero);
      vec3 toHero = uHero / heroFar;
      float along = dot(-vViewPosition, toHero);
      vec3 off = -vViewPosition - toHero * along;
      off.x /= uAround; off.y /= off.y > 0.0 ? uAround : ${near ? '1.0' : '0.5'}; // the ground in front of the feet stays
      float aside = length(off) / mix(0.5, 1.5, along / heroFar);
      float solid = max(smoothstep(0.65, 1.0, aside), smoothstep(heroFar - 1.3, heroFar - 0.7, along))${near ? ' * smoothstep(0.5, 1.6, length(vViewPosition))' : ''};
      ${near ? '' : 'solid = mix(1.0, solid, uHidden);'}
      float dots = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (solid < 0.999 && solid <= dots) discard;`);
  };
  return material;
}

const NEARBY = 28, WHITE = new THREE.Color('#ffffff'); // metres
const SMALL = new Set(['lootsack', 'mushroom', 'glowshroom', 'bush', 'drybush', 'barrel', 'log', 'bones', 'railing', 'lantern', 'fence', 'torch', 'bouncecap', 'icicle', 'reeds', 'lilypads', 'stump']);

export const createProps = (list, gone) => { const work = propsMaker(list, gone); let step; do step = work.next(); while (!step.done); return step.value; };
/** The same in small steps, for a place that is made while the game runs. gone: the finds that are not there now, by their ids. Call changed(id) after a change to it. */
export function* propsMaker(list, gone = new Set()) {
  const models = new Map();
  const totals = new Map();
  const uses = [];
  for (const prop of list) {
    const key = [prop.kind, prop.seed, prop.look, prop.w, prop.d, prop.wide, prop.kind === 'ruin' ? prop.tall : ''].join();
    if (!models.has(key)) { let model = null; try { model = PROPS[prop.kind](prop).geometries(true); } catch (e) { console.error(`This cannot be drawn and is left out: ${key}`, e); } models.set(key, model); yield; }
    if (models.get(key)) uses.push({ prop, key }); // one thing that fails does not take the whole world with it
  }
  const count = (finish) => {
    if (!totals.has(finish)) totals.set(finish, { instances: 0, vertices: 0, indices: 0 });
    return totals.get(finish);
  };
  for (const [key, model] of models) {
    if (!model) { models.delete(key); continue; }
    for (const [finish, g] of model) {
      count(finish).vertices += g.attributes.position.count;
      count(finish).indices += g.index.count;
    }
  }
  for (const { key } of uses) for (const finish of models.get(key).keys()) count(finish).instances++;

  const group = new THREE.Group();
  const meshes = new Map();
  for (const [finish, t] of totals) {
    const mesh = new THREE.BatchedMesh(t.instances, t.vertices, t.indices, seeThrough(FINISH[finish]));
    mesh.sortObjects = false;
    mesh.castShadow = finish !== 'glow' && finish !== 'leafy';
    mesh.receiveShadow = finish !== 'glow';
    mesh.frustumCulled = false;
    meshes.set(finish, mesh);
    group.add(mesh);
  }
  const cells = new Map(); // what stands close together is shown and hidden together
  const ids = new Map(), finds = new Map(), here = (p) => !gone.has(p[2]);
  const m = new THREE.Object3D();
  const tint = new THREE.Color();
  const rand = random(88);
  let placed = 0;
  for (const { prop, key } of uses) {
    if (++placed % 60 === 0) yield;
    if (!ids.has(key)) ids.set(key, new Map([...models.get(key)].map(([finish, g]) => [finish, meshes.get(finish).addGeometry(g)])));
    m.position.set(prop.x, prop.y, prop.z);
    m.rotation.set(prop.hangs ? Math.PI : prop.tilt ?? 0, prop.yaw, 0, prop.tilt ? 'YXZ' : 'XYZ');
    m.scale.setScalar(prop.scale);
    if (prop.kind === 'basalt') m.scale.y = prop.tall;
    m.updateMatrix();
    const natural = ['oak', 'tree', 'pine', 'snowpine', 'bush', 'boulder', 'basalt', 'cactus', 'palm', 'mangrove', 'spire', 'clay'].includes(prop.kind);
    const v = natural && !prop.tint ? 0.86 + rand() * 0.24 : 1;
    const reach = SMALL.has(prop.kind) ? 85 : 172, place = [reach, Math.floor(prop.x / NEARBY), Math.floor(prop.z / NEARBY)].join();
    if (!cells.has(place)) cells.set(place, { x: 0, z: 0, reach, shown: true, parts: [] });
    const cell = cells.get(place);
    for (const [finish, id] of ids.get(key)) {
      const mesh = meshes.get(finish);
      const instance = mesh.addInstance(id);
      mesh.setMatrixAt(instance, m.matrix);
      mesh.setColorAt(instance, prop.tint ? tint.set(prop.tint).lerp(WHITE, 0.25).multiplyScalar(1.35) : tint.setRGB(v, v, v));
      const part = [mesh, instance, prop.find]; cell.parts.push(part);
      if (prop.find) { if (!finds.has(prop.find)) finds.set(prop.find, { cell, parts: [] }); finds.get(prop.find).parts.push(part); if (!here(part)) mesh.setVisibleAt(instance, false); }
    }
  }
  for (const [place, cell] of cells) {
    const [, i, j] = place.split(',').map(Number);
    cell.x = (i + 0.5) * NEARBY;
    cell.z = (j + 0.5) * NEARBY;
  }
  return {
    group,
    changed(id) { const f = finds.get(id); if (f) for (const part of f.parts) part[0].setVisibleAt(part[1], f.cell.shown && here(part)); },
    dispose() { for (const mesh of meshes.values()) { mesh.dispose(); mesh.material.dispose(); } },
    /** Leaves out what the haze hides anyway, and small things far away. */
    show({ x, z }, haze) {
      for (const cell of cells.values()) {
        const shown = Math.hypot(cell.x - x, cell.z - z) < Math.min(cell.reach, haze + 12) + NEARBY * 0.71;
        if (shown === cell.shown) continue;
        cell.shown = shown;
        for (const part of cell.parts) part[0].setVisibleAt(part[1], shown && here(part));
      }
    },
  };
}

// One cloud of specks that travels with the camera: snow, sparks, falling leaves, sand or pollen.
function createWeather(time) {
  const COUNT = 900, BOX = 26;
  const rand = random(17);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: COUNT * 3 }, () => rand() * BOX), 3));
  g.setAttribute('chance', new THREE.Float32BufferAttribute(Float32Array.from({ length: COUNT }, () => rand()), 1));
  const uniforms = { uTime: time, uCentre: { value: new THREE.Vector3() }, uSnow: { value: 0 }, uFire: { value: 0 }, uForest: { value: 0 }, uSand: { value: 0 }, uPixels: { value: 1 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uSnow, uFire, uForest, uSand, uPixels; uniform vec3 uCentre;
      attribute float chance; varying vec4 vColor;
      const float BOX = ${BOX.toFixed(1)};
      void main() {
        // Each speck is snow, a spark, a leaf, sand or pollen, depending on where the camera is.
        float kind = fract(chance * 7.31);
        vec3 speed; float size; float alpha;
        float wobble = sin(uTime * 1.3 + chance * 40.0);
        if (kind < uSnow) { speed = vec3(0.7, -1.9 - chance, 0.4); size = 34.0 + chance * 34.0; vColor = vec4(1.0, 1.0, 1.0, 0.9); alpha = 1.0; }
        else if (kind < uSnow + uFire) { speed = vec3(0.5, 1.1 + chance, 0.2); size = 26.0 + chance * 22.0; vColor = vec4(1.0, 0.45 + chance * 0.3, 0.12, 1.0); alpha = step(chance, 0.4) * (0.6 + 0.4 * sin(uTime * 7.0 + chance * 90.0)); }
        else if (kind < uSnow + uFire + uForest) { speed = vec3(0.5, -0.75, 0.25); size = 50.0 + chance * 40.0; vColor = vec4(mix(vec3(0.78, 0.62, 0.2), vec3(0.5, 0.66, 0.25), fract(chance * 31.0)), 0.95); alpha = step(chance, 0.16); }
        else if (kind < uSnow + uFire + uForest + uSand) { speed = vec3(4.2 + chance * 2.0, -0.1, 1.4); size = 15.0 + chance * 14.0; vColor = vec4(1.0, 0.84, 0.55, 0.6); alpha = step(chance, 0.5); }
        else { speed = vec3(0.25, 0.1, 0.12); size = 24.0; vColor = vec4(1.0, 0.92, 0.62, 0.75); alpha = step(chance, 0.14) * (0.5 + 0.5 * sin(uTime * 1.6 + chance * 70.0)); }
        vec3 p = position + speed * uTime + vec3(wobble, 0.0, cos(uTime + chance * 30.0)) * 0.5;
        p = mod(p - uCentre + BOX * 0.5, BOX) - BOX * 0.5 + uCentre;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float edge = smoothstep(BOX * 0.5, BOX * 0.36, length(p - uCentre));
        vColor.a *= alpha * edge * smoothstep(1.0, 2.5, -mv.z);
        gl_PointSize = clamp(size * uPixels / -mv.z, 1.0, 26.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec4 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(pow(vColor.rgb, vec3(2.2)) * (vColor.r > vColor.b * 3.0 ? 3.0 : 1.0), vColor.a * smoothstep(1.0, 0.35, d));
      }`,
  }));
  points.frustumCulled = false;
  return { points, uniforms };
}

/** falls: { x, y, z, top } where lava pours down from a ceiling. */
export function createLava({ pools, stream = [], falls = [] }, time) {
  const positions = [], index = [];
  for (const p of pools) {
    const start = positions.length / 3;
    positions.push(p.x, p.y, p.z);
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      positions.push(p.x + Math.cos(a) * (p.r + 0.9), p.y, p.z + Math.sin(a) * (p.r + 0.9));
      if (i) index.push(start, start + i + 1, start + i);
    }
  }
  stream.forEach((s, i) => {
    const a = stream[Math.max(0, i - 1)], b = stream[Math.min(stream.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l, k = positions.length / 3;
    for (const side of [-1, 1]) positions.push(s.x + nx * side * 1.65, s.y, s.z + nz * side * 1.65);
    if (i) index.push(k - 2, k, k - 1, k - 1, k, k + 1);
  });
  for (const { x, y, z, top } of falls) {
    const first = positions.length / 3, rows = 7, sides = 14;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, t = j / rows, r = (0.55 + 0.75 * (1 - t) ** 4 + 0.5 * t ** 3) * (1 + 0.16 * Math.sin(a * 3 + 1));
      positions.push(x + Math.cos(a) * r, mix(y - 0.05, top + 0.8, t), z + Math.sin(a) * r);
      if (i && j) {
        const k = first + j * (sides + 1) + i;
        index.push(k, k - 1, k - sides - 2, k, k - sides - 2, k - sides - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: time }, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vPos;
      void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vPos; uniform float uTime;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        // Height pushes the pattern along, so it runs downhill in the stream.
        vec2 p = vPos.xz * 0.9 + vec2(vPos.y * 0.8 + uTime * 0.25, uTime * 0.12);
        float n = noise(p + 2.0 * noise(p * 0.7 - uTime * 0.1)) * 0.65 + noise(p * 2.7) * 0.35;
        float crack = 1.0 - smoothstep(0.0, 0.16, abs(n - 0.5));
        vec3 c = mix(vec3(0.42, 0.07, 0.03), vec3(0.95, 0.3, 0.05), smoothstep(0.3, 0.68, n));
        c = mix(c, vec3(1.0, 0.8, 0.3), crack * (0.65 + 0.35 * sin(uTime * 1.5 + n * 12.0)));
        gl_FragColor = vec4(pow(c, vec3(2.2)) * (1.3 + 3.2 * smoothstep(0.45, 0.95, c.g + crack * 0.2)), 1.0); // bright enough to glow
      }`,
  }));
}

/** Ponds, and what pours down into some of them. ponds: { x, y, z, r }, with fall and top. */
export function createWater(ponds, time, below) {
  const positions = [], flow = [], index = [];
  // flow: across, down (in metres), how much foam there is: 2 and more is still water, with the distance to its rim. edge: 0 where it frays out.
  const vertex = (x, y, z, across, down, foam, edge = 1) => { positions.push(x, y, z); flow.push(across, down, foam, edge); return positions.length / 3 - 1; };
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  const pond = (x, y, z, r) => {
    const middle = vertex(x, y, z, x, z, 3);
    let last = null;
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2, out = r * (1 + 0.06 * Math.sin(a * 3 + x));
      const inner = vertex(x + Math.cos(a) * out * 0.7, y, z + Math.sin(a) * out * 0.7, x + Math.cos(a) * out * 0.7, z + Math.sin(a) * out * 0.7, 2.7), outer = vertex(x + Math.cos(a) * out, y, z + Math.sin(a) * out, x + Math.cos(a) * out, z + Math.sin(a) * out, 2);
      if (last) { index.push(middle, inner, last[0]); quad(last[0], inner, outer, last[1]); }
      last = [inner, outer];
    }
  };
  for (const p of ponds) {
    pond(p.x, p.y, p.z, p.r);
    if (!p.fall) continue;
    const top = p.top + 0.6, rows = 8, sides = 18, first = positions.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2, t = j / rows, r = (0.5 + 0.5 * t ** 5 + 0.25 * (1 - t) ** 3) * (1 + 0.14 * Math.sin(a * 3 + p.x));
      vertex(p.x + Math.cos(a) * r, mix(top, p.y, t), p.z + Math.sin(a) * r, (i / sides) * 4, t * (top - p.y), smooth(0.8, 1, t), smooth(0.02, 0.3, t));
      if (i && j) { const k = first + j * (sides + 1) + i; quad(k, k - 1, k - sides - 2, k - sides - 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 4));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: time }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 flow; varying vec4 vFlow; varying float vFar;
      void main() { vFlow = flow; vec4 at = modelViewMatrix * vec4(position, 1.0); vFar = -at.z; gl_Position = projectionMatrix * at; }`,
    fragmentShader: `varying vec4 vFlow; varying float vFar; uniform float uTime;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec3 deep = ${below ? 'vec3(0.05, 0.42, 0.52)' : 'vec3(0.2, 0.5, 0.56)'}, pale = vec3(0.86, 0.98, 1.0), c;
        float a;
        if (vFlow.z > 1.5) {
          // Still water, with rings that run out from the middle and a pale rim
          float rim = smoothstep(2.25, 2.0, vFlow.z);
          float n = noise(vFlow.xy * 1.4 + uTime * 0.35) * 0.6 + noise(vFlow.xy * 3.1 - uTime * 0.5) * 0.4;
          float glint = smoothstep(0.6, 0.78, n);
          c = mix(deep, pale, glint * 0.5 + rim * 0.55);
          a = 0.72 + rim * 0.2;
        } else {
          float fall = vFlow.y * 0.55 - uTime * 2.4;
          float n = noise(vec2(vFlow.x * 3.2, fall)) * 0.6 + noise(vec2(vFlow.x * 8.0, fall * 1.7)) * 0.4;
          float streak = smoothstep(0.38, 0.75, n);
          float foam = clamp(vFlow.z, 0.0, 1.0) * (0.55 + 0.45 * noise(vec2(vFlow.x * 5.0, fall * 2.6)));
          c = mix(mix(deep, vec3(0.45, 0.8, 0.88), 0.55), pale, max(streak * 0.85, foam));
          a = mix(0.42, 0.88, max(streak, foam)) * smoothstep(0.3, 1.6, vFar) * smoothstep(0.0, 0.16, vFlow.w - 0.14 * n); // thin for a camera right in front of it
        }
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 3;
  return mesh;
}

/** For what never moves: works out where it is once, and not again for every picture. */
export function still(group) {
  group.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  group.updateMatrixWorld(true);
  return group;
}

const COLORS = ['fog', 'top', 'middle', 'low', 'sun'], NUMBERS = ['near', 'far', 'power', 'fill', 'shine'];

/** A scene with sky, sun, haze and weather. moodAt(x, y, z): the share of each mood there, and what falls from the sky. */
export function createFrame(renderer, { moodAt, first = 'meadow', deep = false, sky: climate = null }) {
  const veil = climate && new THREE.Color(climate.tint[0]);
  const scene = new THREE.Scene(), time = { value: 0 }, { sky, uniforms: skyColors } = createSky();
  const setSky = (m) => { skyColors.uTop.value.copy(m.top); skyColors.uMiddle.value.copy(m.middle); skyColors.uLow.value.copy(m.low); };
  // Everything is lit from the sky itself, so metal and eyes have something to reflect.
  setSky(MOODS[deep ? first : 'meadow']);
  const skyOnly = new THREE.Scene(), floor = new THREE.Mesh(new THREE.CircleGeometry(160, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: deep ? MOODS[first].fog : '#6b6a3e' }));
  floor.position.y = -4;
  skyOnly.add(sky, floor);
  const pmrem = new THREE.PMREMGenerator(renderer), light = pmrem.fromScene(skyOnly, 0, 0.1, 400);
  scene.environment = light.texture;
  pmrem.dispose();
  scene.add(sky);
  scene.fog = new THREE.Fog('#d9cfae', 40, 150);
  const fill = new THREE.HemisphereLight('#bcd8ff', '#7a6a3c', 0.6), sun = new THREE.DirectionalLight('#ffdca6', 3.4), REACH = 30;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 110 });
  const weather = createWeather(time);
  scene.add(fill, sun, sun.target, weather.points);
  const fresh = () => Object.fromEntries([...COLORS.map((k) => [k, MOODS[first][k].clone()]), ...NUMBERS.map((k) => [k, MOODS[first][k]]), ['snowing', 0], ['burning', 0], ['leaves', 0], ['dust', 0]]);
  const mood = fresh(), goal = fresh();
  let started = false, turn = 0;
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right), centre = new THREE.Vector3();
  return {
    scene, time, mood, sun, weather, sky,
    /** Sets sky, haze, light and shadows for the camera, which looks at (x, y, z). */
    prepare(camera, { x, y, z, grown: size = 1 }, dt, pixels, hidden = 0) {
      const { share, under = 0, ...falling } = moodAt(x, y, z);
      for (const k of COLORS) goal[k].setRGB(0, 0, 0);
      for (const k of NUMBERS) goal[k] = 0;
      for (const [name, s] of Object.entries(share)) {
        const m = MOODS[name];
        for (const k of COLORS) { goal[k].r += m[k].r * s; goal[k].g += m[k].g * s; goal[k].b += m[k].b * s; }
        for (const k of NUMBERS) goal[k] += m[k] * s;
      }
      if (climate) { // the light over this world, which does not reach into its caves
        const open = 1 - under, by = climate.tint[1] * open; for (const k of COLORS) goal[k].lerp(veil, k === 'sun' ? by * 0.7 : by);
        goal.power *= mix(1, climate.power, open); goal.fill *= mix(1, climate.fill, open); goal.far *= mix(1, climate.far, open); goal.near *= mix(1, climate.far, open);
      }
      Object.assign(goal, falling);
      const k = started ? 1 - Math.exp(-1.6 * dt) : 1;
      started = true;
      for (const key in goal) { if (goal[key].isColor) mood[key].lerp(goal[key], k); else mood[key] = mix(mood[key], goal[key], k); }
      camera.updateMatrixWorld();
      hiding.value = hidden; around.value = Math.max(1, size) * (1 + 1.6 * hidden); heroInView.value.set(x, y + 1, z).applyMatrix4(camera.matrixWorldInverse);
      setSky(mood);
      sky.position.copy(camera.position);
      scene.fog.color.copy(mood.fog); scene.fog.near = mood.near; scene.fog.far = mood.far;
      fill.intensity = mood.fill;
      scene.environmentIntensity = mood.shine;
      sun.color.copy(mood.sun);
      sun.intensity = mood.power;
      if (turn++ % 2 && dt < 0.03) { finish(); return; } // shadows are drawn every other time, which nobody sees
      // The shadow moves in whole texels, so its edges don't crawl.
      const texel = (REACH * 2) / 2048, a = Math.round((x * right.x + y * right.y + z * right.z) / texel) * texel, b = Math.round((x * up.x + y * up.y + z * up.z) / texel) * texel, c = x * SUN.x + y * SUN.y + z * SUN.z;
      centre.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(SUN, c);
      sun.target.position.copy(centre);
      sun.position.copy(centre).addScaledVector(SUN, 60);
      renderer.shadowMap.needsUpdate = true;
      finish();
      function finish() {
        const w = weather.uniforms;
        w.uCentre.value.copy(camera.position);
        w.uSnow.value = mood.snowing; w.uFire.value = mood.burning; w.uForest.value = mood.leaves; w.uSand.value = mood.dust; w.uPixels.value = pixels;
      }
    },
    dispose() {
      light.dispose(); sun.shadow.map?.dispose(); sun.dispose();
      scene.traverse((o) => { if (o.userData.own) { o.geometry?.dispose(); o.material?.dispose?.(); } });
    },
  };
}
