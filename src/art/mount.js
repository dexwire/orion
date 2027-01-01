// A horse to ride. It stands at y 0 and looks towards -z, like everyone else. It is sculpted like the heroes are, and baked with them.
import * as THREE from 'three';
import { bodyOf } from './bodies.js';
import { Kit, ball, limb, ring } from './kit.js';
import { mix, noise, smooth } from './noise.js';
import { Clay, DRESSED, SKIN } from './sculpt.js';

export const SADDLE = 0.72; // how far up whoever sits on it is
const BASE = '#8a7a6a', TAU = Math.PI * 2;
export const HORSE = ['horse coat', 'horse mane', 'horse tack'];
const BONES = {
  trunk: { at: [0, 1.05, 0] }, neck: { at: [0, 1.14, -0.48], parent: 'trunk' }, head: { at: [0, 1.65, -0.9], parent: 'neck' },
  foreR: { at: [0.15, 1.0, -0.42], parent: 'trunk' }, kneeR: { at: [0.15, 0.53, -0.44], parent: 'foreR' }, toeR: { at: [0.15, 0.2, -0.43], parent: 'kneeR' },
  hindR: { at: [0.15, 1.04, 0.5], parent: 'trunk' }, hockR: { at: [0.15, 0.56, 0.66], parent: 'hindR' }, heelR: { at: [0.15, 0.21, 0.62], parent: 'hockR' },
  tail1: { at: [0, 1.22, 0.76], parent: 'trunk' }, tail2: { at: [0, 0.9, 0.98], parent: 'tail1' },
};
let clays = null;
function sculpted() {
  if (clays) return clays;
  const twin = { mirror: true }, dark = new THREE.Color('#2c2420'), pale = new THREE.Color('#f2ebe0'), soft = new THREE.Color('#4a4040');
  const coat = new Clay(BONES, 0.021), skin = coat.layer({ color: BASE, top: '#948472', grain: 'hair', blend: 0.09, paint(p, n, c) {
    const face = p.z < -0.95 && p.y > 1.3;
    if (face) { c.lerp(soft, smooth(-1.25, -1.36, p.z) * 0.75); c.lerp(pale, smooth(0.036, 0.018, Math.abs(p.x) + noise(p.y * 14, 3, 5) * 0.012) * smooth(-0.1, -0.5, n.z) * smooth(1.48, 1.54, p.y)); }
    if (p.y < 0.34) c.lerp(pale, smooth(0.33, 0.25, p.y + noise(p.x * 20 + 9, p.y * 8, p.z * 20 + 9) * 0.06) * 0.85);
    else if (p.y < 0.75) c.lerp(dark, smooth(0.75, 0.42, p.y) * 0.25);
    if (!face) c.lerp(pale, smooth(0.95, 0.8, p.y) * smooth(-0.2, -0.8, n.y) * 0.25);
  } });
  skin.limb('trunk', [[0, 1.07, 0.6], [0, 1.06, 0.3], [0, 1.03, 0.0], [0, 1.05, -0.3], [0, 1.1, -0.5]], [0.17, 0.255, 0.262, 0.262, 0.17])
    .blob('trunk', [0.1, 1.13, 0.5], [0.16, 0.18, 0.25], twin).blob('trunk', [0, 1.26, -0.3], [0.07, 0.07, 0.2]).blob('trunk', [0.12, 1.02, -0.43], [0.13, 0.24, 0.17], twin).blob('trunk', [0.07, 0.99, -0.58], [0.1, 0.14, 0.09], { ...twin, blend: 0.06 })
    .limb(['trunk', 'neck', 'neck', 'head'], [[0, 1.12, -0.42], [0, 1.32, -0.62], [0, 1.52, -0.8], [0, 1.68, -0.9]], [0.2, 0.158, 0.122, 0.1], { flat: 1.1 })
    .limb(['trunk', 'foreR', 'foreR', 'kneeR'], [[0.14, 1.02, -0.43], [0.155, 0.84, -0.41], [0.15, 0.66, -0.43], [0.15, 0.53, -0.45]], [0.12, 0.092, 0.058, 0.054], twin).limb(['kneeR', 'kneeR', 'toeR', 'toeR'], [[0.15, 0.53, -0.45], [0.15, 0.4, -0.435], [0.15, 0.21, -0.43], [0.15, 0.1, -0.475]], [0.053, 0.037, 0.045, 0.044], { ...twin, blend: 0.03 })
    .limb(['trunk', 'hindR', 'hindR', 'hockR'], [[0.12, 1.08, 0.5], [0.155, 0.86, 0.45], [0.15, 0.7, 0.55], [0.15, 0.57, 0.66]], [0.175, 0.138, 0.078, 0.055], twin).limb(['hockR', 'hockR', 'heelR', 'heelR'], [[0.15, 0.59, 0.68], [0.15, 0.44, 0.645], [0.15, 0.22, 0.62], [0.15, 0.1, 0.575]], [0.052, 0.04, 0.046, 0.044], { ...twin, blend: 0.03 });
  const fine = { blend: 0.035 };
  skin.blob('head', [0, 1.72, -0.965], [0.088, 0.1, 0.12], fine).limb('head', [[0, 1.72, -0.99], [0, 1.61, -1.16], [0, 1.52, -1.3]], [0.084, 0.064, 0.056], fine)
    .blob('head', [0.042, 1.635, -0.985], [0.044, 0.092, 0.085], { ...twin, ...fine }).limb('head', [[0, 1.57, -1.02], [0, 1.495, -1.16], [0, 1.455, -1.27]], [0.06, 0.044, 0.038], fine)
    .blob('head', [0, 1.5, -1.325], [0.062, 0.05, 0.05], { blend: 0.02 }).blob('head', [0.032, 1.512, -1.355], [0.026, 0.026, 0.026], { ...twin, blend: 0.02 }).blob('head', [0.04, 1.512, -1.378], [0.011, 0.015, 0.018], { ...twin, cut: true, blend: 0.006 })
    .limb('head', [[0.0, 1.462, -1.375], [0.05, 1.47, -1.32], [0.062, 1.482, -1.25]], [0.005, 0.006, 0.003], { ...twin, cut: true, blend: 0.008 })
    .blob('head', [0.072, 1.7, -1.05], [0.03, 0.028, 0.034], { ...twin, blend: 0.03 }).blob('head', [0.094, 1.698, -1.064], [0.022, 0.018, 0.026], { ...twin, cut: true, blend: 0.008 }).limb('head', [[0.05, 1.742, -1.08], [0.082, 1.737, -1.055], [0.088, 1.72, -1.005]], [0.012, 0.015, 0.008], { ...twin, blend: 0.018 })
    .limb('head', [[0.048, 1.79, -0.935], [0.062, 1.86, -0.935], [0.064, 1.92, -0.95], [0.056, 1.965, -0.965]], [0.024, 0.033, 0.024, 0.004], { ...twin, blend: 0.02 }).limb('head', [[0.058, 1.83, -0.972], [0.066, 1.88, -0.975], [0.064, 1.93, -0.98]], [0.008, 0.017, 0.006], { ...twin, cut: true, blend: 0.008 });
  skin.fine = [{ box: [-0.3, 0.3, 1.58, 9, -9, 9], cell: 0.0125 }];
  const hoof = coat.layer({ color: '#2a211c', top: '#5a4a3e', grain: 'skin', blend: 0.01, cell: 0.014, inside: (x, y) => 0.005 - y });
  for (const [leg, z] of [['toeR', -0.47], ['heelR', 0.58]]) hoof.limb(leg, [[0.15, 0.1, z], [0.15, 0.05, z - 0.02], [0.15, 0.0, z - 0.045]], [0.046, 0.058, 0.07], twin);

  // Mane, forelock and tail, in locks that fall to one side
  const mane = new Clay(BONES, 0.0165), hair = mane.layer({ color: BASE, grain: 'hair', blend: 0.014 });
  for (let i = 0; i < 13; i++) { const t = i / 12, y = mix(1.77, 1.3, t), z = mix(-0.86, -0.36, t ** 1.1), w = noise(i * 2.3 + 4, 2, 7), long = 0.2 + w * 0.12 + Math.sin(t * Math.PI) * 0.06, b = t < 0.14 ? 'head' : 'neck'; hair.limb(b, [[-0.03, y - 0.05, z + 0.02], [0.02, y + 0.035, z + 0.045], [0.095 + w * 0.02 + t * 0.03, y - long * 0.35, z + 0.03], [0.1 + w * 0.05 + t * 0.07, y - long, z + 0.05 + w * 0.05]], [0.04, 0.042, 0.038, 0.005], { per: 3 }); }
  for (const [x, l] of [[0, 0.2], [0.026, 0.15], [-0.03, 0.14]]) hair.limb('head', [[x * 0.5, 1.82, -0.92], [x, 1.825, -1.0], [x * 1.5, 1.82 - l * 0.55, -1.075], [x * 1.4, 1.82 - l, -1.1]], [0.03, 0.033, 0.026, 0.004], { per: 3 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, w = noise(i * 3.3 + 2, 6, 1), x = Math.sin(a), q = Math.cos(a); hair.limb(['tail1', 'tail1', 'tail1', 'tail2', 'tail2'], [[x * 0.012, 1.2, 0.72], [x * 0.03, 1.19 + q * 0.02, 0.86], [x * 0.055, 1.0, 0.965 + q * 0.045], [x * 0.065, 0.72, 0.99 + q * 0.05], [x * 0.03 + w * 0.05 - 0.02, 0.4 + w * 0.12, 0.96 + q * 0.03]], [0.026, 0.036, 0.045, 0.045, 0.005], { per: 3 }); }

  // Blanket, saddle and bridle
  const tack = new Clay(BONES, 0.0165), leather = { color: '#5a3620', top: '#8a5834', grain: 'leather' }, near = (z, half) => Math.abs(z - 0.02) - half;
  tack.layer({ color: '#8a2f2c', top: '#a8403a', grain: 'cloth', blend: 0.09, inside: (x, y, z) => Math.max(near(z, 0.285), 0.93 - y) }).over(skin, 0.014, skin.shapes.flatMap((s, i) => (s.of?.every((b) => b === 'trunk') ? [] : [i])));
  tack.layer({ color: '#d9a94e', top: '#ecc878', grain: 'gold', blend: 0.09, cell: 0.0125, inside: (x, y, z) => Math.max(near(z, 0.29), 0.92 - y, Math.min(0.955 - y, 0.262 - Math.abs(z - 0.02)) * -1) }).over(skin, 0.019, skin.shapes.flatMap((s, i) => (s.of?.every((b) => b === 'trunk') ? [] : [i])));
  tack.layer({ ...leather, blend: 0.05, inside: (x, y, z) => Math.max(near(z, 0.2 - smooth(1.2, 1.0, y) * 0.07), 1.0 - y) }).over(skin, 0.032, skin.shapes.flatMap((s, i) => (s.of?.every((b) => b === 'trunk') ? [] : [i])))
    .limb('trunk', [[-0.1, 1.29, -0.17], [0, 1.37, -0.19], [0.1, 1.29, -0.17]], [0.03, 0.036, 0.03]).limb('trunk', [[-0.15, 1.28, 0.2], [0, 1.37, 0.235], [0.15, 1.28, 0.2]], [0.032, 0.042, 0.032]);
  const strap = tack.layer({ ...leather, color: '#3a2418', blend: 0.004, cell: 0.0115 }), round = (bone, n, at) => { const pts = Array.from({ length: n + 1 }, (_, i) => at((i / n) * TAU)); strap.limb(bone, pts, pts.map(() => 0.0105), { per: 1 }); }, lie = (x, y, z, c) => { const d = [c[0] - x, c[1] - y, c[2] - z]; return Clay.onto(skin, [x, y, z], d, 0.003); };
  const loopOn = (bone, c, u, v) => round(bone, 26, (a) => { const p = c.map((q, i) => q + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * 0.4); return lie(...p, c); });
  loopOn('head', [0, 1.55, -1.22], [1, 0, 0], [0, 0.72, 0.69].map((q) => q * -1)); loopOn('head', [0, 1.69, -0.97], [1, 0, 0], [0, 0.93, 0.3]); loopOn('trunk', [0, 1.03, -0.06], [1, 0, 0], [0, 1, 0]);
  for (const s of [1, -1]) strap.limb('head', [lie(s * 0.3, 1.56, -1.22, [0, 1.55, -1.22]), lie(s * 0.3, 1.63, -1.08, [0, 1.62, -1.1]), lie(s * 0.3, 1.7, -0.97, [0, 1.69, -0.97])], [0.01, 0.01, 0.01]);
  const rein = [[0.07, 1.53, -1.22], [0.16, 1.4, -0.98], [0.15, 1.36, -0.6], [0.06, 1.4, -0.22], [0, 1.41, -0.19]]; for (const s of [1, -1]) strap.limb(['head', 'neck', 'neck', 'trunk', 'trunk'], rein.map(([x, y, z]) => [x * s, y, z]), [0.0085, 0.0085, 0.0085, 0.0085, 0.0085]);
  return (clays = { coat, mane, tack });
}
/** Its three parts. Loaded with loadBodies, or sculpted now if they are not there yet. */
export const horseParts = () => { const { coat, mane, tack } = sculpted(); return [coat, mane, tack].map((clay, i) => bodyOf(HORSE[i], clay)); };

/** The same shape in another colour: light and dark places stay lighter and darker, and white stays white. */
function dyed(g, color) {
  const out = new THREE.BufferGeometry(), c = g.attributes.color.clone(), base = new THREE.Color(BASE), want = new THREE.Color(color), light = (r, q, b) => r * 0.3 + q * 0.6 + b * 0.1, middle = light(base.r, base.g, base.b); for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a); out.setIndex(g.index);
  for (let i = 0; i < c.count; i++) { const r = c.getX(i), q = c.getY(i), b = c.getZ(i), grey = Math.abs(r - b) < 0.12 * Math.max(r, 0.02) + 0.03 && r < 0.05, l = light(r, q, b) / middle; if (grey) continue; const k = Math.min(1.35, l), w = smooth(1.5, 3.2, l); c.setXYZ(i, mix(Math.min(1, want.r * k), r, w), mix(Math.min(1, want.g * k), q, w), mix(Math.min(1, want.b * k), b, w)); }
  out.setAttribute('color', c); return out;
}

// When each leg goes round: fore right, fore left, hind right, hind left. Two and two at a trot, one after the other at a gallop.
const TROT = [0, 0.5, 0.5, 0], GALLOP = [0.62, 0.5, 0.12, 0];

/** Returns { root, pose(speed, dt, grounded), dispose() }. */
export function createMount(color = '#8a5a34') {
  const { coat } = sculpted(), [skin, hair, tack] = horseParts(), c = new THREE.Color(color), { l } = c.getHSL({}), own = [dyed(skin, color), dyed(hair, l > 0.55 ? '#d8c49a' : `#${c.clone().multiplyScalar(0.32).getHexString()}`)], root = new THREE.Group(), body = new THREE.Group(), bones = {}; root.add(body);
  for (const name of coat.names) { const { at, parent } = coat.bones[name], from = parent ? coat.bones[parent].at : [0, 0, 0], bone = (bones[name] = new THREE.Bone()); bone.position.set(...at.map((v, i) => v - from[i])); (parent ? bones[parent] : body).add(bone); }
  const skeleton = new THREE.Skeleton(coat.names.map((n) => bones[n]), coat.names.map((n) => new THREE.Matrix4().makeTranslation(...coat.bones[n].at.map((v) => -v))));
  for (const g of [...own, tack]) { const mesh = new THREE.SkinnedMesh(g, SKIN); body.add(mesh); mesh.bind(skeleton, new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; }
  const fix = (kit, bone) => { const holder = new THREE.Group(); holder.position.set(...coat.bones[bone].at.map((v) => -v)); holder.add(kit.build(DRESSED)); bones[bone].add(holder); return holder; }, fixed = [];
  const face = new Kit(); face.add(ball(18, 12), '#1a100a', { at: [0.079, 1.7, -1.056], scale: [0.0215, 0.021, 0.0235], finish: 'gloss', mirror: true }).add(ball(8, 6), '#ffffff', { at: [0.098, 1.707, -1.066], scale: 0.0036, finish: 'gloss', mirror: true }); fixed.push(fix(face, 'head'));
  const gear = new Kit(); gear.add(limb([[0.285, 1.06, -0.02], [0.315, 0.92, -0.03], [0.325, 0.82, -0.04]], [0.014, 0.011, 0.011], 8), '#3a2418', { finish: 'leather', mirror: true }).add(ring(0.045, 0.008), '#d9a441', { at: [0.326, 0.775, -0.04], rot: [0, 0, 0], scale: [0.9, 1.1, 1], finish: 'metal', mirror: true }); fixed.push(fix(gear, 'trunk'));
  const legs = [['foreR', 'kneeR', 'toeR'], ['foreL', 'kneeL', 'toeL'], ['hindR', 'hockR', 'heelR'], ['hindL', 'hockL', 'heelL']].map((n) => n.map((q) => bones[q]));
  let t = 0, hooves = 0, go = 0, run = 0, air = 0, idle = 0;
  return {
    root, get hooves() { return hooves; },
    pose(speed, dt, grounded = true) {
      const k = Math.min(1, dt * 7), was = t; go += (Math.min(1, speed / 3) - go) * k; run += (smooth(5, 8.5, speed) - run) * k; air += ((grounded ? 0 : 1) - air) * Math.min(1, dt * 9); t = (t + dt * (0.35 + speed * mix(0.24, 0.155, run)) * (go > 0.02 ? 1 : 0)) % 1; idle += dt;
      const on = go * (1 - air);
      // Hooves that come down, for their sound. In a trot two do so as one.
      if (on > 0.4 && legs.some((_, i) => { const down = (((0.25 - mix(TROT[i], GALLOP[i], run)) % 1) + 1) % 1; return was <= t ? down > was && down <= t : down > was || down <= t; })) hooves++;
      legs.forEach(([top, mid, low], i) => {
        const hind = i > 1, a = (t + mix(TROT[i], GALLOP[i], run)) * TAU, s = Math.sin(a), up = Math.max(0, Math.cos(a)), reach = mix(0.42, 0.78, run);
        // Forward through the air with the joints bent, back along the ground with them straight
        top.rotation.x = (s * reach + (hind ? 0.1 : 0.05) * run) * on + (hind ? -0.75 : 0.95) * air; const bend = up ** 0.8 * mix(0.85, 1.35, run) * on + air * (hind ? 0.55 : 1.5); mid.rotation.x = hind ? bend * 0.85 - Math.max(0, -s) * 0.25 * on : -bend; low.rotation.x = (hind ? -0.9 : -0.55) * bend + Math.max(0, -s) * -0.25 * on;
      });
      const beat = t * TAU, rise = run > 0.5 ? Math.sin(beat + 0.9) * 0.065 * run : Math.abs(Math.sin(beat)) * 0.04 * (1 - run); body.position.y = (rise + 0.02) * on; body.rotation.x = Math.sin(beat - 0.5) * 0.065 * run * on + air * 0.14;
      bones.neck.rotation.x = -0.32 * run * on + Math.sin(beat + 0.3) * mix(0.04, 0.12, run) * on + Math.sin(idle * 0.5) * 0.03 * (1 - go); bones.head.rotation.x = 0.2 * run * on - Math.sin(beat) * 0.05 * on + Math.sin(idle * 0.83) * 0.04 * (1 - go); bones.neck.rotation.y = Math.sin(idle * 0.37) * 0.1 * (1 - go);
      bones.tail1.rotation.set(-0.75 * run * on - 0.12 * go - air * 0.5 + Math.sin(beat * 1 + 1) * 0.08 * on, 0, Math.sin(idle * 1.4) * 0.12 * (1 - go)); bones.tail2.rotation.set(-0.35 * run * on + Math.sin(beat + 2.2) * 0.14 * on, 0, Math.sin(idle * 1.4 - 0.9) * 0.18 * (1 - go * 0.6)); return body.position.y;
    },
    dispose() { for (const g of own) g.dispose(); skeleton.dispose(); for (const f of fixed) f.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
  };
}
