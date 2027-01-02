// The scarecrow on which abilities are tried out. It stands on a pole, takes every blow, and rocks back up again.
import * as THREE from 'three';
import { box, cone, rod } from '../art/kit.js';
import { shape } from './spectacle.js';

const STRAW = ['#b98a35', '#f2d27a'], COAT = ['#6a3527', '#a4573a'], WOOD = ['#5d4029', '#8a6541'], SACK = ['#b79a68', '#e2cb9b'], HAT = ['#4a3a2c', '#7d6346'], DARK = ['#241a14'];
/** A tuft of straw that sticks out at a spot, along (x, y). */
function tuft(x, y, dx, dy, size = 1) { return Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, g = cone(0.022 * size, 0.3 * size, 4).translate(0, 0.14 * size, 0); g.rotateX(Math.sin(a) * 0.5).rotateZ(Math.cos(a) * 0.5); g.rotateZ(-Math.atan2(dx, dy)); return [g.translate(x, y, 0), ...STRAW]; }); }
function straw() {
  const at = (g, x, y, z) => g.translate(x, y, z), eye = (x) => [at(new THREE.SphereGeometry(0.035, 8, 6), x, 1.66, -0.19), ...DARK], parts = [
    [at(rod(0.045, 0.06, 1.5, 8), 0, 0.72, 0.03), ...WOOD], [at(rod(0.035, 0.035, 1.5, 7).rotateZ(Math.PI / 2), 0, 1.24, 0.02), ...WOOD],
    [at(rod(0.17, 0.3, 0.72, 12), 0, 1.0, 0), ...COAT], [at(new THREE.SphereGeometry(0.19, 14, 9).scale(1.15, 0.6, 0.95), 0, 1.35, 0), ...COAT],
    ...[-1, 1].map((s) => [at(rod(0.085, 0.13, 0.5, 10).rotateZ(s * Math.PI / 2), s * 0.36, 1.25, 0), ...COAT]),
    [at(box().scale(0.17, 0.16, 0.03), 0.1, 0.98, -0.245), '#c79a3e', '#dcb55c'], [at(box().scale(0.14, 0.13, 0.03), -0.11, 0.8, -0.265), '#4d6a72', '#6d8d94'], [at(rod(0.245, 0.255, 0.05, 12), 0, 0.86, 0), ...WOOD],
    [at(new THREE.SphereGeometry(0.215, 18, 13).scale(1, 1.08, 0.95), 0, 1.63, 0), ...SACK], eye(-0.08), eye(0.08),
    ...[-2, -1, 0, 1, 2].map((i) => [at(box().scale(0.035, 0.022, 0.02), i * 0.042, 1.545 + Math.abs(i) * 0.014, -0.2 + Math.abs(i) * 0.008), ...DARK]), [at(cone(0.035, 0.12, 6).rotateX(-Math.PI / 2), 0, 1.61, -0.25), '#d8722c', '#f09a4a'],
    [at(rod(0.36, 0.38, 0.03, 20).rotateZ(0.07), 0, 1.77, 0), ...HAT], [at(cone(0.22, 0.42, 14).rotateZ(-0.1), 0.02, 1.98, 0.01), ...HAT], [at(rod(0.2, 0.215, 0.06, 14), 0, 1.82, 0), '#a8432f', '#c95b3e'],
    ...tuft(-0.6, 1.25, -1, -0.15), ...tuft(0.6, 1.25, 1, -0.15), ...tuft(0, 0.68, 0.25, -1, 1.25), ...tuft(0, 0.68, -0.25, -1, 1.25), ...tuft(-0.15, 1.72, -1, 0.1, 0.6), ...tuft(0.15, 1.72, 1, 0.1, 0.6), ...tuft(0, 1.42, 0.5, -0.5, 0.6), ...tuft(0, 1.42, -0.5, -0.5, 0.6),
  ];
  return shape(...parts.map(([g, low, high]) => [g, low, high ?? low]));
}
let made = null;
export function createScarecrow() {
  made ??= { geometry: straw(), material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }) };
  const root = new THREE.Group(), SIZE = 0.86, body = new THREE.Mesh(made.geometry, made.material); body.castShadow = body.receiveShadow = true; body.scale.setScalar(SIZE); root.add(body); let x = 0, z = 0, vx = 0, vz = 0, was = null;
  return {
    root, tall: 2.1 * SIZE, dispose() {},
    pose(f, dt, time) {
      if (was !== null && f.hearts < was - 0.01) { const l = Math.hypot(f.pushX, f.pushZ) || 1, c = Math.cos(f.yaw), s = Math.sin(f.yaw), px = f.pushX / l, pz = f.pushZ / l; vx += (px * s + pz * c) * 5; vz -= (px * c - pz * s) * 5; } was = f.hearts; // pushed over, seen from itself
      const a = f.attack, want = a && !f.gone ? (a.t < a.wait ? 0.38 * Math.min(1, a.t / a.wait) : a.t < a.wait + 0.2 ? -0.7 : 0) : 0, n = Math.max(1, Math.ceil(dt / 0.012));
      for (let i = 0; i < n; i++) { const h = dt / n; vx += ((want - x) * 150 - vx * 7) * h; vz += (-z * 150 - vz * 7) * h; x += vx * h; z += vz * h; }
      const scared = f.fx.fear > 0, dizzy = f.fx.stun > 0.1 && f.heldEl !== 'ice'; body.rotation.set(Math.max(-1, Math.min(1, x)) + (dizzy ? Math.sin(time * 5) * 0.13 : 0) + (f.fx.sleep > 0 ? -0.3 : 0), scared ? Math.sin(time * 38) * 0.14 : Math.sin(time * 1.3 + f.seed) * 0.02, Math.max(-1, Math.min(1, z)) + (dizzy ? Math.cos(time * 5) * 0.13 : 0));
      if (f.gone) body.rotation.x = Math.min(1.5, f.gone * 4);
    },
  };
}
