// What heroes carry and conjure: the magic dome, lightning, slingshot bands, and the light a weapon leaves behind.
import * as THREE from 'three';
import { asLight, flat } from './post.js';
import { Kit, ball, cone, pointing, rod } from './kit.js';
import { random } from './noise.js';

/** Where a wing bends, from the shoulder. */
export const WRIST = [0.32, 0.11, 0];
const UP = new THREE.Vector3(0, 1, 0);

export function createDome(color) {
  const uniforms = { uTime: { value: 0 }, uPower: { value: 0 }, uFlash: { value: 0 }, uColor: { value: new THREE.Color(color) } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vNormal2; varying vec3 vView; varying vec3 vPos;
      void main() {
        vPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal2 = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uTime, uPower, uFlash; uniform vec3 uColor;
      varying vec3 vNormal2; varying vec3 vView; varying vec3 vPos;
      // Distance to the edge of a honeycomb cell.
      float comb(vec2 p) {
        const vec2 s = vec2(1.0, 1.7320508);
        vec2 a = mod(p, s) - s * 0.5;
        vec2 b = mod(p + s * 0.5, s) - s * 0.5;
        vec2 g = abs(dot(a, a) < dot(b, b) ? a : b);
        return 0.5 - max(dot(g, normalize(s)), g.x);
      }
      void main() {
        float rim = pow(1.0 - abs(dot(vNormal2, vView)), 2.2);
        vec2 uv = vec2(atan(vPos.x, vPos.z) * 3.1831, asin(clamp(vPos.y, -1.0, 1.0)) * 4.0);
        float lines = 1.0 - smoothstep(0.0, 0.07, comb(uv));
        float wave = 0.5 + 0.5 * sin(vPos.y * 9.0 - uTime * 5.0);
        float strength = rim * 0.85 + lines * (0.14 + 0.3 * wave) + 0.05 + uFlash * 0.8;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), rim * 0.35 + uFlash * 0.6), strength * uPower);
        ${asLight(1.5)}
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), material);
  mesh.visible = false;
  return { mesh, uniforms };
}

// A few jagged bolts to flick between.
export function createLightning() {
  const rand = random(77);
  const material = flat(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 2.2);
  return Array.from({ length: 5 }, () => {
    const kit = new Kit();
    for (let b = 0; b < 3; b++) {
      const a = rand() * Math.PI * 2;
      let p = new THREE.Vector3(Math.cos(a) * 0.13, Math.sin(a) * 0.17, rand() * 0.16 - 0.08);
      const drift = p.clone().normalize();
      for (let i = 0; i < 5; i++) {
        const next = p.clone().addScaledVector(drift, 0.055).add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.13));
        const d = next.clone().sub(p);
        const middle = p.clone().add(next).multiplyScalar(0.5);
        const width = 0.013 * (1 - i / 6);
        kit.add(rod(width, width, d.length() * 1.1, 4), i < 2 ? '#f0dcff' : '#b06cff', { at: middle.toArray(), rot: pointing(...d.toArray()), finish: 'glow' });
        p = next;
      }
    }
    return kit.build({ glow: material });
  });
}

/** Bolts as they fall from the sky: 10 m tall, standing on the ground. Each has its own shape. */
export function createThunderbolts() {
  const rand = random(41);
  return Array.from({ length: 4 }, () => {
    const kit = new Kit();
    /** Zigzags from a to b, and returns the corners. */
    const line = (a, b, steps, width, sway) => {
      const corners = [a];
      for (let i = 1; i <= steps; i++) {
        const next = a.clone().lerp(b, i / steps);
        if (i < steps) next.add(new THREE.Vector3((rand() - 0.5) * sway, (rand() - 0.5) * 0.3, (rand() - 0.5) * sway));
        const from = corners.at(-1), d = next.clone().sub(from);
        const middle = from.clone().add(next).multiplyScalar(0.5).toArray(), rot = pointing(...d.toArray());
        kit.add(rod(width * 3.4, width * 3.4, d.length() * 1.02, 6), '#4c12c4', { at: middle, rot, finish: 'glow' });
        kit.add(rod(width, width, d.length() * 1.02, 5), '#cf9cff', { at: middle, rot, finish: 'glow' });
        corners.push(next);
      }
      return corners;
    };
    const main = line(new THREE.Vector3((rand() - 0.5) * 3, 10, (rand() - 0.5) * 3), new THREE.Vector3(), 14, 0.017, 0.95);
    for (const k of [3, 6, 9]) {
      const from = main[k], out = rand() * Math.PI * 2;
      line(from, from.clone().add(new THREE.Vector3(Math.cos(out) * 1.3, -1.9, Math.sin(out) * 1.3)), 4, 0.008, 0.6);
    }
    return kit.build({ glow: flat(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 1.8) }, false);
  });
}

/** A ring of flames, 1 m around and 1 m tall. Its material takes uTime in seconds and uPower from 0 to 1. */
export function createFireRing() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime, uPower;
      const float AROUND = 22.0; // the pattern meets itself after this many cells
      float hash(vec2 p) { p.x = mod(p.x, AROUND); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float x = vUv.x * AROUND, y = vUv.y;
        // Tongues that lean back and climb
        float tongue = noise(vec2(x + y * 2.2, y * 1.6 - uTime * 7.0)) * 0.65 + noise(vec2(x * 2.0 + y * 3.0, y * 3.5 - uTime * 11.0)) * 0.35;
        float heat = tongue * 1.25 + 0.42 - y * 1.25 - (1.0 - uPower) * 0.9;
        float a = smoothstep(0.12, 0.34, heat) * smoothstep(0.0, 0.22, y);
        vec3 color = mix(vec3(0.85, 0.09, 0.02), vec3(1.0, 0.42, 0.04), smoothstep(0.18, 0.5, heat));
        color = mix(color, vec3(1.0, 0.86, 0.38), smoothstep(0.6, 1.15, heat));
        gl_FragColor = vec4(color, a * 0.92);
        #include <colorspace_fragment>
      }`,
  });
  // Wider at the top
  return new THREE.Mesh(new THREE.CylinderGeometry(1.08, 0.94, 1, 72, 1, true).translate(0, 0.5, 0), material);
}

// The bands and pouch of the slingshot, stretched between the fork and wherever the pouch is. A bow has a string instead, with an arrow on it while it is drawn.
export function createBands(fork) {
  const bow = fork.bow, ends = [-1, 1].map((s) => (bow ? [0, fork.y, s * fork.z] : [s * fork.x, 0, fork.z]));
  const group = new THREE.Group();
  const band = new THREE.MeshStandardMaterial({ color: bow ? '#efe6d0' : '#c9604a', roughness: 0.7 });
  const bands = [-1, 1].map(() => new THREE.Mesh(rod(bow ? 0.005 : 0.013, bow ? 0.005 : 0.013, 1, 6), band));
  const pouch = bow ? arrowKit().build() : new Kit().add(ball(12, 8), '#6b4329', { scale: [0.055, 0.045, 0.03] }).add(ball(10, 8), '#b9b2a4', { at: [0, 0, -0.03], scale: 0.036 }).build();
  group.add(...bands, pouch);
  const tip = new THREE.Vector3();
  return {
    group,
    /** nock: where the arrow rests on the bow, or nothing if there is none on the string. */
    stretch(weapon, to, nock) {
      pouch.position.copy(to); if (bow) { pouch.visible = !!nock; if (nock) pouch.quaternion.setFromUnitVectors(AHEAD, tip.copy(nock).sub(to).normalize()); }
      bands.forEach((mesh, i) => {
        tip.set(...ends[i]).applyEuler(weapon.rotation).add(weapon.position);
        mesh.position.copy(tip).add(to).multiplyScalar(0.5);
        tip.sub(to);
        mesh.scale.y = Math.max(0.01, tip.length());
        mesh.quaternion.setFromUnitVectors(UP, tip.normalize());
      });
    },
  };
}

const TAU = Math.PI * 2, AHEAD = new THREE.Vector3(0, 0, -1);
/** An arrow that points ahead, held by its end. */
export const arrowKit = () => { const k = new Kit().add(rod(0.008, 0.008, 0.7, 6), '#c8a878', { at: [0, 0, -0.35], rot: [Math.PI / 2, 0, 0] }).add(cone(0.022, 0.09, 6), '#dfe8f4', { at: [0, 0, -0.73], rot: [-Math.PI / 2, 0, 0], finish: 'metal' }); for (let i = 0; i < 3; i++) k.add(new THREE.BoxGeometry(0.002, 0.05, 0.12), i ? '#f0ece0' : '#c8402c', { at: [Math.sin((i * TAU) / 3) * 0.026, Math.cos((i * TAU) / 3) * 0.026, -0.08], rot: [0, 0, (-i * TAU) / 3], finish: 'cloth' }); return k; };
/** What hangs from a weapon: a ball on a chain. It falls, swings, lies on the ground and is flung outwards by a blow. It lives in the world, so that it follows every step and turn. */
export function createChain(root, { ball: make, link, links, long, r, from }) {
  const group = new THREE.Group(), weight = make().build(), chain = Array.from({ length: links }, () => link().build()); group.add(weight, ...chain); group.matrixAutoUpdate = false; root.add(group);
  const at = new THREE.Vector3(), was = new THREE.Vector3(), tip = new THREE.Vector3(), out = new THREE.Vector3(), v = new THREE.Vector3(), mid = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), base = new THREE.Vector3(); let fresh = true;
  return {
    /** Where a trail of light begins and ends. */
    ends: () => ({ base: tip.clone().lerp(at, 0.35), tip: at.clone() }),
    /** flung: how hard it is thrown outwards, 0 to 1. */
    update(weapon, dt, flung) {
      root.updateWorldMatrix(true, false); weapon.updateWorldMatrix(true, false); tip.set(0, 0, from).applyMatrix4(weapon.matrixWorld); base.set(0, 0, 0).applyMatrix4(weapon.matrixWorld); weapon.getWorldScale(size); const s = size.x, L = long * s, floor = base.setFromMatrixPosition(root.matrixWorld).y + r * s * 0.8;
      out.set(0, 0, from - 1).applyMatrix4(weapon.matrixWorld).sub(tip).normalize();
      if (fresh || at.distanceTo(tip) > L * 4) { at.copy(tip).addScaledVector(AHEAD, 0.02).y -= L; was.copy(at); fresh = false; }
      for (let n = Math.min(6, Math.ceil(dt * 120)), i = 0; i < n; i++) {
        const h = dt / n; v.copy(at).sub(was).multiplyScalar(Math.exp(-(flung > 0 ? 9 : 2.2) * h)); was.copy(at); at.add(v); at.y -= 20 * s * h * h * (1 - flung * 0.8);
        if (flung > 0) at.addScaledVector(mid.copy(tip).addScaledVector(out, L).sub(at), Math.min(1, flung * 22 * h)); // it follows the blow, a little late
        mid.copy(at).sub(tip); const d = mid.length(); if (d > L) at.copy(tip).addScaledVector(mid, L / d); if (at.y < floor) { at.y = floor; was.lerp(at, 0.25); }
      }
      group.matrix.copy(root.matrixWorld).invert(); group.matrixWorldNeedsUpdate = true;
      const d = Math.max(0.001, at.distanceTo(tip)), sag = Math.sqrt(Math.max(0, L * L - d * d)) * 0.45; out.copy(at).sub(tip).divideScalar(d); turn.setFromUnitVectors(UP, mid.copy(out).negate());
      weight.position.copy(at); weight.scale.setScalar(s); weight.quaternion.copy(turn);
      chain.forEach((l, i) => { const t = (i + 0.5) / links; l.position.copy(tip).lerp(at, t * (1 - (r * s * 0.6) / d)); l.position.y = Math.max(floor - r * s * 0.7, l.position.y - sag * 4 * t * (1 - t)); l.scale.setScalar(s); l.quaternion.copy(turn); if (i % 2) l.rotateY(Math.PI / 2); });
    },
  };
}

// The streak of light behind a dash.
export function createStreak(color) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uPower: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uPower; uniform vec3 uColor;
      void main() {
        float across = abs(vUv.y - 0.5) * 2.0;
        float lines = 0.55 + 0.45 * sin(vUv.y * 46.0);
        float a = pow(1.0 - vUv.x, 1.6) * smoothstep(1.0, 0.3, across) * lines;
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.9, 0.7), smoothstep(0.45, 0.0, across) * 0.7), a * uPower);
        ${asLight(1.5)}
      }`,
  });
  const group = new THREE.Group();
  for (const turn of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    // Runs from the hero backwards.
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.3).translate(2.1, 0, 0).rotateY(-Math.PI / 2).rotateZ(turn), material);
    plane.position.y = 0.8;
    plane.frustumCulled = false;
    group.add(plane);
  }
  group.visible = false;
  return { group, power: material.uniforms.uPower };
}

/**
 * A ribbon of light along the path of a blade. edge: where it starts and ends along the weapon (local z).
 * It hangs in the world while the hero moves on, so it follows the true path of every swing.
 */
export function createRibbon(color, edge, weapon, root, ends) { // ends: gives both by itself, for what is not along the weapon
  const FRAMES = 13, FINE = 5;
  const count = (FRAMES - 1) * FINE + 1;
  const life = 0.19; // seconds
  const positions = new Float32Array(count * 6), place = new Float32Array(count * 4), index = [];
  for (let i = 1; i < count; i++) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('place', new THREE.BufferAttribute(place, 2)); // age from 0 to 1, and 0 at the hilt to 1 at the tip
  g.setIndex(index);
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: 1 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 place; varying vec2 vPlace; void main() { vPlace = place; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vPlace; uniform vec3 uColor; uniform float uPower;
      void main() {
        float fresh = 1.0 - vPlace.x;
        float body = smoothstep(0.0, 0.55, vPlace.y) * smoothstep(1.0, 0.94, vPlace.y);
        float streaks = 0.72 + 0.28 * sin(vPlace.y * 37.0) * sin(vPlace.y * 13.0 + 1.0);
        float rim = smoothstep(0.8, 0.96, vPlace.y) * smoothstep(1.0, 0.97, vPlace.y);
        float a = (body * streaks * fresh * 0.75 + rim * fresh * 0.9) * smoothstep(0.0, 0.25, fresh) * uPower;
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.97, 0.88), rim * 0.8 + fresh * fresh * 0.45), a);
        ${asLight(1.5)}
      }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  root.add(mesh);
  const path = []; // newest first: { base, tip, age, on }
  const curve = (a, b, c, d, t, out) => {
    const t2 = t * t, t3 = t2 * t;
    for (const k of ['x', 'y', 'z']) out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
    return out;
  };
  const spot = new THREE.Vector3();
  return {
    /** on: the weapon is striking. strong: a finisher, which glows more. */
    update(dt, on, strong) {
      if (dt === 0) return;
      for (const p of path) p.age += dt;
      while (path.length && (path.at(-1).age > life || path.length >= FRAMES)) path.pop();
      if (on) {
        root.updateWorldMatrix(true, true);
        path.unshift(ends ? { ...ends(), age: 0 } : { base: weapon.localToWorld(new THREE.Vector3(0, 0, edge[0])), tip: weapon.localToWorld(new THREE.Vector3(0, 0, edge[1])), age: 0 });
      }
      // A hero who wakes up elsewhere leaves no ribbon across the map.
      if (path.length > 1 && path[0].tip.distanceTo(path[1].tip) > 4) path.length = 0;
      mesh.visible = path.length > 1;
      if (!mesh.visible) return;
      material.uniforms.uPower.value = strong ? 1.25 : 0.95;
      root.updateMatrixWorld();
      mesh.matrix.copy(root.matrixWorld).invert();
      mesh.matrixWorldNeedsUpdate = true;
      for (let i = 0; i < count; i++) {
        const at = Math.min(path.length - 1.0001, i / FINE);
        const k = Math.floor(at), t = at - k;
        const p = (n) => path[Math.min(path.length - 1, Math.max(0, n))];
        const age = Math.min(1, (p(k).age * (1 - t) + p(k + 1).age * t) / life);
        for (const [j, side] of [[0, 'base'], [1, 'tip']]) {
          curve(p(k - 1)[side], p(k)[side], p(k + 1)[side], p(k + 2)[side], t, spot);
          spot.toArray(positions, (i * 2 + j) * 3);
          place[(i * 2 + j) * 2] = i / FINE > path.length - 1 ? 1 : age;
          place[(i * 2 + j) * 2 + 1] = j;
        }
      }
      g.attributes.position.needsUpdate = g.attributes.place.needsUpdate = true;
    },
  };
}
