// Moves a hero. Every number of a pose is a small spring that chases the pose the hero should be in now.
// That gives weight: moves start gently, overshoot a little and settle, and a blow simply kicks the springs.
import { farOf } from './far.js';
import * as THREE from 'three';
import { DASH, HOP, NOVA, SPIN, ROLL, swingOf } from './shape.js';
import { DRESSED, SKIN } from './sculpt.js';
import { itemById } from './cosmetics.js';
import { amplitude, armAt, bobAt, cadence, legAt, runShare } from './gait.js';
import { KEYS } from './poses.js';
import { WRIST, createBands, createChain, createDome, createLightning, createRibbon, createStreak } from './gear.js';

const N = Object.fromEntries(KEYS.map((key, i) => [key, i]));
const list = (pose) => Float64Array.from(KEYS, (key) => pose[key] ?? 0);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
const ease = (from, to, dt, rate) => from + (to - from) * (1 - Math.exp(-rate * dt));
const hill = (t) => Math.sin(Math.PI * clamp(t, 0, 1));

const FLIP = 0.45; // seconds
const GENTLE = new Set(['bless', 'mend', 'point', 'hide', 'rally', 'flex']), LOUD = new Set(['raise', 'burst', 'slam', 'roar', 'rally', 'flex']); // abilities without a jolt, and those for which hats and tails fly up
const FIGHT = 2.6; // seconds a hero stays on guard after a fight

/** The turn that takes one direction (and the way its joint bends) to another. */
const [ax, ay, az] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const frame = new THREE.Matrix4();
function facing(out, dir, bend) {
  ax.copy(dir).normalize();
  az.crossVectors(ax, bend).normalize();
  ay.crossVectors(az, ax);
  return out.setFromRotationMatrix(frame.makeBasis(ax, ay, az));
}

/** The same for a bone in a plane with this normal. It does not turn over when the bone points past the bend, as a shin does at every step. */
function inPlane(out, dir, normal) {
  ax.copy(dir).normalize();
  ay.crossVectors(normal, ax).normalize();
  return out.setFromRotationMatrix(frame.makeBasis(ax, ay, az.copy(normal)));
}

/** Two bones that reach for a point: an arm or a leg. */
function createReach(bones, names, clay, bendAtRest) {
  const [a, b, c] = names.map((n) => new THREE.Vector3(...clay.bones[n].at));
  const upper = b.clone().sub(a), lower = c.clone().sub(b);
  const l1 = upper.length(), l2 = lower.length();
  const rest1 = facing(new THREE.Quaternion(), upper, bendAtRest).invert(), rest2 = facing(new THREE.Quaternion(), lower, bendAtRest).invert();
  const [first, second, last] = names.map((n) => bones[n]);
  const d = new THREE.Vector3(), side = new THREE.Vector3(), knee = new THREE.Vector3(), normal = new THREE.Vector3();
  const q = new THREE.Quaternion(), inverse = new THREE.Quaternion();
  const offset2 = second.position.clone(), offset3 = last.position.clone();
  return {
    length: l1 + l2, l1, l2,
    /** from: the shoulder or hip. parent: how the bone above is turned. bend: where the elbow or knee goes. end: gets the turn of the lower bone. */
    solve(from, target, parent, bend, end) {
      d.copy(target).sub(from);
      const far = Math.max(0.05, d.length());
      const stretch = clamp(far / ((l1 + l2) * 0.985), 1, 1.18); // a little give, so hands stay on the weapon
      const s1 = l1 * stretch, s2 = l2 * stretch;
      const reach = clamp(far, Math.abs(s1 - s2) + 0.01, (s1 + s2) * 0.999);
      d.divideScalar(far);
      const along = (s1 * s1 - s2 * s2 + reach * reach) / (2 * reach);
      side.copy(bend).addScaledVector(d, -bend.dot(d)).normalize();
      knee.copy(d).multiplyScalar(along).addScaledVector(side, Math.sqrt(Math.max(0, s1 * s1 - along * along)));
      normal.crossVectors(d, side).normalize();
      inPlane(q, knee, normal).multiply(rest1);
      first.quaternion.copy(inverse.copy(parent).invert()).multiply(q);
      inverse.copy(q).invert();
      d.multiplyScalar(reach).sub(knee);
      inPlane(end, d, normal).multiply(rest2);
      second.quaternion.copy(inverse).multiply(end);
      second.position.copy(offset2).multiplyScalar(stretch);
      last.position.copy(offset3).multiplyScalar(stretch);
    },
  };
}

/** Things that hang loose: a tail, a scarf, ears, a beard. Each one swings after the one before it. */
function createLoose(bones, names, { pull, stiff = 70, damp = 7 }) {
  const parts = names.map((name) => ({ bone: bones[name], x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  return (motion, dt, time) => {
    parts.forEach((p, i) => {
      const goal = pull(motion, i, time);
      for (const [k, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) {
        p[v] += ((goal[k] ?? 0) - p[k]) * stiff * dt / (1 + i * 0.35);
        p[v] *= Math.exp(-damp * dt);
        p[k] = clamp(p[k] + p[v] * dt, -1.3, 1.3);
      }
      p.bone.rotation.set(p.x, p.y, p.z);
    });
  };
}

const LOOSE = [
  [['tail1', 'tail2', 'tail3', 'tail4'], { pull: (m, i, t) => ({ x: m.ahead * 0.018 - m.up * 0.03 + 0.04 * Math.sin(t * 1.3 + i), y: -m.turn * 0.13 + m.swing * 0.05 + Math.sin(t * 2.1 - i * 0.8 + m.walk) * (0.07 + m.stride * 0.07) }), stiff: 60, damp: 6 }],
  [['scarf1', 'scarf2'], { pull: (m, i, t) => ({ x: -clamp(m.ahead * 0.13, -0.2, 0.95) * (i ? 0.45 : 1) + clamp(m.up * 0.06, -0.6, 0.6) + Math.sin(t * (7 + m.ahead) + i * 1.4) * (0.02 + m.ahead * 0.014), z: m.turn * 0.14 - m.swing * 0.06 }), stiff: 90, damp: 6 }],
  ...['R', 'L'].map((s) => [[`ear${s}`, `ear2${s}`], { pull: (m, i, t) => { const k = s === 'R' ? 1 : -1; return { y: -k * clamp(m.ahead * 0.055, -0.2, 0.4) - m.turn * 0.05, z: k * (clamp(-m.up * 0.07, -0.5, 0.6) - m.bob * 0.12 + Math.max(0, Math.sin(t * 0.9 + k)) ** 24 * 0.35 - m.sad * 0.5) }; }, stiff: 170, damp: 7 }]),
  [['beard1', 'beard2'], { pull: (m, i) => ({ x: clamp(m.up * 0.05, -0.12, 0.35) + m.bob * 0.1, z: -m.turn * 0.06 + m.swing * 0.04 }), stiff: 130, damp: 7 }],
  [['hat1', 'hat2', 'hat3'], { pull: (m, i, t) => ({ x: -clamp(m.ahead * 0.035, -0.1, 0.25) - m.bob * 0.1, z: clamp(m.up * 0.05, -0.4, 0.4) + m.turn * 0.07 - m.swing * 0.04 + Math.sin(t * 1.4 - i) * 0.03 }), stiff: 80, damp: 5 }],
];

const BLINK_TIME = 0.11, UP = new THREE.Vector3(0, 1, 0);

export function createRig(index, color, model) {
  const { clay, geometry, rigid, size } = model;
  const root = new THREE.Group();
  // Flips and rolls turn around the middle of the body, not the feet.
  const centre = clay.bones.hips.at[1] * 1.15;
  const middle = new THREE.Group();
  middle.rotation.order = 'ZXY';
  const body = new THREE.Group();
  body.position.y = -centre;
  middle.add(body);
  root.add(middle);

  const bones = {};
  for (const name of clay.names) {
    const { at, parent } = clay.bones[name];
    const bone = bones[name] = new THREE.Bone();
    const from = parent ? clay.bones[parent].at : [0, 0, 0];
    bone.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]);
    (parent ? bones[parent] : body).add(bone);
  }
  const skeleton = new THREE.Skeleton(clay.names.map((name) => bones[name]), clay.names.map((name) => new THREE.Matrix4().makeTranslation(...clay.bones[name].at.map((v) => -v))));
  const wrap = (skin) => {
    const mesh = new THREE.SkinnedMesh(skin, model.skin ?? SKIN);
    body.add(mesh);
    mesh.bind(skeleton, new THREE.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };
  /** Fixes a rigid thing, drawn where it belongs on the sculpture, to a bone. */
  const attach = (kit, name, mirrored = false) => {
    const thing = kit.build(DRESSED, !model.folk); // the body alone is shadow enough for a villager
    const holder = new THREE.Group();
    holder.position.set(...clay.bones[name].at.map((v) => -v));
    if (mirrored) thing.scale.x = -1;
    holder.add(thing);
    bones[name].add(holder);
    return holder;
  };
  const skin = geometry && wrap(geometry); // a rock monster has none
  for (const extra of model.extras ?? []) wrap(extra);
  const small = []; // things nobody can make out from afar
  for (const [name, kit] of Object.entries(rigid)) {
    const part = attach(kit, name);
    if (name !== 'head') small.push(part);
    const twin = name.replace(/R$/, 'L');
    if (twin !== name && !rigid[twin]) small.push(attach(kit, twin, true));
  }
  const lids = attach(model.lids, 'head');
  const ownHat = model.hatRigid && [...(model.hatGeometry ? [wrap(model.hatGeometry)] : []), ...Object.entries(model.hatRigid).map(([name, kit]) => attach(kit, name))];
  const worn = new Map(); // slot -> { id, thing }

  const held = (kit) => {
    const group = kit.build(DRESSED);
    group.rotation.order = 'YXZ';
    body.add(group);
    return group;
  };
  const weapon = held(model.weapon);
  weapon.scale.setScalar(model.weaponScale ?? 1);
  const map = model.map && held(model.map);
  const bands = model.fork && createBands(model.fork);
  if (bands) body.add(bands.group);
  // Each wing sits in a frame that is mirrored for the left side, so both take the same angles.
  const wings = model.wing && [1, -1].map((side) => {
    const holder = new THREE.Group();
    const [x, y, z] = model.wingAt, chest = clay.bones.chest.at;
    holder.position.set(x * side, y - chest[1], z - chest[2]);
    holder.scale.setScalar(model.wingScale ?? 1);
    holder.scale.x *= side;
    const arm = model.wing.build(DRESSED);
    const tip = model.wingTip.build(DRESSED);
    tip.position.set(...WRIST);
    arm.add(tip);
    holder.add(arm);
    bones.chest.add(holder);
    return { arm, tip };
  });
  const dome = model.dome && createDome(model.dome);
  if (dome) root.add(dome.mesh);
  const bolts = model.lightning && createLightning();
  bolts?.forEach((bolt) => { bolt.position.set(...model.lightning); weapon.add(bolt); });
  const chain = model.chain && createChain(root, model.chain);
  const ribbon = (model.edge || chain) && createRibbon(model.glow ?? color, model.edge, weapon, root, chain?.ends);
  // The dash is Blinx's own, unless the model says otherwise.
  const streakColor = model.streak;
  const streak = streakColor ? createStreak(streakColor) : null;
  if (streak) root.add(streak.group);

  // Arms bend down and out, legs bend forward.
  const bend = { armR: new THREE.Vector3(0.45, -0.75, 0.5), armL: new THREE.Vector3(-0.45, -0.75, 0.5), legR: new THREE.Vector3(0.03, 0, -1), legL: new THREE.Vector3(-0.03, 0, -1) };
  const arms = ['R', 'L'].map((s) => createReach(bones, [`arm${s}`, `fore${s}`, `hand${s}`], clay, new THREE.Vector3(0, -0.2, 1)));
  const legs = ['R', 'L'].map((s) => createReach(bones, [`leg${s}`, `shin${s}`, `foot${s}`], clay, new THREE.Vector3(0, 0, -1)));
  const loose = LOOSE.filter(([names]) => names.every((name) => bones[name])).map(([names, options]) => createLoose(bones, names, options));

  const poses = {};
  for (const [name, pose] of Object.entries(model.poses)) {
    if (name === 'leaning' || name === 'carrying') continue;
    poses[name] = name === 'swings' ? pose.map((s) => ({ ...s, windup: list(s.windup), middle: list(s.middle), end: list(s.end) })) : list(pose);
  }
  const at = Float64Array.from(poses.idle); // where every number is
  const speed = new Float64Array(KEYS.length);
  const goal = Float64Array.from(poses.idle);
  const kick = (key, v) => { speed[N[key]] += v; };
  const blend = (to, t) => { for (let i = 0; i < goal.length; i++) goal[i] = mix(goal[i], to[i], t); };

  // Scratch space
  const V = () => new THREE.Vector3();
  const hipsTurn = new THREE.Quaternion(), chestTurn = new THREE.Quaternion(), end = new THREE.Quaternion(), flat = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  /** Turns a hand so that the grip of the weapon runs through it. end: the turn of the forearm. Returns where the grip is, seen from the wrist. */
  const palms = ['R', 'L'].map((s) => { const [e, w] = [`fore${s}`, `hand${s}`].map((n) => clay.bones[n].at), d = V().set(w[0] - e[0], w[1] - e[1], 0).normalize(), k = s === 'R' ? 1 : -1; return { bone: bones[`hand${s}`], dir: d, out: V().set(-d.y * k, d.x * k, 0) }; });
  const shaft = V(), across = V(), wrist = new THREE.Quaternion(), undo = new THREE.Quaternion(), STRAIGHT = new THREE.Quaternion(), holds = Boolean(model.weapon?.parts?.size) && (!model.fork || Boolean(model.fork.bow));
  function hold({ bone, dir, out }, end, share) {
    shaft.set(0, 0, -1).applyEuler(weapon.rotation); across.copy(out).applyQuaternion(end); wrist.setFromUnitVectors(across, shaft); const far = 2 * Math.acos(Math.min(1, Math.abs(wrist.w)));
    share *= Math.min(1, 1.35 / Math.max(0.01, far)); wrist.slerp(STRAIGHT, 1 - share); wrist.multiply(end); bone.quaternion.copy(undo.copy(end).invert()).multiply(wrist); return grip.copy(dir).applyQuaternion(wrist).multiplyScalar(size * 0.05);
  }
  const hipsAt = V(), chestAt = V(), from = V(), hand = V(), left = V(), foot = V(), knees = V(), axis = V(), grip = V();
  const pouch = new THREE.Vector3(0, 0.7, -0.4), pouchGoal = V();
  const chestOffset = bones.chest.position.clone(), local = (name) => bones[name].position.clone();
  const shoulders = [local('armR'), local('armL')], hipJoints = [local('legR'), local('legL')];
  const ankles = [clay.bones.footR.at, clay.bones.footL.at];

  // Arms and legs that swing: see gait.js
  const TURN = Math.PI * 2, moves = { ahead: 0, down: 0, toe: 0, load: 0, arm: 0, elbow: 0 }, upperArm = V(), lowerArm = V(), elbows = V(), legSize = legs[0].length;
  const splay = ['x', 'lx'].map((k, i) => clamp((Math.abs(poses.idle[N[k]]) - Math.abs(clay.bones[i ? 'armL' : 'armR'].at[0])) / arms[i].length, 0.06, 0.34));
  let walk = 0, lastSide = 0, gait = 0, stride = 0, heading = 0, guard = 0, air = 0, flip = 0, airJumps = 1, fly = 0, level = 0, bank = 0, beat = 0, dash = 0, charge = 0;
  let talk = 0, low = 0;
  let fight = 0; // seconds left on guard
  let hearts = null, blink = 2, wince = 0, wasGrounded = true, fallSpeed = 0;
  let last = null; // { x, y, z, yaw } in the frame before
  const motion = { ahead: 0, aside: 0, up: 0, turn: 0, swing: 0, bob: 0, walk: 0, stride: 0, sad: 0 };

  /** Moves the springs. strength: how tightly they follow. bounce: 1 stops dead, lower overshoots. */
  function spring(dt, strength, bounce) {
    const n = Math.max(1, Math.ceil(dt * 240));
    const h = dt / n;
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < at.length; i++) {
        speed[i] = (speed[i] + (goal[i] - at[i]) * strength * strength * h) / (1 + 2 * bounce * strength * h);
        at[i] += speed[i] * h;
      }
    }
  }

  /** Lets an arm swing from the shoulder, which is at from. to: where the hand would be without it. Sets elbows, where the elbow goes. */
  function swingArm(i, to, share, phase, run, reach, sway) {
    elbows.copy(i ? bend.armL : bend.armR); if (share < 0.01) return;
    const busy = i === 0 && holds, k = i ? -1 : 1, { l1, l2 } = arms[i]; armAt(moves, phase, run, (busy ? 0.55 : 1) * mix(0.75, 1, reach));
    const a = moves.arm - (busy ? 0.1 : 0), e = a + moves.elbow * (busy ? mix(1, 0.6, run) : 1), out = splay[i], inward = mix(0.0, 0.3, run) * (busy ? 0 : 1);
    upperArm.set(k * out, -Math.cos(a), -Math.sin(a)).normalize(); lowerArm.set(k * (out * 0.5 - inward), -Math.cos(e), -Math.sin(e)).normalize();
    upperArm.applyAxisAngle(UP, sway * 0.5); lowerArm.applyAxisAngle(UP, sway * 0.5);
    grip.copy(from).addScaledVector(upperArm, l1).addScaledVector(lowerArm, l2); to.lerp(grip, share); elbows.normalize().lerp(upperArm.sub(lowerArm).normalize(), share);
  }

  return {
    root,
    size,
    bones,
    weapon,
    /** Where the weapon hand and the other one are, in the world. */
    hands(out, second = false) { return bones[second ? 'handL' : 'handR'].getWorldPosition(out); },
    dispose() { this.detail(true); root.traverse((m) => { if (m.userData.far && m.userData.far !== m.geometry) m.userData.far.dispose(); }); root.traverse((o) => { if (o.userData.own) o.geometry?.dispose(); o.skeleton?.dispose(); if (o.material?.isShaderMaterial) o.material.dispose(); }); },
    /** Draws fewer details from far away. */
    detail(close) {
      root.traverse((m) => { if (!m.isMesh || !m.geometry.index || m.material.isShaderMaterial || m.isInstancedMesh) return; const d = m.userData; d.near ??= m.geometry; m.geometry = close ? d.near : (d.far ??= farOf(d.near)); });
      for (const part of small) part.visible = close;
    },
    /** wearing: slot -> item id, see cosmetics.js. */
    wear(wearing) {
      for (const slot of ['hat', 'face', 'neck']) {
        const id = wearing[slot];
        const old = worn.get(slot);
        if (old?.id === id) continue;
        if (old) {
          old.thing.removeFromParent();
          old.thing.traverse((o) => o.geometry?.dispose());
          worn.delete(slot);
        }
        const item = id && itemById(id);
        if (!item) continue;
        const thing = item.build(model.fit).build(DRESSED);
        if (slot === 'neck') thing.position.set(...clay.bones.chest.at.map((v) => -v));
        bones[slot === 'neck' ? 'chest' : 'head'].add(thing);
        worn.set(slot, { id, thing });
      }
      ownHat?.forEach((part) => { part.visible = !worn.has('hat'); });
    },
    pose(f, dt, time) {
      // Time stands still for a moment when a blow lands. Only a shiver goes through the body.
      const frozen = f.freeze > 0;
      if (frozen) dt *= 0.1;
      const shiver = frozen ? Math.sin(time * 190) * 0.016 : 0;

      // ---- What is going on
      const attacking = f.attackTime >= 0;
      if (attacking || f.blocking || f.stun > 0) fight = FIGHT;
      fight = Math.max(0, fight - dt);
      if (hearts !== null && f.hearts < hearts) {
        // Struck: everything snaps back.
        kick('cp', 9); kick('np', 11); kick('hp', 3); kick('sz', 1.6); kick('cr', (Math.random() - 0.5) * 9); kick('dip', 1.4); kick('ly', 2.5); kick('y', 1.6);
        wince = 0.35;
      }
      hearts = f.hearts;
      if (f.blockedFlash > 0.24) { kick('z', 2.2); kick('sz', 1.5); kick('cp', 3); }
      // The dome bursts: he goes up on his toes, then down into his knees.
      if (charge > NOVA.hold * 0.9 && f.charge === 0 && f.domeless > 0) { kick('dip', 4); kick('y', -5); kick('cp', -6); }
      charge = f.charge;
      if (f.grounded && !wasGrounded) { kick('dip', clamp(-fallSpeed * 0.2, 0, 2.6)); kick('cp', -clamp(-fallSpeed * 0.3, 0, 3)); kick('np', -2); }
      wasGrounded = f.grounded;
      fallSpeed = f.vy;

      last ??= { x: f.x, y: f.y, z: f.z, yaw: f.yaw };
      if (dt > 0 && !frozen) {
        const dx = f.x - last.x, dz = f.z - last.z;
        const ahead = Math.hypot(dx, dz) < 3 ? (-dx * Math.sin(f.yaw) - dz * Math.cos(f.yaw)) / dt : 0;
        const aside = Math.hypot(dx, dz) < 3 ? (dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw)) / dt : 0;
        motion.aside = ease(motion.aside, clamp(aside, -12, 12), dt, 16);
        let turned = f.yaw - last.yaw;
        turned = Math.atan2(Math.sin(turned), Math.cos(turned)) / dt;
        motion.ahead = ease(motion.ahead, clamp(ahead, -8, 16), dt, 16);
        motion.up = ease(motion.up, clamp((f.y - last.y) / dt, -12, 12), dt, 16);
        motion.turn = ease(motion.turn, clamp(turned, -5, 5), dt, 12);
        last = { x: f.x, y: f.y, z: f.z, yaw: f.yaw };
      }
      gait = ease(gait, f.speed, dt, 9); // the legs take a moment to follow
      // Whoever moves aside or backwards steps that way.
      const moving = Math.hypot(motion.ahead, motion.aside) > 0.6, backwards = f.speed < 0 || (moving && motion.ahead < -0.25 * Math.abs(motion.aside) - 0.2);
      heading = ease(heading, moving ? clamp(Math.atan2(motion.aside * (backwards ? -1 : 1), Math.abs(motion.ahead)), -1.2, 1.2) : 0, dt, 9);
      const pace = clamp(Math.abs(gait) / 7, 0, 1);
      const shuffle = clamp(Math.abs(motion.turn) / 2.8, 0, 1) * (1 - pace) * 0.45; // small steps while turning on the spot
      const quick = Math.abs(gait), long = size * legSize * root.scale.x, run = runShare(quick / Math.max(1, long / 0.6) ** 0.5), reach = Math.max(amplitude(quick, long, run), 0); // giants take longer steps, and fewer
      walk += ((backwards ? -1 : 1) * cadence(quick, long) + shuffle * 1.7) * TURN * dt;
      walk %= TURN * 2;
      // Counts the feet as they come down, for the sound of the steps
      const side = Math.floor(walk / Math.PI); if (side !== lastSide) { lastSide = side; if (quick > 0.5 && stride > 0.4 && f.grounded) f.footfalls = (f.footfalls ?? 0) + 1; }
      stride = ease(stride, f.grounded && f.dash === 0 ? Math.max(smooth(quick / 1.1), shuffle) : 0, dt, 10);
      guard = ease(guard, f.blocking ? 1 : 0, dt, 20);
      air = ease(air, f.grounded ? 0 : 1, dt, 14);
      const breathe = Math.sin(time * 2.2 + index * 1.7);
      const cycle = walk / TURN, swingLow = Math.cos(walk + 0.2), over = Math.sin(walk); // of the right leg: ahead and back, and when the body is over it
      const step = swingLow * mix(0.6, 1, run) * reach;

      // ---- Which pose to go for
      const rolling = f.dash > 0 && f.dashKind === 'roll', hopping = f.dash > 0 && f.dashKind === 'hop', dashing = f.dash > 0 && f.dashKind === 'dash';
      const onGuard = smooth(fight * 2);
      goal.set(poses.idle);
      blend(poses.ready, onGuard);
      blend(poses.run, stride * (1 - onGuard * 0.45) * (f.speed < 0 ? 0.5 : 1));
      for (const key of ['hp', 'cp', 'np']) goal[N[key]] *= mix(1, 0.3, stride * (1 - run) * (1 - onGuard)); // upright while walking
      goal[N.dip] *= mix(1, 0.1, stride * (1 - onGuard)); // the legs say how low the body is
      if (!f.grounded) blend(poses.air, air);
      low = ease(low, f.sneak || f.bent ? 1 : 0, dt, 9); if (low > 0.01) { goal[N.dip] += (f.bent ? 0.2 : 0.13) * low; goal[N.cp] -= (f.bent ? 0.6 : 0.34) * low; goal[N.hp] -= 0.16 * low; goal[N.np] += 0.3 * low; goal[N.lz] -= 0.1 * low; }
      if (f.blocking && poses.block) blend(poses.block, 1);
      if (fly > 0.05 && poses.fly) blend(poses.fly, fly);
      if (poses.talk) {
        talk = ease(talk, f.talking ? 1 : 0, dt, 9);
        blend(poses.talk, talk);
        goal[N.lx] += Math.sin(time * 9) * 0.11 * talk;
        goal[N.np] += Math.sin(time * 6) * 0.07 * talk;
      }
      let strength = 13, bounce = 0.72;
      if (dashing) { goal.set(poses.dash); strength = 42; bounce = 0.9; }
      if (hopping) {
        // Leans into it with the arms back, then reaches out with the feet
        const t = 1 - f.dash / HOP.time;
        blend(poses.air, 1);
        goal[N.cp] -= 0.35 * (1 - t); goal[N.hp] -= 0.2 - t * 0.45; goal[N.np] += 0.25; goal[N.lz] += 0.16; goal[N.rz] -= t * 0.16; goal[N.fz] -= t * 0.24;
        strength = 30; bounce = 0.8;
      }
      if (f.blocking) { strength = 26; bounce = 0.75; }

      let through = -1; // how far into the strike, 0 to 1
      let spin = 0;
      const planted = 1 - stride * 0.75; // running legs keep running
      if (attacking) {
        const { windup, active, recover } = swingOf(f);
        const swing = poses.swings[f.combo];
        const feet = goal.slice(N.rx);
        // The weapon starts to move just before the blow counts, so it is on the target when it lands.
        const lead = swingOf(f).shot ? 0 : swing.heavy ? 0.14 : 0.08;
        const length = swing.heavy ? lead + 0.03 : lead + active;
        if (f.attackTime < windup - lead) {
          goal.set(swing.windup);
          strength = clamp(3.6 / (windup - lead), 14, 40);
          bounce = 0.95;
        } else {
          through = (f.attackTime - windup + lead) / length;
          // Slow, then very fast: most of the way is covered in the first half.
          const t = 1 - (1 - clamp(through, 0, 1)) ** 1.7;
          const { windup: a, middle: m, end: z } = swing;
          for (let i = 0; i < goal.length; i++) goal[i] = mix(mix(a[i], 2 * m[i] - (a[i] + z[i]) / 2, t), mix(2 * m[i] - (a[i] + z[i]) / 2, z[i], t), t);
          if (swing.spin) spin = Math.PI * 2 * smooth(through * 0.95 + 0.05) * (through < 1 ? 1 : 0);
          if (through < 1) { strength = 80; bounce = 0.9; } else { strength = swing.heavy ? 20 : 17; bounce = 0.5; }
          if (through >= 1 + (recover * 0.55 + active + lead - length) / length) blend(poses.ready, 0.45);
        }
        for (let i = 0; i < 6; i++) goal[N.rx + i] = mix(feet[i], goal[N.rx + i], planted * (f.grounded ? 1 : 0.6));
      }
      // An ability: wound up for as long as it is held, then let go. f.act: one of ACTS in manner.js. f.actTime: seconds since it began. f.actOut: seconds since it was let go, below 0 before.
      const acting = f.act === 'strike' ? (f.actOut < 0 ? poses.swings[2]?.windup : null) : f.act === 'spring' && f.actOut >= 0 ? null : poses[`${f.act}${f.actOut < 0 ? 0 : 1}`], low1 = f.act === 'plant' || f.act === 'hide';
      if (f.act && acting) {
        const feet = goal.slice(N.rx), out = f.actOut >= 0, hard = out && !GENTLE.has(f.act);
        goal.set(acting);
        if (!f.grounded && goal[N.dip] > 0.1) goal[N.dip] = 0.1;
        strength = out ? (hard ? 58 : 34) : 30; bounce = out ? (hard ? 0.68 : 0.85) : 0.95; fight = FIGHT;
        if (f.act === 'roar' && out) { const shake = Math.exp(-f.actOut * 4); goal[N.ny] += Math.sin(f.actOut * 60) * 0.12 * shake; goal[N.ly] += Math.sin(f.actOut * 70) * 0.03 * shake; goal[N.y] -= Math.sin(f.actOut * 70) * 0.03 * shake; }
        const share = f.grounded ? (low1 ? Math.max(planted, 0.5) : planted) : 0.3;
        for (let i = 0; i < 6; i++) goal[N.rx + i] = mix(feet[i], goal[N.rx + i], share);
      }
      const whirling = f.spin > 0 && poses.spin;
      if (whirling) {
        const t = 1 - f.spin / SPIN.time;
        goal.set(poses.spin);
        spin = Math.PI * 4 * (1 - (1 - t) ** 1.6); // twice around, fast at first
        strength = 60; bounce = 0.9; fight = FIGHT;
      }
      if (f.stun > 0 && f.down === 0) {
        goal[N.cp] = 0.3; goal[N.np] = 0.25; goal[N.dip] += 0.05; goal[N.lx] -= 0.1; goal[N.ly] += 0.15;
      }
      if (f.down > 0) {
        goal.set(poses.idle);
        goal[N.x] = 0.4; goal[N.lx] = -0.42; goal[N.z] = goal[N.lz] = 0.02; goal[N.pitch] = 0.1; goal[N.yaw] = -1.2; goal[N.rx] = 0.07; goal[N.fx] = -0.06;
        strength = 9; bounce = 0.5;
      }
      spring(dt, strength, bounce);
      const v = (key) => at[N[key]];
      motion.swing = speed[N.cy];
      motion.bob = clamp(speed[N.dip] * 0.5 + Math.sin(walk * 2) * stride * mix(0.5, 1, run), -1.5, 1.5);
      motion.walk = walk * 0.5;
      motion.stride = stride;
      motion.sad = f.down > 0 || f.stun > 0 ? 1 : 0;

      // ---- The body as a whole: flips, rolls, flight
      if (f.airJumps < airJumps) flip = FLIP;
      airJumps = f.airJumps;
      flip = f.grounded ? 0 : Math.max(0, flip - dt);
      middle.rotation.set(0, spin, 0);
      if (hopping) middle.rotation.x = -0.32 * Math.cos(Math.PI * (1 - f.dash / HOP.time)); // forward, and back for the landing
      if (flip > 0 && !wings) middle.rotation.x = -Math.PI * 2 * smooth(1 - flip / FLIP);
      const curl = rolling ? Math.sin(Math.PI * Math.min(1, (f.dash / ROLL.time) * 1.15)) : 0;
      middle.position.set(shiver, centre * size * (1 - curl * 0.38), 0);
      // Stretches when fast, squashes on landing
      const squash = clamp(v('dip') * 0.16 + clamp(speed[N.dip], -2, 2) * 0.02, -0.08, 0.1);
      middle.scale.set(size * (1 + squash * 0.6), size * (1 - squash) * (1 - curl * 0.1), size * (1 + squash * 0.6));
      if (rolling) {
        const angle = Math.atan2(-f.dashX, -f.dashZ) - f.yaw;
        axis.set(-Math.cos(angle), 0, Math.sin(angle));
        middle.quaternion.setFromAxisAngle(axis, Math.PI * 2 * (1 - f.dash / ROLL.time));
      }
      dash = ease(dash, dashing ? 1 : 0, dt, dashing ? 40 : 9);
      if (wings) {
        fly = ease(fly, f.gliding ? 1 : 0, dt, f.gliding ? 11 : 9);
        level = ease(level, smooth((9 - f.vy) / 10), dt, 6);
        bank = ease(bank, clamp(motion.turn / 2.8, -1, 1) * 0.5 * fly, dt, 5);
        // Lies flat in the air like a bird, and straightens up to swing the hammer.
        middle.rotation.x = -fly * (0.55 + level * 0.6) * (f.act ? 0.3 : attacking ? 0.55 : 1);
        middle.rotation.z = bank;
      }
      if (f.down > 0) {
        const t = Math.min(1, (f.stats.downTime - f.down) * 3);
        middle.rotation.x = t * t * 1.5;
        middle.position.y = mix(centre, 0.17, t * t) * size + hill((f.stats.downTime - f.down) * 3 - 1) * 0.08;
      }

      // ---- Hips and chest
      const tuck = (flip > 0 && !wings ? 0.24 : 0) + curl * 0.2;
      const bounceUp = bobAt(cycle, run) * legSize * stride * (shuffle > 0.1 ? 0.5 : 1);
      const hipsY = clay.bones.hips.at[1] - v('dip') + bounceUp;
      const lean = clamp(motion.turn * pace * 0.05, -0.2, 0.2);
      hipsAt.set(v('sx') + over * mix(0.022, 0.01, run) * stride, hipsY, clay.bones.hips.at[2] + v('sz'));
      hipsTurn.setFromEuler(euler.set(v('hp') - curl * 0.7, v('hy') + step * 0.15 * stride, v('hr') + lean + over * 0.045 * stride));
      bones.hips.position.copy(hipsAt);
      bones.hips.quaternion.copy(hipsTurn);
      const sway = -step * 0.32 * stride; // shoulders go against the hips
      flat.setFromEuler(euler.set(v('cp') + breathe * 0.012 - curl * 0.8, v('cy') + sway + shiver * 2, v('cr') + lean * 0.6 - over * 0.05 * stride));
      bones.chest.quaternion.copy(flat);
      bones.chest.scale.setScalar(1 + breathe * 0.008);
      chestAt.copy(chestOffset).applyQuaternion(hipsTurn).add(hipsAt);
      chestTurn.copy(hipsTurn).multiply(flat);

      // ---- The head keeps looking where the hero goes
      const calm = (1 - onGuard) * (1 - stride);
      bones.head.rotation.set(
        clamp(v('np') - (v('cp') + v('hp')) * 0.55 - (wings ? middle.rotation.x * 0.75 * fly : 0) - curl * 0.6, -0.8, 1),
        clamp(v('ny') - sway - step * 0.15 * stride + clamp(motion.turn * 0.09, -0.3, 0.3) + Math.sin(time * 0.7 + index * 2) * Math.sin(time * 0.31) * 0.4 * calm, -1.1, 1.1),
        -(v('cr') + v('hr')) * 0.6 + Math.sin(time * 0.5 + index) * 0.06 * calm, 'YXZ');

      // ---- Hands and weapon
      const relaxed = attacking || whirling || f.blocking || f.dash > 0 ? 0 : 1;
      const cos = Math.cos(sway * relaxed), sin = Math.sin(sway * relaxed);
      const drop = hipsY - clay.bones.hips.at[1]; // the hands go up and down with the hips
      hand.set(v('x') * cos + v('z') * sin + v('sx') * 0.7, v('y') + drop * 0.8 + breathe * 0.006, v('z') * cos - v('x') * sin + v('sz') * 0.8);
      const loosely = stride * relaxed * (1 - onGuard * 0.55) * (1 - low * 0.4) * (1 - Math.max(talk, fly, air, f.riding === true || f.stun > 0 ? 1 : 0)) * (f.act ? 0 : 1);
      from.copy(shoulders[0]).applyQuaternion(chestTurn).add(chestAt);
      swingArm(0, hand, loosely * (1 - clamp(v('two'), 0, 1)), cycle, run, reach, sway);
      if (curl) hand.lerp(grip.set(0.16, centre, -0.2), curl);
      // Neither end of the weapon goes into the ground.
      let pitch = v('pitch') - step * 0.07 * stride * relaxed;
      if (f.grounded && !curl) {
        const [front, back] = model.ends;
        hand.y += Math.max(0, 0.03 - (hand.y - Math.sin(pitch) * back));
        if (hand.y + Math.sin(pitch) * front < 0.07 && Math.cos(pitch) > 0.2) pitch = Math.asin(clamp((0.07 - hand.y) / front, -1, 1));
      }
      from.copy(shoulders[0]).applyQuaternion(chestTurn).add(chestAt);
      // The weapon never leaves the hand.
      const most = arms[0].length * 1.16;
      grip.copy(hand).sub(from);
      if (grip.length() > most) hand.copy(from).add(grip.setLength(most));
      weapon.rotation.set(pitch, v('yaw'), v('roll'));
      arms[0].solve(from, hand, chestTurn, elbows, end);
      // The fist sits a little beyond the wrist.
      if (holds) hold(palms[0], end, 1); else grip.subVectors(hand, from).setLength(size * 0.05);
      weapon.position.copy(hand).add(grip);

      if (bands) {
        // At rest the pouch hangs behind the fork. Let go, and it snaps back there.
        const pulling = attacking && f.attackTime < swingOf(f).windup;
        pouchGoal.set(0, model.fork.bow ? model.fork.y : -0.05, model.fork.bow ? 0 : model.fork.z + 0.03).applyEuler(weapon.rotation).add(weapon.position);
        if (pulling) pouchGoal.set(v('lx') + 0.02, v('ly') + drop, v('lz') - 0.05);
        pouch.lerp(pouchGoal, 1 - Math.exp(-(pulling ? 24 : 70) * dt));
        bands.stretch(weapon, pouch, pulling && weapon.position);
      }
      if (model.thrown) weapon.visible = !(attacking && through > 0.35 && through < 4);
      left.set(v('lx') * cos + v('lz') * sin + v('sx') * 0.7, v('ly') + drop * 0.8 - breathe * 0.006, v('lz') * cos - v('lx') * sin + v('sz') * 0.8);
      from.copy(shoulders[1]).applyQuaternion(chestTurn).add(chestAt);
      swingArm(1, left, loosely * (model.map && map.visible ? 0.3 : 1), cycle + 0.5, run, reach, sway);
      if (curl) left.lerp(grip.set(-0.16, centre, -0.2), curl);
      // The second hand slides onto the grip, behind the first.
      if (v('two') > 0.01) left.lerp(grip.set(0, 0, model.second ?? 0.17).applyEuler(weapon.rotation).add(hand), clamp(v('two'), 0, 1));
      from.copy(shoulders[1]).applyQuaternion(chestTurn).add(chestAt);
      arms[1].solve(from, left, chestTurn, elbows, end); if (holds) hold(palms[1], end, clamp(v('two'), 0, 1));
      if (map) {
        map.visible = fight === 0 && f.down === 0 && f.dash === 0;
        map.position.copy(left).add(grip.set(-0.09, -0.03, -0.07));
        map.rotation.set(-0.15, -0.4, 0.2);
      }

      // ---- Feet: planted while standing, lifted and set down while moving
      const small = shuffle > 0.1 ? 0.45 : reach, sole = legSize * 0.3, [sideways, onward] = [Math.sin(heading), Math.cos(heading)];
      legs.forEach((leg, i) => {
        const s = i ? 'f' : 'r', [x, y, z] = ankles[i], k = Math.sign(x);
        legAt(moves, cycle + (i ? 0.5 : 0), run, small, leg.l1 / leg.length);
        from.copy(hipJoints[i]).applyQuaternion(hipsTurn).add(hipsAt);
        // Where the swinging leg puts the foot, close to the middle line, and never into the ground. The heel comes up as it rolls over the toes.
        const long = leg.length * 0.985, rise = y + Math.max(0, Math.sin(-moves.toe)) * sole * 0.8 + Math.max(0, Math.sin(moves.toe)) * sole * 0.25, hang = from.y - moves.down * long, ahead = moves.ahead * long;
        const inAir = Math.max(hang, rise), stepY = mix(inAir, rise, moves.load);
        foot.set(x + v(`${s}x`), y + v(`${s}y`), z + v(`${s}z`));
        foot.lerp(grip.set(x * mix(0.84, 0.7, run) + ahead * sideways * 0.65, stepY, from.z * 0.5 + z * 0.5 - ahead * onward), stride);
        foot.y += tuck + air * (1 - fly) * 0.03; foot.z -= tuck * 0.5;
        foot.x += v('sx') * 0.3 * (1 - stride);
        // Feet follow the hips up when he leaves the ground.
        foot.y += Math.max(0, -v('dip')) * 0.75;
        if (f.riding === true) foot.set(Math.sign(x) * 0.34, 0.13, -0.1); // in the stirrups
        knees.copy(i ? bend.legL : bend.legR).applyQuaternion(hipsTurn);
        legs[i].solve(from, foot, hipsTurn, knees, end);
        // Toes point down while the foot is in the air behind, and up before it lands.
        const toes = stride * moves.toe - Math.min(0.9, (v(`${s}y`) + tuck) * 2.6) - (v(`${s}z`) > 0.1 ? (v(`${s}z`) - 0.1) * 1.8 : 0) - air * 0.35;
        flat.setFromEuler(euler.set(toes, (v('hy') * 0.4 - k * 0.12) * (1 - stride) - k * 0.03 * stride, 0));
        bones[i ? 'footL' : 'footR'].quaternion.copy(end.invert()).multiply(flat);
      });

      loose.forEach((move) => move(motion, Math.min(dt, 0.03), time));

      // ---- Eyes
      blink -= dt;
      if (blink < 0) blink = 1.8 + Math.random() * 3.6;
      wince = Math.max(0, wince - dt);
      lids.visible = blink < BLINK_TIME || wince > 0 || f.down > 0;

      // ---- Gear
      if (wings) {
        // Strong strokes while climbing, slow and shallow ones while gliding.
        beat = fly < 0.05 ? 0 : beat + dt * mix(17, 3.2, level);
        const depth = mix(0.85, 0.16, level);
        const up = Math.cos(beat);
        const falling = Math.sin(beat); // the tips trail behind the stroke
        // A plain jump half opens them, for balance. So does a heavy swing.
        const hop = Math.max(air * (1 - fly), LOUD.has(f.act) || (attacking && f.combo === 2) ? 0.8 : attacking ? 0.3 : 0);
        for (const { arm, tip } of wings) {
          const to = [0.12 * (1 - air), -0.55 + hop * 0.35 + fly * (0.38 - up * depth), -0.92 - breathe * 0.02 + hop * (0.75 + Math.sin(time * 9) * 0.12) + fly * 1.2];
          const k = 1 - Math.exp(-(fly > 0.3 ? 40 : 12) * dt);
          arm.rotation.set(mix(arm.rotation.x, to[0], k), mix(arm.rotation.y, to[1], k), mix(arm.rotation.z, to[2], k));
          tip.rotation.set(0, -fly * falling * depth * 0.75, hop * 0.15 + fly * (0.2 - Math.max(0, -falling) * depth * 0.7));
          arm.scale.setScalar(1 + fly * 0.5 + hop * 0.15);
        }
        middle.position.y += fly * falling * depth * 0.1;
      }
      chain?.update(weapon, frozen ? 0 : Math.min(dt, 0.05), attacking ? clamp(through < 0 ? 0.35 : 1.6 - through * 0.6, 0, 1) : whirling ? 1 : 0);
      ribbon?.update(frozen ? 0 : dt, (through >= 0 && through < 1.05) || dashing || whirling, whirling || (attacking && f.combo === 2));
      if (streak) {
        streak.group.visible = dash > 0.03;
        streak.power.value = dash * 0.9;
        streak.group.scale.set(0.8, 0.8, 0.25 + 0.75 * Math.min(1, 1 - f.dash / DASH.time + 0.1));
      }
      if (dome) {
        const { mesh, uniforms } = dome;
        mesh.visible = guard > 0.02;
        // It hums louder and shakes more, the closer it is to going off.
        const full = charge / NOVA.hold, pulse = 0.5 + 0.5 * Math.sin(time * (6 + full * 26));
        mesh.scale.setScalar((model.domeSize ?? 1) * (0.3 + guard * 0.85) * (1 + full * 0.1 + full * full * pulse * 0.05));
        mesh.position.y = 0.42 * (model.domeSize ?? 1);
        uniforms.uTime.value = time;
        uniforms.uPower.value = guard;
        uniforms.uFlash.value = f.blockedFlash * 4 + full * full * (0.12 + pulse * 0.4);
      }
      if (bolts) {
        // Crackles now and then, and all the time while fighting.
        const tick = Math.floor(time * 16);
        const on = attacking || LOUD.has(f.act) || flip > 0 || tick % 23 < 7;
        bolts.forEach((bolt, i) => { bolt.visible = on && tick % bolts.length === i; });
      }
    },
  };
}
