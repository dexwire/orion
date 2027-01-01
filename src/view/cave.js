// Draws a dungeon in the ground: one skin of rock for walls, floors and ceilings, lit by the crystals and fires in it. It is made in small steps while somebody walks towards it.
import * as THREE from 'three';
import { CRYSTAL_COLORS, LILY_COLORS } from '../art/shape.js';
import { noise, smooth } from '../art/noise.js';
import { rocky } from '../art/surface.js';
import { createLava, createWater, propsMaker, seeThrough, still } from './frame.js';

/** Everything in the caves that shines: { x, y, z, color, reach, power }. */
function caveLights(land) {
  const lights = [];
  for (const p of land.props) {
    const up = p.hangs ? -1 : 1;
    if (p.kind === 'crystals') lights.push({ x: p.x, y: p.y + up * 1.1 * p.scale, z: p.z, color: new THREE.Color(CRYSTAL_COLORS[p.seed][0]).lerp(new THREE.Color(CRYSTAL_COLORS[p.seed][1]), 0.25), reach: 3 + 4.6 * p.scale, power: 0.5 + p.scale * 0.75 });
    else if (p.kind === 'torch') lights.push({ x: p.x, y: p.y + 2, z: p.z, color: new THREE.Color('#ff9a3c'), reach: 7.5, power: 1.25 });
    else if (p.kind === 'campfire') lights.push({ x: p.x, y: p.y + 1, z: p.z, color: new THREE.Color('#ff8a34'), reach: 11 * p.scale, power: 1.7 });
    else if (p.kind === 'forge') lights.push({ x: p.x - 0.7, y: p.y + 1.1, z: p.z, color: new THREE.Color('#ff5a1c'), reach: 6, power: 1.7 });
    else if (p.kind === 'glowshroom') lights.push({ x: p.x, y: p.y + 0.7, z: p.z, color: new THREE.Color(p.seed ? '#7affc0' : '#8ac8ff'), reach: 3.6, power: 0.8 });
    else if (p.kind === 'icespikes') lights.push({ x: p.x, y: p.y + p.scale, z: p.z, color: new THREE.Color(['#4fb4ff', '#8ae4ff', '#8a9cff'][p.seed]), reach: 2.6 + 3.6 * p.scale, power: 0.35 + p.scale * 0.5 });
    else if (p.kind === 'icepillar') lights.push({ x: p.x, y: p.y + 3, z: p.z, color: new THREE.Color('#7ad4ff'), reach: 9, power: 0.9 });
    else if (p.kind === 'giantshroom') lights.push({ x: p.x, y: p.y + 3.7 * p.scale, z: p.z, color: new THREE.Color(['#ff7ab0', '#5ce0ff', '#b48aff'][p.seed]), reach: 3.5 + 6 * p.scale, power: 0.6 + p.scale * 0.7 });
    else if (p.kind === 'glowvine') lights.push({ x: p.x, y: p.y - 2 * p.scale, z: p.z, color: new THREE.Color(['#7affc0', '#8ac8ff', '#ff9ad0', '#ffe07a', '#c0a0ff'][p.seed]), reach: 6, power: 1 });
    else if (p.kind === 'bouncecap') lights.push({ x: p.x, y: p.y + 0.9, z: p.z, color: new THREE.Color('#ffc070'), reach: 3.4, power: 0.6 });
    else if (p.kind === 'goldvein') lights.push({ x: p.x, y: p.y + 1.4 * p.scale, z: p.z, color: new THREE.Color('#ffc23c'), reach: 3 + 3.4 * p.scale, power: 0.5 + p.scale * 0.55 });
    else if (p.kind === 'minegate') lights.push({ x: p.x, y: p.y + p.tall - 0.7, z: p.z, color: new THREE.Color('#ffb04a'), reach: 8, power: 1.2 });
    else if (p.kind === 'glowlily') lights.push({ x: p.x, y: p.y + 0.7, z: p.z, color: new THREE.Color(LILY_COLORS[p.seed][0]).lerp(new THREE.Color(LILY_COLORS[p.seed][1]), 0.4), reach: 2.8 + 2.4 * p.scale, power: 0.5 + p.scale * 0.45 });
    else if (p.kind === 'rootpillar') lights.push({ x: p.x, y: p.y + 4, z: p.z, color: new THREE.Color('#8af0b8'), reach: 9, power: 1 });
    else if (p.kind === 'goldpile') lights.push({ x: p.x, y: p.y + 1.6, z: p.z, color: new THREE.Color('#ffd05a'), reach: 6, power: 0.9 });
    else if (p.kind === 'smelter') lights.push({ x: p.x, y: p.y + 2.2, z: p.z, color: new THREE.Color('#ff9a2c'), reach: 10, power: 1.8 });
    else if (p.kind === 'lantern') lights.push({ x: p.x, y: p.y + 1.6, z: p.z, color: new THREE.Color('#ffc46a'), reach: 6, power: 0.9 });
    else if (p.kind === 'delvehut') lights.push({ x: p.x - Math.sin(p.yaw) * 2, y: p.y + 1.1, z: p.z - Math.cos(p.yaw) * 2, color: new THREE.Color('#ffc85c'), reach: 4, power: 0.9 });
    else if (p.kind.startsWith('home.') || ['house', 'gnomehut', 'roost'].includes(p.kind)) lights.push({ x: p.x - Math.sin(p.yaw) * 3, y: p.y + 1.3, z: p.z - Math.cos(p.yaw) * 3, color: new THREE.Color('#ffb85c'), reach: 5, power: 0.9 });
    else if (p.kind === 'burrow') lights.push({ x: p.x - Math.sin(p.yaw) * 2, y: p.y + 1, z: p.z - Math.cos(p.yaw) * 2, color: new THREE.Color('#ffb85c'), reach: 3.4, power: 0.8 });
  }
  for (const w of land.caves.ponds) lights.push({ x: w.x, y: w.y + 1, z: w.z, color: new THREE.Color('#3fd0e8'), reach: w.r + 7, power: w.fall ? 1.5 : 1.1 });
  for (const l of land.caves.lakes) lights.push({ x: l.x, y: l.y + 0.9, z: l.z, color: new THREE.Color('#ff5a14'), reach: l.r + 8, power: l.fall ? 2 : 1.6 });
  for (const l of lights) if (l.color.b < 0.12) l.color.lerp(new THREE.Color('#ffffff'), 0.16); // firelight, not red light
  return lights;
}

const ROCK = {
  tunnel: [new THREE.Color('#5a5058'), new THREE.Color('#7d7078')], crystal: [new THREE.Color('#453e66'), new THREE.Color('#6d6496')],
  colony: [new THREE.Color('#6a5646'), new THREE.Color('#9c866c')], icecave: [new THREE.Color('#4a86b0'), new THREE.Color('#b8def0')], shrooms: [new THREE.Color('#3f4a4a'), new THREE.Color('#6a7a5c')],
  grotto: [new THREE.Color('#2f4a4c'), new THREE.Color('#6a8a72')], marsh: new THREE.Color('#5a6238'), waterfall: new THREE.Color('#4a6458'),
  goldmine: [new THREE.Color('#4a3a2a'), new THREE.Color('#8f7348')], canyon: new THREE.Color('#b0643c'), mine: new THREE.Color('#5a4a3c'),
  roots: [new THREE.Color('#4a3826'), new THREE.Color('#8a6c48')], crypt: [new THREE.Color('#4c4a56'), new THREE.Color('#8a8694')],
  magma: [new THREE.Color('#3a2c2c'), new THREE.Color('#6a4a42')], oak: new THREE.Color('#6a4a30'),
  desert: new THREE.Color('#c4965c'), forest: new THREE.Color('#5a6a3c'), snow: new THREE.Color('#c8d8ea'), volcano: new THREE.Color('#3f2c28'), kobold: new THREE.Color('#a87e50'), dust: new THREE.Color('#8a7466'),
};
const CELL = 0.7;
export const DEEP_COLORS = { icecave: '#6cc8ff', magma: '#ff6a2a', goldmine: '#ffc23c', grotto: '#3fd8c8', shrooms: '#8affb0', crystal: '#a878ff', crypt: '#b8a0ff', roots: '#d8b45a' };

/** survey: the colours of the hills, so that the floor of the opening matches the ground in front of it. */
function* createCaveRock(land, lights, survey) {
  const { mouth } = land, sunny = (x, z) => smooth(13, 0, Math.hypot(x - mouth.x, z - mouth.z)) ** 2 * 0.16;
  const { caves } = land;
  const { x0, x1, z0, z1 } = caves.box;
  const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL);
  // Only the columns of the grid that a cave comes close to are kept. Column 0 is solid rock and stands for all others.
  const columns = new Int32Array((nx + 1) * (nz + 1)), kept = [null];
  const column = (i, j) => (i < 0 || j < 0 ? 0 : columns[j * nx + i]);
  let low = Infinity, high = -Infinity;
  for (let j = 0; j < nz; j++) {
    if (j % 8 === 0) yield;
    for (let i = 0; i < nx; i++) {
      const c = caves.sample(x0 + i * CELL, z0 + j * CELL);
      if (c.d > 2) continue;
      columns[j * nx + i] = kept.length;
      kept.push({ i, j, c });
      low = Math.min(low, c.floor);
      high = Math.max(high, c.ceil);
    }
  }
  low -= 3;
  const ny = Math.ceil((high + 4 - low) / CELL);
  const values = new Float32Array(kept.length * ny).fill(1);
  // The lowest and the highest point of air in each column. There is no skin to look for beyond those.
  const bottom = new Int32Array(kept.length).fill(ny), top = new Int32Array(kept.length).fill(-1);
  // Above 0 is rock. Rough walls, but an even floor, because heroes walk on the exact height of the cave.
  for (let o = 1; o < kept.length; o++) {
    if (o % 120 === 0) yield;
    const { i, j, c } = kept[o], x = x0 + i * CELL, z = z0 + j * CELL;
    for (let k = 0; k < ny; k++) {
      const y = low + k * CELL;
      if (y < c.floor - 2 || y > c.ceil + 2.5) continue;
      const m = caves.skin(x, y, z, c), below = c.floor - y;
      const f = Math.max(0.7 - Math.abs(m - below), 0) / 0.7;
      values[o * ny + k] = Math.max(m, below) + (m > -0.7 ? f * f * 0.17 : 0);
      if (values[o * ny + k] >= 0) continue;
      bottom[o] = Math.min(bottom[o], k);
      top[o] = k;
    }
  }
  // Surface nets: a point in every cell that the skin passes through.
  const ids = new Int32Array(values.length).fill(-1);
  const positions = [];
  let index;
  const corner = new Float32Array(8);
  /** The cells of a column that the skin can pass through. near: the columns around the cell. */
  const span = (near) => [Math.max(0, Math.min(...near.map((c) => bottom[c])) - 1), Math.min(ny - 2, Math.max(...near.map((c) => top[c])))];
  for (let q = 1; q < kept.length; q++) {
    if (q % 500 === 0) yield;
    const { i, j } = kept[q], near = [q, column(i + 1, j), column(i, j + 1), column(i + 1, j + 1)], [from, to] = span(near);
    for (let k = from; k <= to; k++) {
      const o = q * ny + k;
      for (let a = 0; a < 8; a++) corner[a] = values[near[(a & 1) + (a >> 2) * 2] * ny + k + ((a >> 1) & 1)];
      let n = 0, sx = 0, sy = 0, sz = 0;
      for (let a = 0; a < 8; a++) {
        const va = corner[a];
        for (let axis = 0; axis < 3; axis++) {
          if (a & (1 << axis)) continue;
          const b = a | (1 << axis);
          const vb = corner[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          sx += (a & 1) + (axis === 0 ? t : 0); sy += ((a >> 1) & 1) + (axis === 1 ? t : 0); sz += ((a >> 2) & 1) + (axis === 2 ? t : 0);
          n++;
        }
      }
      if (!n) continue;
      ids[o] = positions.length / 3;
      positions.push(x0 + (i + sx / n) * CELL, low + (k + sy / n) * CELL, z0 + (j + sz / n) * CELL);
    }
  }
  const cut = new Uint8Array(positions.length / 3); // outside of the opening. The floor runs on a bit under the grass
  for (let i = 0; i < cut.length; i++) { const c = caves.sample(positions[i * 3], positions[i * 3 + 2]); cut[i] = c.inside < (positions[i * 3 + 1] < c.floor + 0.35 ? -2.6 : -1.1) ? 1 : 0; }
  yield;
  const quad = (a, b, c, d) => { if (!(cut[a] || cut[b] || cut[c] || cut[d]) && a >= 0 && b >= 0 && c >= 0 && d >= 0) index.push(a, b, c, a, c, d); };
  // Cut into pieces, so each view only draws the ones it can see
  const PIECE = 48, pieces = new Map();
  for (let q = 1; q < kept.length; q++) {
    if (q % 600 === 0) yield;
    const { i, j } = kept[q], [right, ahead, left, behind, both] = [column(i + 1, j), column(i, j + 1), column(i - 1, j), column(i, j - 1), column(i - 1, j - 1)].map((c) => c * ny);
    const [from, to] = span([q, right / ny, ahead / ny]);
    const piece = `${Math.floor((i * CELL) / PIECE)},${Math.floor((j * CELL) / PIECE)}`;
    if (!pieces.has(piece)) pieces.set(piece, []);
    index = pieces.get(piece);
    for (let k = Math.max(1, from); k <= to; k++) {
      // The neighbours towards x, y and z, and the ones on the other side
      const o = q * ny + k, next = [right + k, o + 1, ahead + k];
      const w = left + k, n = behind + k, nw = both + k;
      const back = [[o - 1, n - 1, n], [n, nw, w], [w, w - 1, o - 1]]; // around the edges along x, y and z
      for (let axis = 0; axis < 3; axis++) {
        const inRock = values[o] >= 0;
        if (inRock === (values[next[axis]] >= 0)) continue;
        const [r, s, t] = back[axis].map((c) => ids[c]);
        if (inRock) quad(ids[o], r, s, t); // the skin faces the air
        else quad(ids[o], t, s, r);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex([...pieces.values()].flat());
  g.computeVertexNormals();
  const normals = g.attributes.normal.array;
  const colors = new Float32Array(positions.length), shine = new Float32Array(positions.length);
  const c = new THREE.Color(), d = new THREE.Color();
  // The lights by squares of the map, each with all that reach into it
  const SQUARE = 8, squares = new Map();
  for (const l of lights) for (let i = Math.floor((l.x - l.reach) / SQUARE); i <= (l.x + l.reach) / SQUARE; i++) for (let j = Math.floor((l.z - l.reach) / SQUARE); j <= (l.z + l.reach) / SQUARE; j++) {
    const key = i * 1000 + j;
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(l);
  }
  const close = (x, z) => squares.get(Math.floor(x / SQUARE) * 1000 + Math.floor(z / SQUARE)) ?? [];
  for (let i = 0; i < positions.length; i += 3) {
    if (i % 900 === 0) yield;
    const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
    const [ax, ay, az] = [normals[i], normals[i + 1], normals[i + 2]];
    const share = caves.shares(x, z);
    const patch = noise(x * 0.5 + 10, y * 0.8 + 40, z * 0.5 + 70), band = 0.5 + 0.5 * Math.sin(y * 2.6 + noise(x * 0.2, z * 0.2) * 9);
    const tone = patch * 0.65 + band * 0.35;
    c.copy(ROCK.tunnel[0]).lerp(ROCK.tunnel[1], tone);
    for (const room of caves.kinds) if (share[room] > 0) c.lerp(d.copy(ROCK[room][0]).lerp(ROCK[room][1], tone), share[room]);
    if (ay > 0.7) c.lerp(ROCK.dust, 0.35 * patch + 0.15); // a trodden floor
    const from = Math.hypot(x - mouth.x, z - mouth.z); // what grows around the opening, and the ground in front of it
    if (from < 16 && ROCK[land.trim]) c.lerp(ROCK[land.trim], smooth(15, 3, from) * (land.trim === 'snow' ? (ay > 0.5 ? 0.9 : 0.35) * (0.5 + patch * 0.8) : ay > 0.5 ? 0.95 : 0.6));
    if (from < 14 && ay > 0.5) { const { inside } = caves.sample(x, z); if (inside < 5) c.lerp(d.fromArray(survey.colors, (Math.round(z + survey.half) * survey.n + Math.round(x + survey.half)) * 3), smooth(5, 0.5, inside)); }
    c.toArray(colors, i);
    // The light of every crystal and fire close by
    d.setRGB(0.03, 0.03, 0.04); const day = sunny(x, z); d.r += day; d.g += day; d.b += day * 1.05;
    for (const l of close(x, z)) {
      const vx = l.x - x, vy = l.y - y, vz = l.z - z;
      const far = Math.hypot(vx, vy, vz);
      if (far > l.reach) continue;
      const facing = Math.max(0, (vx * ax + vy * ay + vz * az) / (far || 1)) * 0.75 + 0.25;
      const k = (1 - far / l.reach) ** 2 * facing * l.power;
      d.r += l.color.r * k; d.g += l.color.g * k; d.b += l.color.b * k;
    }
    d.toArray(shine, i);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('shine', new THREE.BufferAttribute(shine, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute vec3 shine; varying vec3 vShine;\n${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShine = shine;');
      // The light of crystals and fires is worked out per point, and catches on the relief as if it came from above.
      shader.fragmentShader = `varying vec3 vShine;\n${shader.fragmentShader}`.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 smoothly = normalize(vNormal);\ntotalEmissiveRadiance += diffuseColor.rgb * vShine * 2.6 * clamp(1.0 + (dot(normal, normalize(vViewPosition)) - dot(smoothly, normalize(vViewPosition))) * 1.6, 0.25, 2.2);');
    };
    rocky(material); const skin = seeThrough(material, false);
  const group = new THREE.Group(), at = new THREE.Vector3();
  for (const index of pieces.values()) {
    if (!index.length) continue; yield;
    const part = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(g.attributes)) part.setAttribute(name, attribute); // shared by all
    part.setIndex(index);
    const box = new THREE.Box3();
    for (const i of index) box.expandByPoint(at.fromBufferAttribute(g.attributes.position, i));
    part.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(part, skin);
    mesh.receiveShadow = mesh.userData.own = true;
    group.add(mesh);
  }
  return group;
}

/** What closes the way to the lair until its seals are broken. */
function createSeal(gate, time, color) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(gate.r * 2 + 1.6, 5.4), new THREE.ShaderMaterial({
    uniforms: { uTime: time, uColor: { value: new THREE.Color(color) }, uShare: { value: 1 } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float uTime, uShare; uniform vec3 uColor;
      void main() {
        float bars = pow(abs(sin(vAt.x * 3.2 + sin(vAt.y * 2.0 + uTime) * 0.35)), 14.0), weave = pow(abs(sin(vAt.y * 2.6 - uTime * 0.8 + sin(vAt.x * 3.0) * 0.4)), 18.0);
        float r = length(vAt * vec2(0.8, 0.9)), rune = smoothstep(0.05, 0.0, abs(r - 1.1)) + smoothstep(0.04, 0.0, abs(r - 0.8));
        gl_FragColor = vec4(uColor * uColor * (0.12 + bars * 1.3 + weave * 0.7 + rune * 2.2), uShare);
      }`,
  }));
  mesh.position.set(gate.x, gate.y + 2.4, gate.z);
  mesh.rotation.y = gate.yaw;
  mesh.userData.own = true;
  return mesh;
}

/** Everything there is to see in one dungeon, as part of the scene of its land. Comes in small steps. */
export function* caveMaker(zone, survey, time, gone) {
  const { caves } = zone, lights = caveLights(zone), group = new THREE.Group(); yield;
  const rock = yield* createCaveRock(zone, lights, survey), things = yield* propsMaker(zone.props, gone), pour = (l) => ({ ...l, top: caves.sample(l.x, l.z).ceil });
  group.add(rock, things.group);
  if (caves.lakes.length) group.add(createLava({ pools: caves.lakes.map((l) => ({ ...l, r: l.r - 0.7 })), falls: caves.lakes.filter((l) => l.fall).map(pour) }, time)); yield;
  if (caves.ponds.length) group.add(createWater(caves.ponds.map(pour), time, true));
  const seal = zone.gate && createSeal(zone.gate, time, DEEP_COLORS[zone.look]); if (seal) group.add(seal);
  still(group); yield;
  return {
    zone, group, lights,
    show(camera, far, dt) { things.show(camera.position, far); if (seal?.visible && zone.gate.wall.off) { const u = seal.material.uniforms.uShare; u.value = Math.max(0, u.value - dt); seal.visible = u.value > 0; } },
    changed: things.changed,
    dispose() { things.dispose(); group.traverse((o) => { if (o.isMesh && !o.isBatchedMesh) { o.geometry.dispose(); o.material.dispose?.(); } }); },
  };
}
