// The body of a rock monster for players: the same loose boulders with a glow between them as in rockmonster.js, but on the bones of a hero,
// so that it can walk, fight and wear hats like one. It has no movement, weapon or special move of its own.
import * as THREE from 'three';
import { bodyOf } from './bodies.js';
import { clothOf, clothe, trappings } from './clothes.js';
import { HEROES } from './heroes.js';
import { Kit, ball, boulder, cone, limb } from './kit.js';
import { random } from './noise.js';
import { Clay } from './sculpt.js';

/** Its number among the creatures, after the four heroes. */
export const ROCK = 4;
const GLOW = '#ffb03c', STONE = '#7f6e60', MOSS = new THREE.Color('#6f8f45'), CRYSTAL = ['#7a9a3c', '#d6ef8a'];

/** The colour that stands for a creature. */
export const colorOf = (creature) => HEROES[creature]?.color ?? GLOW;

const made = {};

/** What it is made of, in the same form as modelOf in heroes.js, but all of it in stones and nothing sculpted. The parts are shared, so nobody may change them. */
export const rockBody = (wear = null) => (made[wear] ??= wear ? dressed(wear) : build());

/** The same in clothes. They are cut for a smooth body of its size, and go over the stones. */
function dressed(wear) {
  const body = rockBody(), { clay } = body, S = clay.bones.armR.at, E = clay.bones.foreR.at, W = clay.bones.handR.at, under = new Clay(clay.bones, 0.02), over = new Clay(clay.bones, 0.02), fit = { S, E, W, lx: 0.18, x: 0.19, hips: 0.54, sh: 1.2, sw: 0.4, t: 1.86, L: 0.5, a1: 2.3, l1: 1.45, tt: 2.1, k: 1.6, dz: 0.03, throat: 0.19, feet: 'paw', front: 0.43, rock: true };
  const skin = under.layer({ blend: 0.08 }).blob('chest', [0, 1.07, 0.06], [0.465, 0.325, 0.395]).blob('chest', [0, 0.82, 0.03], [0.37, 0.23, 0.33]).blob('hips', [0, 0.58, 0.02], [0.3, 0.21, 0.26])
    .limb(['chest', 'armR', 'armR', 'foreR', 'foreR'], [[0.3, 1.12, 0], [0.42, 1.12, 0], [0.48, 0.97, 0.02], [0.56, 0.77, 0.02], W], [0.22, 0.235, 0.16, 0.165, 0.11], { mirror: true });
  over.names = under.names = clay.names; over.bones = clay.bones; clothe(over, skin, fit, wear); const { chest, hips, arm } = trappings(wear, skin, fit), { rigid } = body;
  return { ...body, geometry: bodyOf(`Rock ${clothOf(wear)}`, over), rigid: { ...rigid, chest: new Kit().include(rigid.chest).include(chest), hips: new Kit().include(rigid.hips).include(hips), ...(arm ? { armR: new Kit().include(rigid.armR).include(arm) } : {}) } };
}

function build() {
  const S = [0.4, 1.1, 0], E = [0.54, 0.86, 0.04], W = [0.6, 0.6, -0.02];
  const clay = new Clay({
    hips: { at: [0, 0.54, 0.02] }, chest: { at: [0, 0.8, 0.02], parent: 'hips' }, head: { at: [0, 1.3, -0.1], parent: 'chest' },
    armR: { at: S, parent: 'chest' }, foreR: { at: E, parent: 'armR' }, handR: { at: W, parent: 'foreR' },
    legR: { at: [0.18, 0.5, 0.02], parent: 'hips' }, shinR: { at: [0.19, 0.29, -0.04], parent: 'legR' }, footR: { at: [0.19, 0.1, 0.02], parent: 'shinR' },
  });
  const rand = random(38);
  // Moss settles on whatever faces up.
  const mossy = (p, n, c) => {
    c.multiplyScalar(0.9 + rand() * 0.18);
    if (n.y > 0.66) c.lerp(MOSS, 0.88);
  };
  const rock = (kit, at, scale, moss = false) => kit.add(boulder(rand() * 90, 2, 0.45), STONE, { at, scale, rot: [0, rand() * 6, 0], finish: 'stone', paint: moss ? mossy : undefined });
  const ember = (kit, at, scale) => kit.add(ball(12, 8), GLOW, { at, scale, finish: 'glow' });

  const hips = new Kit();
  ember(hips, [0, 0.66, 0.02], [0.2, 0.13, 0.17]);
  rock(hips, [0, 0.53, 0.02], [0.25, 0.15, 0.21]);

  const chest = new Kit();
  ember(chest, [0, 0.9, 0.02], [0.3, 0.24, 0.24]);
  rock(chest, [0, 1.06, 0.05], [0.42, 0.28, 0.32], true);
  rock(chest, [0.14, 0.78, -0.05], [0.21, 0.16, 0.2]);
  rock(chest, [-0.15, 0.79, -0.04], [0.2, 0.17, 0.2]);
  rock(chest, [0, 0.82, 0.14], [0.22, 0.18, 0.17]);
  ember(chest, [0, 1.26, -0.06], [0.14, 0.12, 0.13]);
  for (const [x, y, z, h, tilt] of [[0.13, 1.26, 0.2, 0.24, -0.3], [0.03, 1.28, 0.25, 0.32, 0.05], [-0.09, 1.25, 0.22, 0.2, 0.35]]) chest.add(cone(0.055, h, 6), CRYSTAL[0], { at: [x, y, z], rot: [0.5, 0, tilt], top: CRYSTAL[1], finish: 'gloss' });

  const head = new Kit();
  rock(head, [0, 1.49, -0.11], [0.26, 0.19, 0.23], true);
  ember(head, [0, 1.38, -0.11], [0.17, 0.08, 0.16]);
  rock(head, [0, 1.31, -0.16], [0.2, 0.09, 0.19]);
  head.add(boulder(11, 2, 0.45), STONE, { at: [0.1, 1.515, -0.28], rot: [0, 0, 0.2], scale: [0.135, 0.055, 0.085], finish: 'stone', mirror: true }); // heavy brows
  head.add(ball(10, 8), GLOW, { at: [0.09, 1.43, -0.31], scale: [0.048, 0.042, 0.035], finish: 'glow', mirror: true });
  head.add(ball(8, 6), '#fff3c4', { at: [0.09, 1.433, -0.334], scale: [0.026, 0.024, 0.018], finish: 'glow', mirror: true });

  // What it has in place of a hat: a sprout
  const sprout = new Kit().add(limb([[0.04, 1.64, -0.1], [0.05, 1.74, -0.09], [0.08, 1.81, -0.1]], [0.014, 0.011, 0.007], 6), '#5e8f3c', { finish: 'matte' });
  for (const s of [-1, 1]) sprout.add(ball(10, 6), '#8cc152', { at: [0.08 + s * 0.06, 1.825, -0.1], rot: [0, 0, s * 0.5], scale: [0.07, 0.016, 0.038], finish: 'matte' });

  const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const arm = new Kit();
  rock(arm, [S[0] + 0.02, S[1] + 0.02, 0], [0.2, 0.18, 0.19], true);
  ember(arm, between(S, E, 0.62), [0.085, 0.1, 0.085]);
  const fore = new Kit();
  rock(fore, between(E, W, 0.2), [0.125, 0.125, 0.125]);
  ember(fore, between(E, W, 0.7), [0.085, 0.085, 0.085]);
  const hand = new Kit();
  rock(hand, [W[0] + 0.01, W[1] - 0.07, W[2] - 0.01], [0.17, 0.155, 0.175]);

  const leg = new Kit();
  ember(leg, [0.18, 0.45, 0.01], [0.1, 0.09, 0.1]);
  rock(leg, [0.185, 0.36, -0.01], [0.13, 0.1, 0.13]);
  const shin = new Kit();
  ember(shin, [0.19, 0.24, -0.02], [0.085, 0.09, 0.085]);
  const foot = new Kit();
  rock(foot, [0.19, 0.095, -0.02], [0.165, 0.095, 0.2]);

  const lids = new Kit().add(ball(10, 8), '#5d5046', { at: [0.09, 1.43, -0.315], scale: [0.056, 0.05, 0.042], finish: 'stone', mirror: true });
  return {
    size: 0.98, clay, rigid: { head, chest, hips, armR: arm, foreR: fore, handR: hand, legR: leg, shinR: shin, footR: foot }, hatRigid: { head: sprout }, lids,
    fit: { eyes: { x: 0.09, y: 0.13, z: -0.225, size: 0.06, turn: 0.15 }, hat: { y: 0.33, z: 0, size: 0.24 }, neck: { y: 1.21, r: 0.24, front: -0.27 } },
  };
}
