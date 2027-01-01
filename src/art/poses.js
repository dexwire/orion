// How each hero stands, runs and fights. Numbers only; rig.js does the moving.
// All lengths are for the hero as sculpted, before it is scaled. -z is ahead, +x the hero's right.
//
// x y z: the right hand, which holds the weapon. pitch: 0 points ahead, 1.57 straight up, yaw: positive to the left, roll: around itself.
// two: 1 when the left hand holds the weapon too. lx ly lz: where the left hand is otherwise.
// dip: how far the hips sink. sx sz: how far they shift. hy hp hr: hips turn left, lean back, tilt left. cy cp cr: the same for the chest.
// ny np: the head. rx ry rz, fx fy fz: right and left foot, away from where they stand.
export const KEYS = ['x', 'y', 'z', 'pitch', 'yaw', 'roll', 'two', 'lx', 'ly', 'lz', 'dip', 'sx', 'sz', 'hy', 'hp', 'hr', 'cy', 'cp', 'cr', 'ny', 'np', 'rx', 'ry', 'rz', 'fx', 'fy', 'fz'];

const SIDE = Math.PI / 2; // turns the edge of a blade sideways

const pose = (base, changes) => ({ ...base, ...changes });
/** A swing: draw back, pass through the middle, end, and settle a little past it. */
const swing = (base, windup, middle, end, extra = {}) => ({ windup: pose(base, windup), middle: pose(base, middle), end: pose(base, end), ...extra });

// ---- Blinx: light on his feet, whole-body cuts with a longsword
const blinx = pose({}, { x: 0.27, y: 0.8, z: -0.16, pitch: 2.35, yaw: 0.35, roll: 0, two: 0, lx: -0.31, ly: 0.63, lz: -0.05, rx: 0.02, rz: 0.03, fx: -0.02, fz: -0.03 });
const blinxReady = pose(blinx, { x: 0.13, y: 0.78, z: -0.3, pitch: 0.85, yaw: 0.3, two: 1, dip: 0.07, hy: -0.35, cy: -0.1, cp: -0.12, ny: 0.35, np: 0.06, rx: 0.06, rz: 0.17, fx: -0.05, fz: -0.16 });
const BLINX = {
  idle: pose(blinx, { x: 0.32, y: 0.7, z: -0.12, pitch: 0.28, yaw: -0.05 }), // beside the leg, pointing ahead and not over the arm
  ready: blinxReady,
  run: pose(blinx, { x: 0.33, y: 0.8, z: -0.14, pitch: 0.55, yaw: -0.15, lx: -0.28, ly: 0.8, lz: -0.2, dip: 0.05, hp: -0.16, cp: -0.14, np: 0.2, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(blinx, { x: 0.36, y: 0.95, z: -0.05, pitch: 1.1, yaw: -0.9, lx: -0.42, ly: 1.05, lz: -0.05, cp: -0.12, ry: 0.16, rz: -0.12, fy: 0.05, fz: 0.16 }),
  dash: pose(blinxReady, { x: 0.05, y: 0.9, z: -0.46, pitch: 0.02, yaw: 0.0, roll: SIDE, dip: 0.16, hp: -0.5, hy: -0.25, cy: 0.1, cp: -0.35, ny: 0.1, np: 0.75, ry: 0.12, rz: 0.36, fy: 0.05, fz: 0.12 }),
  // Low and wide, the blade held out flat while everything turns
  spin: pose(blinxReady, { x: 0.3, y: 0.8, z: -0.36, pitch: 0.04, yaw: -0.75, roll: -SIDE, dip: 0.2, hy: 0.1, hp: -0.1, cy: -0.1, cp: -0.12, ny: 0.3, rx: 0.12, rz: 0.1, ry: 0, fx: -0.12, fz: -0.14 }),
  swings: [
    // Right to left, stepping into it
    swing(blinxReady,
      { x: 0.36, y: 1.05, z: 0.05, pitch: 0.7, yaw: -2.1, roll: -SIDE, dip: 0.1, sz: 0.08, hy: -0.5, cy: -0.75, cp: 0.05, cr: -0.12, ny: 0.9, rz: 0.2, fz: -0.06, fy: 0.05 },
      { x: 0.16, y: 0.92, z: -0.44, pitch: 0.05, yaw: -0.3, roll: -SIDE, dip: 0.13, sz: -0.12, hy: -0.05, cy: -0.05, cp: -0.2, ny: 0.1, rz: 0.24, fz: -0.36 },
      { x: -0.3, y: 0.74, z: -0.24, pitch: -0.2, yaw: 2.0, roll: -SIDE, dip: 0.17, sz: -0.18, hy: 0.5, cy: 0.7, cp: -0.26, cr: 0.16, ny: -0.8, np: 0.15, rz: 0.26, rx: 0.02, fz: -0.36 }),
    // Back up from the left, with the other foot
    swing(blinxReady,
      { x: -0.26, y: 0.72, z: -0.14, pitch: -0.25, yaw: 2.35, roll: SIDE, dip: 0.2, sz: -0.04, hy: 0.55, cy: 0.75, cp: -0.22, cr: 0.14, ny: -0.9, rz: 0.02, ry: 0.05, fz: -0.1 },
      { x: 0.1, y: 0.95, z: -0.46, pitch: 0.12, yaw: 0.3, roll: SIDE, dip: 0.11, sz: -0.16, hy: 0.05, cy: 0.05, cp: -0.15, rz: -0.34, fz: 0.18 },
      { x: 0.38, y: 1.2, z: -0.1, pitch: 0.65, yaw: -1.9, roll: SIDE, dip: 0.03, sz: -0.2, hy: -0.5, cy: -0.65, cp: 0.08, cr: -0.14, ny: 0.8, rz: -0.36, fz: 0.24, fx: 0 }),
    // Coils up, leaps and spins all the way round
    swing(blinxReady,
      { x: 0.36, y: 0.88, z: 0.0, pitch: 0.12, yaw: -1.9, roll: -SIDE, dip: 0.26, hy: -0.6, cy: -0.85, cp: -0.22, ny: 0.9, rz: 0.12, fz: -0.12 },
      { x: 0.22, y: 0.98, z: -0.42, pitch: 0.0, yaw: -0.5, roll: -SIDE, dip: -0.34, hy: 0.1, cy: 0.2, cp: -0.05, ry: 0.36, rz: 0.12, fy: 0.42, fz: -0.06 },
      { x: -0.26, y: 0.66, z: -0.34, pitch: -0.12, yaw: 1.7, roll: -SIDE, dip: 0.27, sz: -0.12, hy: 0.4, cy: 0.6, cp: -0.35, ny: -0.7, np: 0.25, rx: 0.1, rz: 0.24, fx: -0.06, fz: -0.36 }, { spin: true }),
  ],
};

// ---- Sledge: slow to start, impossible to stop
const sledge = pose({}, { x: 0.27, y: 0.95, z: -0.2, pitch: 2.35, yaw: 0.45, roll: 0, two: 0, lx: -0.42, ly: 0.74, lz: -0.04, rx: 0.02, rz: 0.03, fx: -0.02, fz: -0.03 });
const sledgeReady = pose(sledge, { x: 0.2, y: 0.88, z: -0.32, pitch: 0.95, yaw: 0.45, two: 1, dip: 0.07, hy: -0.3, cy: -0.12, cp: -0.12, ny: 0.35, np: 0.05, rx: 0.08, rz: 0.17, fx: -0.08, fz: -0.16 });
const SLEDGE = {
  idle: sledge,
  ready: sledgeReady,
  run: pose(sledge, { x: 0.24, y: 0.86, z: -0.26, pitch: 0.85, yaw: 0.75, two: 1, dip: 0.05, hp: -0.12, cp: -0.12, np: 0.2, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(sledge, { x: 0.36, y: 1.1, z: -0.2, pitch: 1.6, yaw: -0.5, lx: -0.5, ly: 1.15, lz: -0.1, ry: 0.14, rz: -0.08, fy: 0.05, fz: 0.14 }),
  fly: pose(sledge, { x: 0.12, y: 0.86, z: -0.34, pitch: -1.1, yaw: 0.05, two: 1, np: 0.5, ry: -0.05, rz: 0.2, fy: -0.05, fz: 0.22 }),
  // Lifts the hammer to the clouds, then brings the lightning down
  call: pose(sledgeReady, { x: 0.2, y: 1.72, z: -0.08, pitch: 1.62, yaw: 0, two: 0, lx: -0.58, ly: 1.2, lz: -0.12, dip: -0.05, hy: 0, cy: 0, cp: 0.24, ny: 0, np: 0.3, rz: 0.14, fz: -0.14 }),
  storm: pose(sledgeReady, { x: 0.05, y: 0.8, z: -0.48, pitch: -0.3, yaw: 0, two: 1, dip: 0.28, sz: -0.1, hy: 0, hp: -0.2, cy: 0, cp: -0.42, ny: 0, np: 0.5, rx: 0.12, rz: 0.26, fx: -0.12, fz: -0.28 }),
  swings: [
    swing(sledgeReady,
      { x: 0.4, y: 1.12, z: 0.12, pitch: 0.35, yaw: -2.3, roll: SIDE, dip: 0.13, sz: 0.1, sx: 0.04, hy: -0.6, cy: -0.8, cp: 0.08, cr: -0.14, ny: 1, rz: 0.22, fz: -0.04, fy: 0.07 },
      { x: 0.2, y: 0.95, z: -0.46, pitch: 0.0, yaw: -0.25, roll: SIDE, dip: 0.17, sz: -0.1, hy: 0.05, cy: 0.0, cp: -0.22, rz: 0.26, fz: -0.38 },
      { x: -0.34, y: 0.95, z: -0.24, pitch: 0.15, yaw: 2.3, roll: SIDE, dip: 0.17, sz: -0.2, sx: -0.05, hy: 0.6, cy: 0.8, cp: -0.2, cr: 0.2, ny: -1, rz: 0.26, fz: -0.38 }),
    swing(sledgeReady,
      { x: -0.32, y: 1.02, z: -0.1, pitch: 0.3, yaw: 2.6, roll: -SIDE, dip: 0.16, sz: -0.02, hy: 0.6, cy: 0.85, cp: -0.05, cr: 0.16, ny: -1, rz: 0.0, ry: 0.07, fz: -0.12 },
      { x: 0.1, y: 0.88, z: -0.48, pitch: -0.08, yaw: 0.3, roll: -SIDE, dip: 0.17, sz: -0.16, cp: -0.25, rz: -0.36, fz: 0.2 },
      { x: 0.42, y: 1.12, z: -0.12, pitch: 0.4, yaw: -2.0, roll: -SIDE, dip: 0.1, sz: -0.22, hy: -0.55, cy: -0.75, cp: 0.0, cr: -0.2, ny: 0.95, rz: -0.36, fz: 0.24, fx: -0.02 }),
    // Rises with the hammer behind his head, then brings it down with all his weight
    swing(sledgeReady,
      { x: 0.08, y: 1.68, z: 0.06, pitch: 2.75, yaw: 0, dip: -0.3, sz: 0.06, hy: 0, hp: 0.16, cy: 0, cp: 0.38, ny: 0, np: -0.25, ry: 0.3, rz: 0.12, fy: 0.36, fz: -0.06 },
      { x: 0.06, y: 1.4, z: -0.42, pitch: 1.1, yaw: 0, dip: -0.16, sz: -0.08, hy: 0, cy: 0, cp: 0.0, ny: 0, ry: 0.18, rz: 0.2, fy: 0.12, fz: -0.3 },
      { x: 0.04, y: 0.66, z: -0.46, pitch: -0.52, yaw: 0, dip: 0.33, sz: -0.14, hy: 0, hp: -0.3, cy: 0, cp: -0.55, ny: 0, np: 0.6, rx: 0.1, rz: 0.32, fx: -0.08, fz: -0.36 }, { heavy: true }),
  ],
};

// ---- Gimpers: small, springy, never quite still
const gimpers = pose({}, { x: 0.31, y: 0.5, z: -0.12, pitch: 0.75, yaw: -0.1, roll: 0, two: 0, lx: -0.31, ly: 0.5, lz: -0.04, rx: 0.02, rz: 0.02, fx: -0.02, fz: -0.02 });
const gimpersReady = pose(gimpers, { x: 0.17, y: 0.7, z: -0.27, pitch: 1.35, yaw: 0.1, lx: -0.14, ly: 0.68, lz: -0.2, dip: 0.07, hy: 0.3, cy: 0.15, cp: -0.12, ny: -0.35, np: 0.1, rz: -0.12, rx: 0.03, fz: 0.13, fx: -0.05 });
const draw = { x: 0.1, y: 0.86, z: -0.37, pitch: 1.5, yaw: 0, lx: -0.13, ly: 0.93, lz: 0.02, dip: 0.09, sz: 0.04, hy: 0.45, cy: 0.5, cp: 0.05, cr: 0.05, ny: -0.8, np: 0.02, rz: -0.16, fz: 0.17 };
const loose = { x: 0.13, y: 0.94, z: -0.33, pitch: 1.05, yaw: -0.15, lx: -0.33, ly: 1.0, lz: 0.16, dip: 0.02, sz: 0.09, hy: 0.55, cy: 0.75, cp: 0.16, cr: 0.1, ny: -1, rz: -0.12, fz: 0.18 };
const GIMPERS = {
  idle: gimpers,
  ready: gimpersReady,
  run: pose(gimpers, { x: 0.3, y: 0.58, z: -0.14, pitch: 0.6, yaw: -0.5, lx: -0.3, ly: 0.58, lz: -0.14, dip: 0.05, hp: -0.18, cp: -0.16, np: 0.26, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(gimpers, { x: 0.36, y: 0.9, z: -0.05, lx: -0.36, ly: 0.9, lz: -0.05, ry: 0.12, rz: -0.08, fy: 0.05, fz: 0.12 }),
  swings: [
    swing(gimpersReady, draw, loose, { ...loose, dip: 0.05 }),
    swing(gimpersReady, { ...draw, dip: 0.13, y: 0.82, ly: 0.88 }, loose, { ...loose, cy: 0.6 }),
    // Kneels, pulls as far as he can, and the shot throws him back
    swing(gimpersReady, { ...draw, dip: 0.2, sz: -0.02, y: 0.78, ly: 0.86, lz: 0.1, lx: -0.17, cy: 0.7, cp: 0.12, ny: -1.05, rz: -0.24, fz: 0.22, fx: -0.05 },
      { ...loose, dip: -0.08, sz: 0.16, ry: 0.1, fy: 0.12, cp: 0.3 }, { ...loose, dip: 0.12, sz: 0.2, cp: 0.12, rz: -0.02, fz: 0.32 }),
  ],
  windThrow: pose(gimpersReady, { x: 0.24, y: 0.74, z: -0.3, lx: -0.24, ly: 1.12, lz: 0.2, dip: 0.12, sz: 0.08, hy: 0.4, cy: 0.7, cp: 0.25, ny: -0.9, rz: -0.2, ry: 0.08, fz: 0.2 }),
  throw: pose(gimpersReady, { x: 0.3, y: 0.62, z: 0.02, lx: -0.02, ly: 0.9, lz: -0.4, dip: 0.1, sz: -0.14, hy: -0.4, cy: -0.65, cp: -0.35, ny: 0.8, np: 0.2, rz: -0.28, fz: 0.26, fy: 0.03 }),
};

// ---- Muddletop: big gestures from a small wizard
const mud = pose({}, { x: 0.33, y: 0.5, z: -0.16, pitch: 1.52, yaw: 0, roll: 0, two: 0, lx: -0.31, ly: 0.47, lz: -0.17, rx: 0.02, rz: 0.02, fx: -0.02, fz: -0.02 });
const mudReady = pose(mud, { x: 0.25, y: 0.58, z: -0.22, pitch: 1.2, yaw: 0.15, lx: -0.24, ly: 0.62, lz: -0.22, dip: 0.05, hy: -0.3, cy: -0.15, cp: -0.06, ny: 0.35, rz: 0.12, rx: 0.03, fz: -0.12, fx: -0.03 });
const MUDDLETOP = {
  idle: mud,
  ready: mudReady,
  run: pose(mud, { x: 0.3, y: 0.52, z: -0.13, pitch: 1.0, yaw: -0.25, lx: -0.29, ly: 0.52, lz: -0.12, dip: 0.04, hp: -0.12, cp: -0.12, np: 0.2, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(mud, { x: 0.34, y: 0.78, z: -0.1, lx: -0.34, ly: 0.8, lz: -0.05, ry: 0.08, rz: -0.06, fy: 0.04, fz: 0.1 }),
  block: pose(mudReady, { x: 0.2, y: 0.88, z: -0.18, pitch: 1.57, yaw: 0, lx: -0.23, ly: 0.93, lz: -0.17, dip: 0.08, hy: 0, cy: 0, cp: 0.12, ny: 0, np: -0.05, rz: 0.12, fz: -0.12 }),
  swings: [
    swing(mudReady,
      { x: 0.36, y: 0.78, z: 0.08, pitch: 1.9, yaw: -0.6, lx: -0.14, ly: 0.72, lz: -0.32, dip: 0.09, sz: 0.06, hy: -0.4, cy: -0.6, cp: 0.12, ny: 0.8, rz: 0.16, fz: -0.08, fy: 0.04 },
      { x: 0.26, y: 0.84, z: -0.24, pitch: 1.0, yaw: -0.2, lx: -0.28, ly: 0.62, lz: -0.16, dip: 0.07, sz: -0.05, hy: 0, cy: 0, cp: -0.08, rz: 0.2, fz: -0.26 },
      { x: 0.08, y: 0.72, z: -0.34, pitch: 0.28, yaw: 0.2, lx: -0.32, ly: 0.6, lz: 0.12, dip: 0.12, sz: -0.12, hy: 0.35, cy: 0.5, cp: -0.22, ny: -0.6, np: 0.1, rz: 0.24, fz: -0.26 }),
    swing(mudReady,
      { x: -0.02, y: 0.84, z: -0.26, pitch: 1.9, yaw: 1.0, lx: -0.32, ly: 0.62, lz: 0.05, dip: 0.09, sz: 0.04, hy: 0.4, cy: 0.6, cp: 0.08, ny: -0.8, rz: 0.04, ry: 0.04, fz: -0.06 },
      { x: 0.12, y: 0.86, z: -0.32, pitch: 1.0, yaw: 0.4, lx: -0.26, ly: 0.7, lz: -0.2, dip: 0.06, sz: -0.06, cp: -0.06, rz: -0.24, fz: 0.14 },
      { x: 0.32, y: 0.74, z: -0.24, pitch: 0.3, yaw: -0.25, lx: -0.1, ly: 0.74, lz: -0.32, dip: 0.11, sz: -0.12, hy: -0.4, cy: -0.5, cp: -0.2, ny: 0.7, rz: -0.26, fz: 0.18 }),
    // Lifts everything up, then stamps the staff down
    swing(mudReady,
      { x: 0.16, y: 1.08, z: -0.06, pitch: 1.62, yaw: 0, lx: -0.2, ly: 1.08, lz: -0.04, dip: -0.08, hy: 0, cy: 0, cp: 0.25, ny: 0, np: -0.15, ry: 0.1, fy: 0.12, rz: 0.02, fz: -0.02 },
      { x: 0.18, y: 0.86, z: -0.22, pitch: 1.5, yaw: 0, lx: -0.3, ly: 0.95, lz: -0.18, dip: 0.0, hy: 0, cy: 0, cp: 0.0, ny: 0, ry: 0.03, fy: 0.03 },
      { x: 0.18, y: 0.52, z: -0.27, pitch: 1.5, yaw: 0, lx: -0.34, ly: 0.78, lz: -0.2, dip: 0.17, hy: 0, cy: 0, cp: -0.28, ny: 0, np: 0.3, rx: 0.08, fx: -0.08, rz: 0.04, fz: -0.06 }, { heavy: true }),
  ],
};

export const POSES = [BLINX, SLEDGE, GIMPERS, MUDDLETOP];

// ---- Their relatives: empty hands, or a stick to lean on. They never fight. talk waves the free hand.
/** hips, shoulder: heights. out: how far the hands hang from the middle. */
function folk(hips, shoulder, out) {
  const idle = pose({}, { x: out, y: hips + 0.05, z: -0.09, pitch: -0.15, yaw: -0.3, roll: 0, two: 0, lx: -out, ly: hips + 0.04, lz: -0.07, rx: 0.02, rz: 0.02, fx: -0.02, fz: -0.02 });
  const run = pose(idle, { ly: hips + 0.08, y: hips + 0.09, dip: 0.02, hp: -0.06, cp: -0.06, np: 0.1, rx: 0, rz: 0, fx: 0, fz: 0 });
  const lean = { x: out + 0.05, y: hips + 0.13, z: -0.2, pitch: 1.5, yaw: 0 };
  const carry = { y: hips + 0.17, z: -0.2, pitch: 1.05, yaw: -0.2 };
  return { idle, ready: idle, run, air: idle, swings: [],
    talk: pose(idle, { lx: -out - 0.08, ly: shoulder + 0.2, lz: -0.14, cr: 0.05, np: -0.12 }),
    carrying: { idle: pose(idle, carry), ready: pose(idle, carry), run: pose(run, carry), air: pose(idle, carry), talk: pose(idle, { ...carry, lx: -out - 0.08, ly: shoulder + 0.2, lz: -0.14, cr: 0.05, np: -0.12 }) },
    leaning: { idle: pose(idle, lean), ready: pose(idle, lean), run: pose(run, { ...lean, pitch: 1.2 }), air: pose(idle, lean), talk: pose(idle, { ...lean, lx: -out - 0.08, ly: shoulder + 0.2, lz: -0.14, cr: 0.05, np: -0.12 }) } };
}
export const FOLK_POSES = { 0: folk(0.62, 1.05, 0.3), 1: folk(0.7, 1.2, 0.42), 2: folk(0.48, 0.86, 0.3), 3: folk(0.4, 0.72, 0.29) };

// ---- Abilities, see ACTS in manner.js. Of each, how it is wound up (0) and how it goes off (1).
const open = pose(blinxReady, { two: 0, roll: 0, yaw: -0.4, hy: 0, cy: 0, ny: 0 });
const two = (name, before, after) => ({ [`${name}0`]: pose(open, before), [`${name}1`]: pose(open, after) });
/** Both hands alike, x metres from the middle. */
const both = (x, y, z, rest = {}) => ({ x, y, z, lx: -x, ly: y, lz: z, ...rest });
export const ACT_POSES = {
  ...two('cast', { x: 0.34, y: 0.8, z: 0.02, pitch: 0.6, lx: -0.24, ly: 0.98, lz: 0.02, dip: 0.1, sz: 0.06, hy: 0.25, cy: 0.5, cp: 0.05, ny: -0.5, rz: 0.14, fz: -0.1 }, { x: 0.38, y: 0.82, z: 0.14, pitch: 0.5, lx: -0.03, ly: 1.12, lz: -0.68, dip: 0.12, sz: -0.12, hy: -0.3, cy: -0.55, cp: -0.14, ny: 0.55, rz: 0.24, fz: -0.3 }),
  ...two('aim', { x: 0.1, y: 1.12, z: -0.5, pitch: 0.06, yaw: 0, lx: -0.08, ly: 1.12, lz: -0.14, hy: 0.35, cy: 0.5, ny: -0.75, dip: 0.08, rz: -0.18, fz: 0.18 }, { x: 0.1, y: 1.2, z: -0.4, pitch: 0.42, yaw: 0, lx: -0.36, ly: 1.1, lz: 0.16, hy: 0.35, cy: 0.62, ny: -0.8, cp: 0.1, sz: 0.08, dip: 0.06, rz: -0.16, fz: 0.22 }),
  ...two('sweep', { x: 0.36, y: 0.8, z: 0.04, lx: 0.16, ly: 1.02, lz: -0.3, dip: 0.14, hy: -0.35, cy: -0.65, cp: -0.08, ny: 0.6, rz: 0.14, fz: -0.16 }, { x: 0.4, y: 0.84, z: 0.1, lx: -0.62, ly: 1.1, lz: -0.28, dip: 0.1, sz: -0.1, hy: 0.35, cy: 0.5, cp: -0.06, ny: -0.35, rz: 0.2, fz: -0.28 }),
  ...two('breathe', both(0.42, 0.92, 0.12, { pitch: 0.2, dip: 0.02, sz: 0.1, cp: 0.34, np: 0.25, rz: 0.1, fz: -0.16 }), both(0.46, 0.74, 0.24, { pitch: -0.2, dip: 0.16, sz: -0.16, cp: -0.44, np: 0.5, rz: 0.22, fz: -0.34 })),
  ...two('burst', { x: 0.02, y: 1.0, z: -0.34, pitch: 1.3, yaw: 0.9, lx: -0.04, ly: 1.06, lz: -0.38, dip: 0.24, cp: -0.34, np: -0.1, rx: 0.06, fx: -0.06 }, both(0.64, 1.28, -0.06, { pitch: 1.0, yaw: -0.9, dip: -0.02, cp: 0.24, np: 0.22, rx: 0.12, fx: -0.12, rz: 0.04, fz: -0.04 })),
  ...two('roar', both(0.2, 0.86, -0.26, { pitch: 0.9, dip: 0.24, cp: -0.42, np: -0.15, rx: 0.08, fx: -0.08 }), both(0.56, 0.82, 0.16, { pitch: 0.1, yaw: -0.8, dip: 0.14, sz: -0.08, cp: 0.16, np: 0.42, rx: 0.14, fx: -0.14, rz: 0.1, fz: -0.16 })),
  ...two('raise', both(0.26, 0.56, -0.34, { pitch: 0.3, dip: 0.22, cp: -0.34, np: 0.1, rx: 0.06, fx: -0.06 }), both(0.36, 1.62, -0.2, { pitch: 1.5, yaw: 0, dip: -0.06, cp: 0.2, np: 0.32, rx: 0.06, fx: -0.06, fz: -0.08 })),
  ...two('plant', { x: 0.36, y: 0.82, z: 0.02, lx: -0.28, ly: 1.24, lz: -0.2, dip: 0.14, cp: 0.05, rz: 0.1, fz: -0.16 }, { x: 0.42, y: 0.66, z: 0.06, pitch: 0.5, lx: -0.1, ly: 0.2, lz: -0.46, dip: 0.34, sz: -0.06, cp: -0.62, np: 0.45, cy: -0.25, rz: 0.3, fz: -0.26 }),
  ...two('bless', { x: 0.1, y: 1.0, z: -0.26, pitch: 1.5, yaw: 0.2, lx: -0.06, ly: 1.02, lz: -0.28, dip: 0.08, cp: -0.14, np: -0.18 }, both(0.44, 1.14, -0.42, { pitch: 1.35, yaw: -0.4, dip: 0, cp: 0.1, np: 0.14, fz: -0.12 })),
  ...two('mend', { x: 0.34, y: 0.72, z: -0.04, lx: -0.34, ly: 0.84, lz: -0.28, dip: 0.04 }, { x: 0.36, y: 0.7, z: 0.0, lx: 0.02, ly: 1.04, lz: -0.25, dip: 0.08, cp: -0.1, np: -0.2, cy: -0.12 }),
  ...two('flex', both(0.24, 0.66, -0.26, { pitch: 0.4, dip: 0.2, cp: -0.3, np: -0.1, rx: 0.08, fx: -0.08 }), both(0.5, 1.3, -0.1, { pitch: 1.5, yaw: 0.3, dip: 0.08, cp: 0.18, np: 0.16, rx: 0.12, fx: -0.12 })),
  ...two('ward', both(0.34, 0.86, -0.1, { pitch: 0.8, dip: 0.08 }), { x: 0.14, y: 1.12, z: -0.38, pitch: 1.5, yaw: 0.6, lx: -0.14, ly: 1.18, lz: -0.4, dip: 0.2, sz: 0.04, cp: -0.16, np: -0.05, rx: 0.1, fx: -0.1, rz: 0.12, fz: -0.16 }),
  ...two('rally', { x: 0.34, y: 0.78, z: -0.02, pitch: 0.6, lx: -0.3, ly: 0.8, lz: -0.2, dip: 0.14, cy: -0.3, cp: -0.1 }, { x: 0.2, y: 1.72, z: -0.14, pitch: 1.55, yaw: 0, lx: -0.5, ly: 1.0, lz: -0.2, dip: -0.05, cy: 0.15, cp: 0.16, np: 0.25, rz: 0.1, fz: -0.16 }),
  ...two('point', { x: 0.34, y: 0.74, z: -0.02, lx: -0.28, ly: 1.16, lz: -0.14, cy: 0.25, ny: -0.25, dip: 0.04 }, { x: 0.35, y: 0.74, z: 0.02, lx: -0.1, ly: 1.24, lz: -0.66, cy: -0.3, hy: -0.15, ny: 0.3, cp: -0.06, np: 0.05, dip: 0.05, sz: -0.06, fz: -0.16, rz: 0.1 }),
  ...two('pull', { x: 0.34, y: 0.82, z: 0.04, lx: -0.06, ly: 1.1, lz: -0.68, dip: 0.1, sz: -0.12, hy: -0.25, cy: -0.5, cp: -0.14, ny: 0.5, rz: 0.2, fz: -0.28 }, { x: 0.3, y: 0.86, z: -0.12, lx: -0.34, ly: 0.9, lz: 0.16, dip: 0.22, sz: 0.14, hy: 0.3, cy: 0.6, cp: 0.16, ny: -0.55, rz: 0.16, fz: -0.3 }),
  ...two('hide', { x: 0.3, y: 0.8, z: -0.06, lx: -0.44, ly: 1.1, lz: -0.1, dip: 0.08, cp: 0.04 }, { x: 0.28, y: 0.62, z: -0.02, pitch: -0.3, lx: 0.08, ly: 1.16, lz: -0.34, dip: 0.3, cy: -0.4, cp: -0.42, np: 0.25, ny: 0.3, rz: 0.16, fz: -0.16 }),
  ...two('spring', both(0.36, 0.72, 0.26, { pitch: -0.2, dip: 0.3, sz: -0.04, cp: -0.48, np: 0.5, rz: 0.14, fz: -0.14 }), {}),
  toss0: GIMPERS.windThrow, toss1: GIMPERS.throw, slam0: SLEDGE.call, slam1: SLEDGE.storm,
};

// ---- Weapons that none of the four carry. All on the body of Blinx.
const bare = { two: 0, roll: 0 }, easy = pose(blinx, { ...bare, x: 0.31, y: 0.66, z: -0.05, pitch: 0, yaw: 0.2, lx: -0.31, ly: 0.66, lz: -0.05 });
const guard = pose(blinxReady, { ...bare, x: 0.17, y: 0.98, z: -0.34, pitch: 0.3, yaw: 0.3, lx: -0.13, ly: 1.04, lz: -0.42 });
const FISTS = {
  idle: easy, ready: guard,
  run: pose(easy, { x: 0.29, y: 0.8, z: -0.14, lx: -0.29, ly: 0.8, lz: -0.14, dip: 0.05, hp: -0.16, cp: -0.14, np: 0.2, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(blinx, { ...bare, x: 0.42, y: 1.05, z: -0.1, pitch: 0.2, yaw: -0.3, lx: -0.42, ly: 1.05, lz: -0.05, cp: -0.12, ry: 0.16, rz: -0.12, fy: 0.05, fz: 0.16 }),
  swings: [
    swing(guard, { x: 0.34, y: 0.95, z: 0.02, hy: -0.4, cy: -0.55, dip: 0.1, ny: 0.7 }, { x: 0.14, y: 1.04, z: -0.44, cy: 0.1, sz: -0.1, fz: -0.26 }, { x: 0.02, y: 1.07, z: -0.64, pitch: 0, hy: 0.35, cy: 0.6, sz: -0.16, ny: -0.6, fz: -0.34 }),
    swing(guard, { lx: -0.34, ly: 0.95, lz: 0.02, hy: 0.35, cy: 0.5, dip: 0.1, ny: -0.5 }, { lx: -0.14, ly: 1.04, lz: -0.44, cy: -0.1, sz: -0.1, rz: -0.1 }, { lx: -0.02, ly: 1.07, lz: -0.64, hy: -0.35, cy: -0.6, sz: -0.16, ny: 0.6, rz: -0.2 }),
    swing(guard, { x: 0.3, y: 0.56, z: 0.0, dip: 0.24, hy: -0.4, cy: -0.55, cp: -0.3, ny: 0.7 }, { x: 0.16, y: 0.9, z: -0.44, dip: 0.04, cy: 0, sz: -0.12 }, { x: 0.06, y: 1.44, z: -0.4, pitch: 1.2, dip: -0.16, hy: 0.35, cy: 0.5, cp: 0.16, ny: -0.4, ry: 0.1, fy: 0.05, fz: -0.2 }),
  ],
};
const cover = pose(blinxReady, { ...bare, x: 0.1, y: 0.95, z: -0.38, pitch: 0.08, yaw: 0.1, lx: -0.3, ly: 0.8, lz: -0.16 });
const SHIELD = {
  idle: pose(easy, { x: 0.27, y: 0.8, z: -0.22, pitch: 0.1, yaw: -0.25 }), ready: cover,
  run: pose(FISTS.run, { x: 0.2, y: 0.88, z: -0.3, pitch: 0.15, yaw: 0 }), air: pose(FISTS.air, { x: 0.2, y: 1, z: -0.34, pitch: -0.2 }),
  swings: [
    swing(cover, { x: 0.24, y: 0.95, z: -0.06, cy: -0.5, hy: -0.35, dip: 0.12, ny: 0.6 }, { x: 0.12, y: 0.98, z: -0.42, cy: 0, sz: -0.14, fz: -0.3 }, { x: 0.04, y: 1.0, z: -0.64, pitch: 0.2, cy: 0.45, hy: 0.3, sz: -0.22, ny: -0.45, fz: -0.38 }),
    swing(cover, { x: -0.16, y: 0.92, z: -0.22, yaw: 1.1, cy: 0.6, hy: 0.4, dip: 0.14, ny: -0.6 }, { x: 0.14, y: 0.98, z: -0.52, yaw: 0.1, cy: 0, sz: -0.12 }, { x: 0.44, y: 1.02, z: -0.24, yaw: -1.1, cy: -0.55, hy: -0.35, sz: -0.14, ny: 0.5, rz: -0.2 }),
    swing(cover, { x: 0.2, y: 1.5, z: -0.02, pitch: 1.3, dip: -0.06, cp: 0.2, np: 0.1 }, { x: 0.12, y: 1.25, z: -0.5, pitch: 0.4, cp: -0.1, sz: -0.12 }, { x: 0.06, y: 0.66, z: -0.56, pitch: -0.9, dip: 0.24, cp: -0.42, np: 0.35, sz: -0.16, fz: -0.34, rz: 0.24 }, { heavy: true }),
  ],
};
const poised = pose(blinxReady, { ...bare, x: 0.24, y: 1.08, z: -0.2, pitch: 1.3, yaw: 0.2, lx: -0.16, ly: 0.96, lz: -0.4 });
const toss = (aside, extra) => swing(poised, { x: 0.3, y: 1.32, z: 0.14, pitch: 2.2, cy: -0.55, hy: -0.35, cp: 0.1, ny: 0.7, ...extra }, { x: 0.22, y: 1.36, z: -0.36, pitch: 1, cy: 0, sz: -0.08 }, { x: aside, y: 0.94, z: -0.56, pitch: -0.3, cy: 0.55, hy: 0.3, cp: -0.2, ny: -0.5, sz: -0.14, fz: -0.28 });
const KNIVES = { idle: pose(easy, { pitch: -0.5 }), ready: poised, run: pose(FISTS.run, { pitch: 0.3 }), air: pose(FISTS.air, { pitch: 0.8 }), swings: [toss(0.02), toss(-0.14, { x: 0.36, y: 1.1 }), toss(-0.06, { dip: 0.14 })] };
const level = pose(blinxReady, { x: 0.17, y: 0.9, z: -0.16, pitch: 0.06, yaw: 0.12, roll: 0, two: 1 });
const jabs = (y, tip) => swing(level, { x: 0.24, y, z: 0.12, pitch: tip, yaw: 0.05, hy: -0.45, cy: -0.5, dip: 0.12, ny: 0.8 }, { x: 0.14, y: y + 0.03, z: -0.26, pitch: tip * 0.6, yaw: 0.03, cy: -0.1, sz: -0.16, fz: -0.3 }, { x: 0.06, y: y + 0.05, z: -0.58, pitch: tip * 0.3, yaw: 0, cy: 0.35, hy: 0.2, sz: -0.26, cp: -0.18, ny: -0.35, fz: -0.44, rz: 0.24 });
const SPEAR = {
  idle: pose(blinx, { x: 0.32, y: 0.86, z: -0.16, pitch: 1.5, yaw: 0 }), ready: level,
  run: pose(blinx, { x: 0.34, y: 0.76, z: 0, pitch: 0.25, yaw: 0.05, lx: -0.28, ly: 0.8, lz: -0.2, dip: 0.05, hp: -0.16, cp: -0.14, np: 0.2, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(blinx, { x: 0.36, y: 1.05, z: -0.1, pitch: 0.5, yaw: 0.1, lx: -0.42, ly: 1.05, lz: -0.05, cp: -0.12, ry: 0.16, rz: -0.12, fy: 0.05, fz: 0.16 }),
  swings: [jabs(0.92, 0.05), jabs(0.8, 0.28), BLINX.swings[2]],
};
const aim = { x: 0.07, y: 1.12, z: -0.56, pitch: 1.55, yaw: 0, hy: 0.45, cy: 0.5, ny: -0.85 };
const nocked = pose(blinxReady, { ...bare, x: 0.17, y: 0.92, z: -0.38, pitch: 1.25, yaw: 0.25, lx: -0.06, ly: 0.9, lz: -0.28, hy: 0.35, cy: 0.2, ny: -0.5, rz: -0.14, rx: 0.03, fz: 0.15, fx: -0.05 });
const pulled = { ...aim, lx: -0.1, ly: 1.16, lz: 0.02, dip: 0.08, sz: 0.04, rz: -0.18, fz: 0.18 }, flown = { ...aim, pitch: 1.45, lx: -0.34, ly: 1.16, lz: 0.16, dip: 0.04, sz: 0.06, cy: 0.66, rz: -0.16, fz: 0.18 };
const BOW = {
  idle: pose(blinx, { ...bare, x: 0.31, y: 0.72, z: -0.1, pitch: 0.85, yaw: 0.15 }), ready: nocked,
  run: pose(FISTS.run, { x: 0.31, y: 0.78, z: -0.12, pitch: 0.55, yaw: -0.3 }), air: pose(FISTS.air, { pitch: 1.1, yaw: -0.2 }),
  swings: [swing(nocked, pulled, flown, { ...flown, dip: 0.07 }), swing(nocked, { ...pulled, dip: 0.14, y: 1.07, ly: 1.11 }, flown, { ...flown, cy: 0.58 }), swing(nocked, { ...pulled, dip: 0.2, y: 1.06, ly: 1.12, lz: 0.1, cy: 0.66, cp: 0.08, ny: -1, rz: -0.26, fz: 0.24 }, { ...flown, sz: 0.1, cp: 0.12 }, { ...flown, sz: 0.14, rz: -0.06, fz: 0.3 })],
};
const shoulder = pose(blinxReady, { x: 0.15, y: 0.96, z: -0.22, pitch: -0.12, yaw: 0.2, roll: 0, two: 1, hy: -0.3, cy: -0.2, ny: 0.4 });
const fired = (dip) => swing(shoulder, { x: 0.13, y: 1.12, z: -0.3, pitch: 0.02, yaw: 0, dip, np: 0.05 }, { x: 0.13, y: 1.16, z: -0.2, pitch: 0.24, yaw: 0, dip, sz: 0.06, cp: 0.08 }, { x: 0.12, y: 0.82, z: -0.3, pitch: -0.55, yaw: 0.15, dip: dip + 0.06, two: 0, lx: 0.02, ly: 0.9, lz: -0.3, cp: -0.24, np: 0.3, sz: 0 }); // it kicks, and sinks to be loaded
const CROSS = {
  idle: pose(blinx, { x: 0.22, y: 0.82, z: -0.14, pitch: -0.5, yaw: 0.5, roll: 0, two: 1 }), ready: shoulder,
  run: pose(blinx, { x: 0.2, y: 0.86, z: -0.16, pitch: 0.25, yaw: 0.75, roll: 0, two: 1, dip: 0.05, hp: -0.16, cp: -0.14, np: 0.2, rx: 0, rz: 0, fx: 0, fz: 0 }),
  air: pose(blinx, { x: 0.24, y: 1, z: -0.2, pitch: 0.2, yaw: 0.3, two: 1, cp: -0.12, ry: 0.16, rz: -0.12, fy: 0.05, fz: 0.16 }),
  swings: [fired(0.07), fired(0.1), fired(0.16)],
};
const CHAIN = {
  idle: pose(blinx, { ...bare, x: 0.33, y: 0.86, z: -0.2, pitch: 0.7, yaw: -0.1 }), ready: pose(blinxReady, { ...bare, x: 0.28, y: 1.06, z: -0.2, pitch: 1.0, yaw: 0.1, lx: -0.28, ly: 0.9, lz: -0.24 }),
  run: pose(FISTS.run, { x: 0.33, y: 0.98, z: -0.16, pitch: 1.0, yaw: -0.2 }), air: pose(FISTS.air, { y: 1.15, pitch: 1.1 }),
  swings: BLINX.swings.map((s) => ({ ...s, windup: { ...s.windup, two: 0, lx: -0.34, ly: 0.95, lz: -0.2 }, middle: { ...s.middle, two: 0, lx: -0.38, ly: 0.9, lz: 0 }, end: { ...s.end, two: 0, lx: -0.36, ly: 0.9, lz: 0.1 } })),
};
const RANG = { idle: pose(easy, { pitch: -0.3 }), ready: poised, run: pose(FISTS.run, { pitch: 0.5 }), air: pose(FISTS.air, { pitch: 0.9 }), swings: [toss(0.02, { x: 0.4, y: 1.16, roll: -SIDE }), toss(-0.14, { x: 0.42, y: 1.04, roll: -SIDE }), toss(-0.1, { x: 0.38, y: 1.24, z: 0.2, dip: 0.16, roll: -SIDE })] };
/** Whatever was at hand, in one hand: beside the leg, and up in front of the shoulder on the run. */
const HANDY = { ...SLEDGE,
  idle: pose(sledge, { x: 0.35, y: 0.74, z: -0.16, pitch: 0.3, yaw: -0.1, lx: -0.34, ly: 0.72 }),
  run: pose(SLEDGE.run, { x: 0.36, y: 0.86, z: -0.2, pitch: 0.75, yaw: -0.2, two: 0, lx: -0.34, ly: 0.86, lz: -0.16 }),
  air: pose(SLEDGE.air, { pitch: 1.1, yaw: -0.3 }),
};
/** By the number of the weapon in rules/arms.js: whose body the pose was made for, and the pose. */
export const ARM_POSES = [[0, BLINX], [1, SLEDGE], [2, GIMPERS], [3, MUDDLETOP], [0, FISTS], [0, SHIELD], [0, KNIVES], [0, SPEAR], [1, HANDY], [0, BOW], [0, CROSS], [0, CHAIN], [0, RANG], [1, SLEDGE]];
