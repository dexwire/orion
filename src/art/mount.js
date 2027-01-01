// A horse to ride. It stands at y 0 and looks towards -z, like everyone else.
import * as THREE from 'three';
import { Kit, ball, cone, limb } from './kit.js';

export const SADDLE = 0.72; // how far up whoever sits on it is
const HIP = 0.86;

/** Returns { root, pose(speed, dt, grounded), dispose() }. */
export function createMount(color = '#8a5a34') {
  const c = new THREE.Color(color), { l } = c.getHSL({}), dark = `#${c.clone().multiplyScalar(0.45).getHexString()}`, pale = `#${c.clone().lerp(new THREE.Color('#fff'), 0.35).getHexString()}`, mane = l > 0.6 ? '#b8a888' : dark, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const trunk = new Kit().add(limb([[0, 0.98, 0.72], [0, 1.0, 0.45], [0, 0.94, 0], [0, 0.98, -0.42], [0, 1.02, -0.66]], [0.16, 0.3, 0.31, 0.31, 0.2], 16), color, { skin: 'fur' }).add(ball(16, 12), color, { at: [0, 1.0, 0.5], scale: [0.29, 0.29, 0.32], skin: 'fur' })
    .add(limb([[0, 0.02, 0], [0, 0.3, 0.08], [0, 0.2, 0.22], [0, -0.42, 0.24]], [0.05, 0.1, 0.11, 0.02], 10), mane, { at: [0, 1.06, 0.74], finish: 'matte', skin: 'fur' })
    .add(ball(16, 10), '#7a2f2a', { at: [0, 1.17, 0], scale: [0.34, 0.1, 0.36], finish: 'cloth' }).add(ball(14, 8), '#5a3a22', { at: [0, 1.22, 0.02], scale: [0.2, 0.09, 0.27] }).add(ball(10, 8), '#5a3a22', { at: [0, 1.29, 0.24], scale: [0.17, 0.09, 0.06] });
  for (const s of [-1, 1]) trunk.add(limb([[s * 0.29, 1.12, 0], [s * 0.32, 0.9, -0.02], [s * 0.33, 0.72, -0.02]], [0.02, 0.018, 0.02], 6), '#3a2618').add(ball(8, 6), '#c8a24a', { at: [s * 0.33, 0.7, -0.02], scale: [0.03, 0.04, 0.09], finish: 'metal' });
  body.add(trunk.build());
  const head = new THREE.Group(); head.position.set(0, 1.08, -0.56); body.add(head);
  const top = new Kit().add(limb([[0, -0.08, 0.08], [0, 0.22, -0.12], [0, 0.56, -0.34]], [0.22, 0.155, 0.115], 14), color, { skin: 'fur' }).add(limb([[0, 0.62, -0.28], [0, 0.6, -0.44], [0, 0.46, -0.66], [0, 0.4, -0.76]], [0.1, 0.135, 0.085, 0.075], 14), color, { skin: 'fur' }).add(ball(12, 8), pale, { at: [0, 0.4, -0.78], scale: [0.078, 0.07, 0.07] })
    .add(limb([[0, 0.72, -0.34], [0, 0.56, -0.16], [0, 0.26, 0.06], [0, 0.04, 0.2]], [0.045, 0.085, 0.09, 0.03], 8), mane, { scale: [0.7, 1, 1], skin: 'fur' }).add(ball(8, 6), mane, { at: [0, 0.72, -0.44], scale: [0.045, 0.05, 0.09] }).add(limb([[-0.09, 0.5, -0.56], [0, 0.53, -0.59], [0.09, 0.5, -0.56]], [0.014, 0.014, 0.014], 6), '#3a2618');
  for (const s of [-1, 1]) top.add(cone(0.045, 0.16, 8), color, { at: [s * 0.075, 0.78, -0.33], rot: [0, 0, -s * 0.2], skin: 'fur' }).add(ball(10, 8), '#1a1210', { at: [s * 0.105, 0.6, -0.5], scale: [0.022, 0.034, 0.034], finish: 'gloss' }).add(ball(6, 5), '#1a1210', { at: [s * 0.04, 0.42, -0.845], scale: 0.014 });
  head.add(top.build());
  const legs = [[-1, -0.46], [1, -0.46], [-1, 0.52], [1, 0.52]].map(([s, z], i) => {
    const hip = new THREE.Group(), knee = new THREE.Group(), back = z > 0 ? 1 : 0; hip.position.set(s * 0.17, HIP, z); knee.position.set(0, -0.4, back * 0.05); hip.add(new Kit().add(limb([[0, 0.14, 0], [0, -0.12, back * 0.02], [0, -0.42, back * 0.05]], [0.14, 0.12 + back * 0.02, 0.062], 10), color, { skin: 'fur' }).build());
    knee.add(new Kit().add(limb([[0, 0.02, 0], [0, -0.2, 0], [0, -0.38, -0.01]], [0.06, 0.042, 0.05], 10), i % 3 ? color : pale, { skin: 'fur' }).add(limb([[0, -0.36, 0], [0, -0.45, -0.02]], [0.056, 0.072], 10), '#241a14').build()); hip.add(knee); body.add(hip); return { hip, knee, back };
  });
  let t = 0, go = 0;
  return {
    root,
    pose(speed, dt, grounded = true) {
      go += (Math.min(1, speed / 6) - go) * Math.min(1, dt * 8); t += dt * (2 + speed * 1.05);
      legs.forEach(({ hip, knee, back }, i) => { const a = t + [0, 0.5, Math.PI, Math.PI + 0.5][i], swing = grounded ? Math.sin(a) * 0.75 * go : back ? 0.7 : -0.8; hip.rotation.x = swing; knee.rotation.x = grounded ? Math.max(0, Math.cos(a)) * 1.1 * go : back ? 0.5 : 1.2; });
      body.position.y = grounded ? Math.abs(Math.sin(t)) * 0.07 * go : 0; body.rotation.x = grounded ? Math.sin(t) * 0.05 * go : 0.12; head.rotation.x = Math.sin(t + 0.6) * 0.1 * go - 0.16 * go + Math.sin(t * 0.3) * 0.03; return body.position.y;
    },
    dispose() { root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
  };
}
