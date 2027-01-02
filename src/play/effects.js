// Everything short-lived: sparks, dust, shock waves, lightning, things that fly and circles on the ground. The bits and pictures come from Perimeter.
import * as THREE from 'three';
import { DETAILED } from '../art/look.js';
import { arrowKit, createDome, createFireRing, createThunderbolts } from '../art/gear.js';
import { Kit, ball, boulder, cone, limb, rod, softEdge } from '../art/kit.js';
import { random } from '../art/noise.js';
import { asLight, flat } from '../art/post.js';
import { ELEMENTS } from '../rules/moves.js';

const AHEAD = new THREE.Vector3(0, 0, 1);
const along = new THREE.Vector3();

class Pool {
  #next = 0;

  constructor(scene, geometry, material, count) {
    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.visible = false; // as long as there is nothing in the air
    this.items = Array.from({ length: count }, () => ({ life: 0, age: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), spin: 0 }));
    this.dummy = new THREE.Object3D();
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, new THREE.Color('#ffffff'));
    }
    scene.add(this.mesh);
  }

  /** stretch: how much longer than wide a piece is, along its path. */
  add({ x, y, z, floor, vx, vy, vz, size, life, gravity, drag = 0, grow = 0, stretch = 0, color }) {
    const i = this.#next;
    this.#next = (i + 1) % this.items.length;
    const item = this.items[i];
    item.p.set(x, y, z);
    item.v.set(vx, vy, vz);
    Object.assign(item, { floor, size, life, age: 0, gravity, drag, grow, stretch, spin: Math.random() * 12 - 6 });
    this.mesh.setColorAt(i, new THREE.Color(color));
    this.mesh.instanceColor.needsUpdate = true;
    this.mesh.visible = true;
  }

  update(dt) {
    if (!this.mesh.visible) return;
    let busy = false;
    const d = this.dummy;
    this.items.forEach((item, i) => {
      if (item.life <= 0) return;
      item.age += dt;
      const t = item.age / item.life;
      if (t >= 1) {
        item.life = 0;
        d.scale.setScalar(0);
      } else {
        busy = true;
        item.v.y -= item.gravity * dt;
        item.v.multiplyScalar(Math.exp(-item.drag * dt));
        item.p.addScaledVector(item.v, dt);
        if (item.gravity > 0 && item.p.y < item.floor) {
          item.p.y = item.floor;
          item.v.set(item.v.x * 0.6, -item.v.y * 0.35, item.v.z * 0.6);
        }
        d.position.copy(item.p);
        d.rotation.set(item.age * item.spin, item.age * item.spin * 0.7, 0);
        const size = item.size * (1 + item.grow * t) * Math.min(1, (1 - t) * 2.5);
        d.scale.setScalar(size);
        if (item.stretch) {
          d.quaternion.setFromUnitVectors(AHEAD, along.copy(item.v).normalize());
          d.scale.set(size * 0.55, size * 0.55, size * (1 + item.stretch * Math.min(1, item.v.length() / 7)));
        }
      }
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = busy;
  }
}

// A drawing that is made once: size in pixels, draw(context, size).
function picture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Flat pictures that grow and fade: impact stars, shock waves and cracks in the ground.
function createPictures(scene, land) {
  const star = picture(256, (c, s) => {
    c.translate(s / 2, s / 2);
    for (let i = 0; i < 14; i++) {
      const long = i % 2 ? 60 + (i * 37) % 30 : 95 + (i * 53) % 32;
      c.rotate((Math.PI * 2) / 14);
      c.fillStyle = c.createRadialGradient(0, 0, 0, 0, 0, long);
      c.fillStyle.addColorStop(0, '#ffffff');
      c.fillStyle.addColorStop(1, '#ffffff00');
      c.beginPath();
      c.moveTo(-9, 0); c.lineTo(0, -long); c.lineTo(9, 0);
      c.fill();
    }
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 62);
    glow.addColorStop(0, '#ffffff'); glow.addColorStop(0.35, '#ffffffb0'); glow.addColorStop(1, '#ffffff00');
    c.fillStyle = glow;
    c.fillRect(-70, -70, 140, 140);
  });
  const wave = picture(256, (c, s) => {
    const g = c.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s / 2);
    g.addColorStop(0, '#ffffff00'); g.addColorStop(0.72, '#ffffff30'); g.addColorStop(0.9, '#ffffff'); g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
  });
  const crack = picture(512, (c, s) => {
    const rand = random(12);
    c.translate(s / 2, s / 2);
    const scorch = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.42);
    scorch.addColorStop(0, '#1a120cb0'); scorch.addColorStop(0.35, '#1a120c50'); scorch.addColorStop(1, '#1a120c00');
    c.fillStyle = scorch;
    c.fillRect(-s / 2, -s / 2, s, s);
    c.strokeStyle = '#140d08';
    c.lineCap = 'round';
    const branch = (x, y, a, length, width) => {
      while (length > 0 && width > 0.6) {
        const l = 12 + rand() * 20;
        const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l;
        c.lineWidth = width;
        c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
        if (rand() < 0.3) branch(nx, ny, a + (rand() - 0.5) * 2, length * 0.45, width * 0.6);
        x = nx; y = ny; a += (rand() - 0.5) * 0.9; length -= l; width *= 0.88;
      }
    };
    for (let i = 0; i < 11; i++) branch(0, 0, (i / 11) * Math.PI * 2 + rand() * 0.4, s * (0.26 + rand() * 0.2), 10);
  });

  const web = picture(512, (c, s) => {
    const rand = random(5), n = 15, turns = Array.from({ length: n }, (_, i) => ((i + (rand() - 0.5) * 0.5) / n) * Math.PI * 2), long = turns.map(() => s * (0.4 + rand() * 0.09));
    c.translate(s / 2, s / 2); c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.shadowColor = '#ffffff'; c.shadowBlur = 2; c.lineWidth = 2.2;
    turns.forEach((a, i) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * long[i], Math.sin(a) * long[i]); c.stroke(); });
    c.lineWidth = 1.5; for (let k = 1; k < 10; k++) turns.forEach((a, i) => { const j = (i + 1) % n, b = turns[j] + (j ? 0 : Math.PI * 2), r1 = long[i] * (k / 10) ** 0.85, r2 = long[j] * (k / 10) ** 0.85, m = (a + b) / 2, r = ((r1 + r2) / 2) * 0.84; if (rand() < 0.07) return; c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.quadraticCurveTo(Math.cos(m) * r, Math.sin(m) * r, Math.cos(b) * r2, Math.sin(b) * r2); c.stroke(); });
  });

  const live = [];
  const pool = (count, make, order = 0) => { const items = Array.from({ length: count }, () => { const o = make(); o.visible = false; o.renderOrder = order; scene.add(o); return o; }); let next = 0; return () => items[next = (next + 1) % count]; };
  const basic = (map, options) => ({ map, transparent: true, depthWrite: false, ...options });
  const stars = pool(20, () => new THREE.Sprite(flat(new THREE.SpriteMaterial(basic(star, { blending: THREE.AdditiveBlending, depthTest: false })), 1.5)), 9);
  const plane = new THREE.PlaneGeometry(1, 1, 8, 8).rotateX(-Math.PI / 2);
  const ground = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 };
  const waves = pool(18, () => new THREE.Mesh(plane, flat(new THREE.MeshBasicMaterial(basic(wave, { ...ground, blending: THREE.AdditiveBlending })), 1.5)));
  const cracks = pool(10, () => new THREE.Mesh(plane.clone(), flat(new THREE.MeshBasicMaterial(basic(crack, ground)), 1.5)));
  const webs = pool(12, () => new THREE.Mesh(plane.clone(), new THREE.MeshBasicMaterial(basic(web, { ...ground, color: '#e6edf6' }))));
  const shapes = createThunderbolts().map((group) => group.children[0]);
  let shape = 0;
  const bolts = pool(36, () => { const { geometry, material } = shapes[shape++ % shapes.length]; const o = new THREE.Mesh(geometry, material.clone()); o.frustumCulled = false; return o; }, 8);
  const fires = pool(8, () => { const o = createFireRing(); o.frustumCulled = false; return o; }, 7);
  const domes = pool(6, () => createDome('#7ad8ff').mesh, 7);
  /** delay: seconds until it shows. */
  const start = (object, { delay = 0, ...item }) => {
    const old = live.findIndex((l) => l.object === object);
    if (old >= 0) live.splice(old, 1);
    object.visible = delay === 0;
    live.push({ object, age: -delay, ...item });
  };
  const up = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3(), turn = new THREE.Quaternion();
  const lay = (object, { x, y, z }) => {
    const floor = land.floor(x, z, y + 0.4), below = 0, e = 0.5;
    const height = (px, pz) => land.height(px, pz, y + 0.4);
    normal.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
    object.position.set(x, Math.max(floor, y - 0.6 > floor ? y : floor) + 0.05, z);
    object.quaternion.setFromUnitVectors(up, normal);
  };
  /** Lays something flat over the bumps in the ground. */
  const cling = (object, at, size) => {
      lay(object, at);
      object.quaternion.multiply(turn.setFromAxisAngle(up, Math.random() * 6));
      // Follows bumps in the ground
      object.scale.set(size, 1, size);
      object.updateMatrixWorld();
      const p = object.geometry.attributes.position;
      const below = 0;
      for (let i = 0; i < p.count; i++) {
        p.setY(i, 0);
        normal.fromBufferAttribute(p, i).applyMatrix4(object.matrixWorld);
        p.setY(i, Math.max(-0.4, Math.min(0.4, land.height(normal.x, normal.z, normal.y + 0.4) + 0.04 - normal.y)));
      }
      p.needsUpdate = true;
  };
  return {
    star(at, size, color) {
      const object = stars();
      object.position.set(at.x, at.y, at.z);
      object.material.color.set(color);
      object.material.rotation = Math.random() * 6;
      start(object, { life: 0.17, show: (o, t) => { o.scale.setScalar(size * (0.55 + 0.75 * Math.min(1, t * 3))); o.material.opacity = 0.8 * (1 - t * t); } });
    },
    wave(at, size, color, life = 0.38) {
      const object = waves();
      lay(object, at);
      object.position.y += 0.08;
      object.material.color.set(color);
      start(object, { life, show: (o, t) => { const s = size * (0.2 + 0.8 * (1 - (1 - t) ** 3)); o.scale.set(s, 1, s); o.material.opacity = (1 - t) ** 1.4 * 0.9; } });
    },
    /** Lightning. tall: how far up it starts. wide: 1 for a big one. */
    bolt(at, tall, wide, delay) {
      const object = bolts();
      object.position.set(at.x, at.y, at.z);
      object.rotation.y = Math.random() * 6;
      object.scale.set(wide, tall / 10, wide);
      // Bright, a short dip, and it fades
      start(object, { delay, life: 0.42, show: (o, t) => { o.material.opacity = t < 0.22 ? 1 : t < 0.34 ? 0.45 : ((1 - t) / 0.66) ** 1.3; } });
    },
    /** A ring of fire that whirls outwards. tall: height of the flames. */
    fire(at, size, tall, delay) {
      const object = fires(), turned = Math.random() * 6;
      object.position.set(at.x, at.y - 0.1, at.z);
      const { uTime, uPower } = object.material.uniforms;
      start(object, { delay, life: 0.75, show: (o, t) => {
        const out = 1 - (1 - Math.min(1, t * 1.7)) ** 2.4;
        o.scale.set(size * (0.22 + 0.78 * out), tall * (0.55 + 0.45 * out), size * (0.22 + 0.78 * out));
        o.rotation.y = turned + out * 2.4;
        uTime.value = turned + t * 0.75;
        uPower.value = t < 0.4 ? 1 : 1 - (t - 0.4) / 0.6;
      } });
    },
    /** Muddletop's dome, as it bursts outwards. */
    dome(at, size, life, delay, color = '#7ad8ff') {
      const object = domes();
      object.position.set(at.x, at.y + 0.2, at.z);
      const { uTime, uPower, uFlash, uColor } = object.material.uniforms; uColor.value.set(color);
      start(object, { delay, life, show: (o, t) => {
        o.scale.setScalar(size * (0.24 + 0.76 * (1 - (1 - t) ** 2.6)));
        uTime.value = t * 4;
        uPower.value = (1 - t) ** 1.2;
        uFlash.value = 0.4 * (1 - t) ** 3;
      } });
    },
    /** A spider's web on the ground. life: seconds. */
    web(at, size, life) { const object = webs(); cling(object, at, size); start(object, { life, show: (o, t) => { const s = size * Math.min(1, 0.3 + t * life * 5); o.scale.set(s, 1, s); o.material.opacity = Math.min(1, (1 - t) * life * 1.5) * 0.9; } }); },
    crack(at, size) { const object = cracks(); cling(object, at, size); start(object, { life: 4, show: (o, t) => { o.material.opacity = Math.min(1, (1 - t) * 2.2) * 0.85; } }); },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const item = live[i];
        item.age += dt;
        if (item.age < 0) continue;
        item.object.visible = true;
        const t = item.age / item.life;
        if (t >= 1) { item.object.visible = false; live.splice(i, 1); } else item.show(item.object, t);
      }
    },
  };
}


const STONE = ['#8a8378', '#a39a88', '#6e6860'], DUST = ['#d8c6a0', '#c9b48a'];

/** A flat circle on the ground: a warning that fills up, or something that keeps burning, freezing or glowing. */
function createCircles(scene, zone) {
  const geometry = new THREE.PlaneGeometry(2, 2, 14, 14).rotateX(-Math.PI / 2), free = [], used = new Set();
  const make = () => {
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uFill: { value: 0 }, uKind: { value: 0 }, uShow: { value: 1 }, uWide: { value: 0.1 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } },
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
      vertexShader: 'varying vec2 u; void main() { u = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 u; uniform float uTime, uFill, uKind, uShow, uWide; uniform vec3 uA, uB;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          float r = length(u); if (r > 1.0) discard;
          float a = atan(u.y, u.x), px = fwidth(r), edge = smoothstep(1.0 - uWide - px * 1.5, 1.0 - uWide * 0.6, r) * smoothstep(1.0, 1.0 - max(px, uWide * 0.25), r); vec3 c; float k;
          if (uKind < 0.5) { // a warning
            float in_ = 1.0 - smoothstep(uFill - 0.03, uFill, r); c = mix(uA, uB, edge * 0.6 + in_ * 0.15); k = 0.07 + in_ * 0.2 + edge * 0.7;
          } else {
            float s = a + uTime * 0.6 + r * 2.0, w = n(vec2(cos(s), sin(s)) * r * 5.0 + uTime * 0.7) * 0.6 + n(u * 11.0 - uTime) * 0.4;
            c = mix(uA, uB, smoothstep(0.45, 0.85, w)); k = smoothstep(0.25, 0.7, w) * 0.36 * smoothstep(1.0, 0.7, r) + edge * 0.55;
            if (uKind > 1.5) { float t = abs(fract(a * 6.0 / 6.28318 + uTime * 0.15) - 0.5); k = edge + smoothstep(0.06, 0.0, abs(r - 0.6)) * 0.7 + smoothstep(0.05, 0.0, t) * step(0.6, r) * 0.6; c = mix(uA, uB, 0.35); } // a trap
          }
          gl_FragColor = vec4(c, k * uShow); ${asLight(1.5)}
        }`,
    });
    const mesh = new THREE.Mesh(geometry.clone(), material); mesh.renderOrder = 4; mesh.frustumCulled = false; scene.add(mesh);
    return mesh;
  };
  const lay = (mesh, x, z, y, r) => {
    const p = mesh.geometry.attributes.position, from = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const g = zone.height(x + from.getX(i) * r, z + from.getZ(i) * r, y + 0.4); p.setY(i, Math.abs(g - y) < 1.4 ? (g - y) + 0.06 : 0.06); }
    p.needsUpdate = true; mesh.position.set(x, y, z); mesh.scale.set(r, 1, r); Object.assign(mesh.userData, { x, z, r });
  };
  return {
    /** kind: 0 a warning, 1 a field, 2 a trap. Returns { fill, move, end }. */
    add(x, z, y, r, colors, kind = 0) {
      const mesh = free.pop() ?? make(), u = mesh.material.uniforms; used.add(mesh); mesh.visible = true;
      u.uA.value.set(colors[0]); u.uB.value.set(colors[1]); u.uKind.value = kind; u.uFill.value = 0; u.uShow.value = 1; u.uWide.value = Math.min(0.12, 0.13 / r); lay(mesh, x, z, y, r);
      let over = false;
      return { fill(v) { u.uFill.value = v; }, show(v) { u.uShow.value = v; }, move(nx, nz, ny) { if (Math.hypot(nx - mesh.userData.x, nz - mesh.userData.z) > 0.05) lay(mesh, nx, nz, ny, r); }, end() { if (over) return; over = true; mesh.visible = false; used.delete(mesh); free.push(mesh); } };
    },
    update(time) { for (const m of used) m.material.uniforms.uTime.value = time; },
  };
}

/** Things that fly: glowing balls, stones, blades, flasks. */
function createFlying(scene) {
  const halo = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#fff'); a.addColorStop(0.25, '#ffffff90'); a.addColorStop(1, '#ffffff00'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return c; })());
  const kits = {
    stone: () => new Kit().add(boulder(5, 1, 0.3), '#8a8378', { scale: 0.13, finish: 'stone' }), rock: () => new Kit().add(boulder(9, 2, 0.35), '#7f7668', { scale: 0.5, finish: 'stone' }),
    blade: () => new Kit().add(limb([[0, 0, 0.4], [0, 0, 0], [0, 0, -0.75]], [0.03, 0.075, 0.004], 6), '#dfe8f4', { finish: 'metal' }).add(rod(0.035, 0.035, 0.24, 8), '#6b4329', { at: [0, 0, 0.5], rot: [Math.PI / 2, 0, 0] }),
    arrow: () => new Kit().include(arrowKit(), { at: [0, 0, 0.4] }), bolt: () => new Kit().add(rod(0.014, 0.014, 0.42, 6), '#a87848', { rot: [Math.PI / 2, 0, 0] }).add(cone(0.032, 0.14, 6), '#dfe8f4', { at: [0, 0, -0.27], rot: [-Math.PI / 2, 0, 0], finish: 'metal' }).add(new THREE.BoxGeometry(0.1, 0.006, 0.12), '#c8402c', { at: [0, 0, 0.18], finish: 'cloth' }),
    rang: () => new Kit().add(limb([[-0.34, 0, 0.16], [-0.18, 0, -0.06], [0, 0, -0.16], [0.18, 0, -0.06], [0.34, 0, 0.16]], [0.02, 0.05, 0.062, 0.05, 0.02], 9), '#c88a3c', { scale: [1, 0.36, 1], finish: 'gloss' }),
    flask: () => new Kit().add(ball(14, 10), '#6af0c0', { scale: 0.17, finish: 'glow' }).add(rod(0.05, 0.06, 0.16, 8), '#c8b48a', { at: [0, 0.2, 0] }), web: () => { const k = new Kit().add(ball(9, 7), '#eef3fa', { scale: 0.15 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; k.add(limb([[0, 0, 0], [Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.16], [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.5]], [0.03, 0.02, 0.003], 5), '#dfe8f4'); } return k; }, net: () => new Kit().add(ball(7, 5), '#c8b48a', { scale: 0.28, finish: 'cloth' }),
  }, spare = {};
  return {
    make(look, el, size = 1) {
      const colors = ELEMENTS[el] ?? ELEMENTS.force, sort = kits[look] ? look : 'orb', group = (spare[`${sort}${el}`] ??= []).pop() ?? (() => {
        const g = new THREE.Group();
        if (kits[look]) g.add(kits[look]().build());
        else g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 2).scale(0.8, 0.8, 1.7), flat(new THREE.MeshBasicMaterial({ color: colors[1] }), 2.6)));
        const s = new THREE.Sprite(flat(new THREE.SpriteMaterial({ map: halo, color: colors[0], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 1.7)); s.scale.setScalar(kits[look] ? 0.5 : 0.95); g.add(s);
        g.userData.sort = `${sort}${el}`; scene.add(g); return g;
      })();
      group.visible = true; group.scale.setScalar(size); return group;
    },
    drop(group) { group.visible = false; spare[group.userData.sort].push(group); },
  };
}

/** Walls that an ability raises: a row of rocks, or of stakes tied together. */
function createWalls(scene) {
  const made = {}, parts = {
    rock: (i) => new Kit().add(boulder(21 + i, 2, 0.28), ['#8f8475', '#7d7468', '#9a8d78'][i], { scale: [0.95, 1.5 + i * 0.16, 0.75], at: [0, 0.75, 0], finish: 'stone' }).add(boulder(31 + i, 1, 0.35), '#6f675c', { scale: [0.55, 0.45, 0.6], at: [0.5, 0.2, 0.5 - i * 0.4], finish: 'stone' }),
    stake: (i) => { const k = new Kit(); for (let j = 0; j < 4; j++) { const x = (j - 1.5) * 0.4, tall = 1.5 + ((i * 3 + j * 7) % 5) * 0.12; k.add(rod(0.16, 0.18, tall, 8), ['#7a5230', '#6a4528', '#85603c'][(i + j) % 3], { at: [x, tall / 2, 0] }).add(rod(0.005, 0.16, 0.36, 8), '#c8a070', { at: [x, tall + 0.18, 0] }); } return k.add(rod(0.06, 0.06, 1.7, 6), '#4a3320', { at: [0, 0.9, 0.2], rot: [0, 0, Math.PI / 2] }); },
  };
  return (spots, yaw, look) => {
    const all = spots.map((s, i) => { const o = (made[`${look}${i % 3}`] ??= parts[look](i % 3).build()).clone(); o.position.set(s.x, s.y - 2.4, s.z); o.rotation.y = yaw + (look === 'rock' ? ((i * 37) % 10) * 0.05 - 0.25 : 0); scene.add(o); return o; });
    return { show: (v, k) => all.forEach((o, i) => { o.position.y = spots[i].y - 2.4 * (1 - Math.min(1, v, Math.max(0, k * 4 - i * 0.12))) ** 2; }), end: () => all.forEach((o) => scene.remove(o)) };
  };
}

/** What a spider makes: lines pulled tight, and wraps round whoever is caught. */
function createSilk(scene) {
  const thread = new THREE.CylinderGeometry(0.02, 0.02, 1, 5, 1, true).translate(0, 0.5, 0), white = flat(new THREE.MeshBasicMaterial({ color: '#f2f6fc' }), 1.3), wrap = new THREE.MeshLambertMaterial({ color: '#eef3fa', emissive: '#56606c' }), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
  const band = new THREE.TorusGeometry(1, 0.055, 5, 22).rotateX(Math.PI / 2), lines = [], bound = new Map(), spare = { line: [], wrap: [] };
  const make = { line: () => new THREE.Mesh(thread, white), wrap: () => { const g = new THREE.Group(); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(band, wrap), y = 0.12 + i * 0.095; m.position.y = y; m.rotation.set(Math.sin(i * 2.4) * 0.3, i, Math.cos(i * 1.7) * 0.3); const s = 0.82 + Math.sin(y * 3) * 0.2; m.scale.set(s, 1.3, s); g.add(m); } return g; } };
  const take = (sort) => { const o = spare[sort].pop() ?? make[sort](); o.visible = true; o.frustumCulled = false; scene.add(o); return o; }, give = (sort, o) => { scene.remove(o); spare[sort].push(o); };
  return {
    /** from, to: where its ends are now, as functions. */
    line(from, to, time) { lines.push({ o: take('line'), from, to, time, age: 0 }); },
    bind(f, time) { const b = bound.get(f); if (b) { b.left = Math.max(b.left, time); return; } bound.set(f, { o: take('wrap'), left: time, age: 0 }); },
    update(dt) {
      for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i], a = l.from(), b = l.to(); l.age += dt; if (l.age > l.time) { give('line', l.o); lines.splice(i, 1); continue; } way.set(b.x - a.x, b.y - a.y, b.z - a.z); const d = way.length() || 0.01, thin = Math.min(1, (l.time - l.age) * 8); l.o.position.set(a.x, a.y, a.z); l.o.quaternion.setFromUnitVectors(up, way.divideScalar(d)); l.o.scale.set(thin, d * Math.min(1, l.age * 14), thin); }
      for (const [f, b] of bound) { b.left -= dt; b.age += dt; if (b.left <= 0 || !(f.hp > 0)) { give('wrap', b.o); bound.delete(f); continue; } const s = Math.min(1, 0.4 + b.age * 6) * Math.min(1, b.left * 5), r = f.r * 1.12 * s; b.o.position.set(f.x, f.y + (f.hop ?? 0), f.z); b.o.rotation.y = f.yaw; b.o.scale.set(r, f.tall * 0.95, r); }
    },
  };
}

export function createEffects(scene, zone) {
  const pictures = createPictures(scene, zone), circles = createCircles(scene, zone), flying = createFlying(scene), silk = createSilk(scene);
  const chips = new Pool(scene, boulder(3, 0, 0.5), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), 160);
  const dust = new Pool(scene, new THREE.IcosahedronGeometry(1, 2), softEdge(new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.7, depthWrite: false })), 140);
  const sparks = new Pool(scene, new THREE.OctahedronGeometry(1), flat(new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 2), 520);
  const drops = new Pool(scene, new THREE.OctahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85 }), 90);
  const flashes = new Pool(scene, new THREE.IcosahedronGeometry(1, 3), softEdge(new THREE.MeshLambertMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 16);
  const coins = new Pool(scene, new THREE.CylinderGeometry(1, 1, 0.22, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ metalness: 0.7, roughness: 0.3 }), 60);
  const flash = (at, size, life, color) => flashes.add({ x: at.x, y: at.y, z: at.z, floor: -1000, vx: 0, vy: 0, vz: 0, size, life, gravity: 0, grow: 0.8, color });
  const burst = (pool, count, at, { speed, up, size, life, spread = 0.2, colors, ...rest }) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.8);
      pool.add({ floor: (at.floor ?? at.y) + 0.05, x: at.x + Math.cos(a) * spread, y: at.y + Math.random() * spread, z: at.z + Math.sin(a) * spread, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.3 + Math.random()), size: size * (0.6 + Math.random() * 0.8), life: life * (0.7 + Math.random() * 0.6), color: colors[i % colors.length], ...rest });
    }
  };
  const puff = (at, count, speed, size) => burst(dust, count, at, { speed, up: 0.8, size, life: 0.7, gravity: 0, drag: 3.5, grow: 1.2, colors: DUST });
  const of = (el) => ELEMENTS[el] ?? ELEMENTS.force, over = (at, up) => ({ x: at.x, y: at.y + up, z: at.z });
  const here = new THREE.Sprite(flat(new THREE.SpriteMaterial({ map: picture(64, (c) => { c.translate(32, 32); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); }), transparent: true, opacity: 0, depthTest: false, depthWrite: false, sizeAttenuation: false }), 1.2)); here.scale.setScalar(0.034); here.renderOrder = 9; here.visible = false; scene.add(here);
  let glare = 0;
  const api = {
    circles, flying, puff, silk: silk.line, bind: silk.bind, web: (at, r, time) => pictures.web(at, r * 2.05, time),
    /** A small mark where a line would hold, or nothing. */
    mark(at, dt) { const m = here.material, k = 1 - Math.exp(-12 * dt); m.opacity += ((at ? 0.75 : 0) - m.opacity) * k; here.visible = m.opacity > 0.02; if (at) here.position.lerp(at, here.position.distanceTo(at) > 6 || m.opacity < 0.1 ? 1 : k); },
    wall: createWalls(scene),
    step: (at) => puff(at, 6, 1.8, 0.13),
    // What moves somebody is told by dust alone: where they push off, behind them as they go, and where they come down. Nothing of it shines.
    dash: (at) => puff(over(at, 0.06), 7, 2, 0.14),
    /** Behind somebody who rushes, leaps or dives, every frame. */
    streak(at, dt) { if (Math.random() < dt * 26) dust.add({ x: at.x + (Math.random() - 0.5) * 0.3, y: at.y + 0.1 + Math.random() * 0.25, z: at.z + (Math.random() - 0.5) * 0.3, floor: -1000, vx: 0, vy: 0.3, vz: 0, size: 0.07 + Math.random() * 0.06, life: 0.45, gravity: 0, drag: 2, grow: 1.1, color: DUST[0] }); },
    /** Gone from here, or there all at once: a breath of smoke with a little of the colour of the power in it. */
    wisp(at, el) { const c = `#${new THREE.Color(DUST[1]).lerp(new THREE.Color(of(el)[0]), 0.35).multiplyScalar(0.8).getHexString()}`; burst(dust, 9, over(at, 0.5), { speed: 0.9, up: 0.7, size: 0.2, life: 0.6, spread: 0.3, gravity: 0, drag: 2.5, grow: 1, colors: [c, DUST[1]] }); },
    /** Comes down hard: the ground cracks, and dust goes as far as the blow does. */
    land(at, r) { const low = over(at, 0.12); pictures.crack(at, Math.min(7, r * 1.2)); burst(dust, Math.round(10 + r * 3), low, { speed: r * 2.2, up: 0.7, size: 0.2, life: 0.6, gravity: 0, drag: 3, grow: 1.2, colors: DUST }); burst(chips, 7, low, { speed: r * 0.8, up: 4, size: 0.08, life: 0.8, gravity: 16, colors: STONE }); },
    /** A blow that landed. */
    hit(at, el, big = 1, plain = false) { const [a, b] = of(el), few = plain || glare > 3 ? 0.45 : 1; glare++; if (few === 1) pictures.star(at, 1.3 * big, b); burst(sparks, Math.round((6 + 7 * big) * few), // many at once do not blind anyone
      at, { speed: 4 * big, up: 3, size: 0.06, life: 0.35, gravity: 8, stretch: 3, colors: [a, b] }); },
    chip: (at) => burst(chips, 5, at, { speed: 2, up: 3, size: 0.06, life: 0.6, gravity: 14, colors: STONE }),
    /** Something reaches out over the ground, r metres wide. */
    ring(at, r, el, much = 1) {
      const [a, b] = of(el), low = over(at, 0.25);
      pictures.wave(at, r * 2.5, a, 0.45); pictures.wave(at, r * 1.4, b, 0.3); flash(over(at, 0.5), Math.min(2.4, r * 0.4) * much, 0.22, a);
      burst(sparks, Math.round(18 + r * 6 * much), low, { speed: r * 1.7, up: 4, size: 0.075, life: 0.5, gravity: 8, stretch: 3, colors: [a, b, a] });
      if (el === 'fire') { pictures.fire(at, r, 1.4, 0); pictures.fire(at, r * 0.65, 1.1, 0.05); burst(dust, 10, low, { speed: r * 1.4, up: 2, size: 0.35, life: 0.9, gravity: 0, drag: 2.5, grow: 1.3, colors: ['#5c5148', '#6e5a4c'] }); }
      if (el === 'storm') for (let i = 0; i < 5; i++) { const t = Math.random() * 6.3, d = r * 0.75 * Math.random(); pictures.bolt({ x: at.x + Math.cos(t) * d, y: at.y, z: at.z + Math.sin(t) * d }, 11, 0.8, i * 0.03); }
      if (el === 'ice' || el === 'life' || el === 'shadow' || el === 'gold' || el === 'poison' || el === 'light' || el === 'moon' || el === 'mind' || el === 'time' || el === 'sound' || el === 'gravity') pictures.dome(at, r, 0.5, 0, a);
      if (el === 'water') burst(drops, 34, low, { speed: r * 1.5, up: 6, size: 0.07, life: 0.9, spread: r * 0.4, gravity: 13, stretch: 2, colors: ['#bfe8f4', '#5ca8e0', '#ffffff'] });
      if (el === 'web') pictures.web(at, r * 2.05, 3.5);
      if (el === 'sound') { pictures.wave(at, r * 1.9, b, 0.6); pictures.wave(at, r * 2.5, a, 0.8); }
      if (el === 'force' || el === 'rage' || el === 'fire' || el === 'stone' || el === 'gravity') { pictures.crack(at, Math.min(9, r * 1.5)); burst(chips, 10, low, { speed: r, up: 5, size: 0.1, life: 0.9, gravity: 16, colors: STONE }); puff(low, 12, r * 1.4, 0.28); }
    },
    slam(at, r) { pictures.wave(at, r * 2.4, '#ffcf8a', 0.42); pictures.crack(at, r * 1.4); puff(over(at, 0.15), 18, r * 2, 0.3); burst(chips, 12, over(at, 0.2), { speed: 3.5, up: 5, size: 0.1, life: 0.9, gravity: 16, colors: STONE }); },
    bolt(at, wide = 1, el = 'storm') { pictures.bolt(at, 14, wide, 0); pictures.wave(at, 3.4 * wide, of(el)[0], 0.35); burst(sparks, 12, at, { speed: 4, up: 5, size: 0.06, life: 0.4, gravity: 9, stretch: 4, colors: of(el) }); },
    /** From one to another, as a run of sparks. */
    arc(from, to, el, much = 1) { const [a, b] = of(el), n = Math.round(10 * much + 3 * Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)); for (let i = 0; i < n; i++) { const t = i / n, j = 0.22 * Math.sin(t * Math.PI); sparks.add({ x: from.x + (to.x - from.x) * t + (Math.random() - 0.5) * j * 2, y: from.y + (to.y - from.y) * t + (Math.random() - 0.5) * j * 2, z: from.z + (to.z - from.z) * t + (Math.random() - 0.5) * j * 2, floor: -1000, vx: 0, vy: 0.2, vz: 0, size: 0.05 + Math.random() * 0.05, life: 0.18 + Math.random() * 0.2, gravity: 0, color: i % 3 ? a : b }); } },
    trail(at, el, size = 1) { const c = of(el); sparks.add({ x: at.x + (Math.random() - 0.5) * 0.12, y: at.y + (Math.random() - 0.5) * 0.12, z: at.z + (Math.random() - 0.5) * 0.12, floor: -1000, vx: 0, vy: el === 'fire' ? 0.9 : 0, vz: 0, size: 0.07 * size, life: 0.32, gravity: 0, color: c[Math.random() < 0.6 ? 0 : 1] }); },
    /** What a field gives off while it lasts. */
    field(x, z, y, r, el) {
      const c = of(el), a = Math.random() * 6.3, d = r * Math.sqrt(Math.random()), at = { x: x + Math.cos(a) * d, y: y + 0.1, z: z + Math.sin(a) * d };
      sparks.add({ ...at, floor: y, vx: 0, vy: el === 'fire' ? 2 + Math.random() * 1.6 : 0.9, vz: 0, size: el === 'fire' ? 0.13 : 0.07, life: 0.6, gravity: el === 'fire' ? -1 : 0, stretch: el === 'fire' ? 1 : 0, color: c[Math.random() < 0.7 ? 0 : 1] });
      if (el === 'shadow' && Math.random() < 0.35) dust.add({ ...at, floor: y, vx: 0, vy: 0.6, vz: 0, size: 0.6, life: 1.1, gravity: 0, grow: 0.8, color: '#3a3040' });
    },
    /** Healed, or made stronger. */
    lift(at, el) { const c = of(el); pictures.wave(at, 3, c[0], 0.5); burst(sparks, 22, over(at, 0.2), { speed: 0.5, up: 3.2, size: 0.07, life: 0.8, spread: 0.6, gravity: -1, colors: c }); },
    gather(at, el, much) { const c = of(el), a = Math.random() * 6.3, b = Math.random() * 3 - 1, d = 0.7 + much * 0.5; sparks.add({ x: at.x + Math.cos(a) * d, y: at.y + b * 0.5, z: at.z + Math.sin(a) * d, floor: -1000, vx: -Math.cos(a) * d * 3.4, vy: -b * 1.6, vz: -Math.sin(a) * d * 3.4, size: 0.045 + much * 0.04, life: 0.28, gravity: 0, color: c[Math.random() < 0.5 ? 0 : 1] }); },
    crumble(at, el = 'force', big = 1) { burst(chips, 18 * big, over(at, 0.6), { speed: 3 * big, up: 5, size: 0.12 * big, life: 1, gravity: 15, floor: at.y, colors: STONE }); puff(over(at, 0.4), 14, 3, 0.35 * big); burst(sparks, 26, over(at, 0.8), { speed: 4, up: 4, size: 0.09, life: 0.7, gravity: 3, colors: of(el) }); },
    gold(at, n = 6) { burst(coins, n, over(at, 0.6), { speed: 1.6, up: 5, size: 0.09, life: 1.2, gravity: 11, floor: at.y, colors: ['#ffcf3c', '#f0a81c', '#ffe68a'] }); burst(sparks, n * 2, over(at, 0.8), { speed: 1.4, up: 3, size: 0.06, life: 0.8, gravity: 3, colors: ['#ffd23c', '#fff0b0'] }); },
    splash(at, much = 1) { burst(drops, 6 + much * 20, at, { speed: 1.2 + much, up: 2 + much * 2.4, size: 0.045, life: 0.7, spread: 0.4, gravity: 11, stretch: 2, colors: ['#bfe8f4', '#7fc4dc', '#ffffff'] }); },
    fire: (at, r) => pictures.fire(at, r, 1.2, 0),
    dome: (at, r, el) => pictures.dome(at, r, 0.5, 0, el && of(el)[0]),
    /** What someone gives themselves. kind: see boonOf in manner.js. Safer: a shell. Stronger: it bursts out of them. Faster: dust at the heels. Hidden: smoke, and no light at all. */
    boon(at, kind, el) {
      const c = of(el), tall = at.tall ?? 1.5;
      if (kind === 'ward') { pictures.dome(at, tall * 0.95, 0.6, 0, c[0]); pictures.wave(at, 2.2, c[0], 0.4); return; }
      if (kind === 'hide') { burst(dust, 16, over(at, tall * 0.5), { speed: 1.4, up: 0.6, size: 0.4, life: 0.9, spread: 0.3, gravity: 0, drag: 2.5, grow: 1.1, colors: ['#3a3344', '#4a4258', '#2c2834'] }); return; }
      if (kind === 'run') { api.dash(at); return; }
      pictures.star(over(at, tall * 0.65), 2, c[1]); pictures.wave(at, 2.8, c[0], 0.35); burst(sparks, 26, over(at, tall * 0.6), { speed: 3.4, up: 2.4, size: 0.075, life: 0.55, spread: 0.25, gravity: 3, stretch: 2, colors: c });
      if (el === 'rage' || el === 'force') puff(over(at, 0.1), 10, 3, 0.2);
    },
    /** It reaches everyone this far around. */
    wide(at, r, el) { const c = of(el); pictures.wave(at, r * 2.2, c[0], 0.7); pictures.wave(at, r * 1.5, c[1], 0.9); },
    update(dt, time) { glare = Math.max(0, glare - dt * 30); pictures.update(dt); silk.update(dt); circles.update(time); for (const p of [chips, dust, sparks, drops, flashes, coins]) p.update(dt); },
  };
  return api;
}
