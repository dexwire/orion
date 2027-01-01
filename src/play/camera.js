// The camera behind the hero, after the one in the Dungeon game: a leash with some slack and a lock on a target. It always keeps the same distance. What stands in between turns see-through (view/frame.js), and over a hill it looks from higher up.
import * as THREE from 'three';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const DIST = 6.2; // metres, for a hero of the usual size
const LOCK = { stiff: 7, slack: 0.05, top: 4.5 };

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 900), at = new THREE.Vector3(), look = new THREE.Vector3(), chest = new THREE.Vector3(), from = new THREE.Vector3(), want = new THREE.Vector3(), fwd = new THREE.Vector3();
  const cam = { camera, yaw: 0, pitch: 0.24, shake: 0, idle: 9, hidden: 0, lift: 0, spin: 0, lead: 0, goal: 0, lean: 0, on: null, fresh: true };
  /** Behind the hero at once, without a sweep. */
  cam.snap = (yaw) => { cam.yaw = yaw; cam.pitch = 0.24; cam.fresh = true; };
  /** me: { x, y, z, yaw, speed, grounded, tall, dash }. aimed: a spot to keep in view, or null. */
  cam.update = (dt, me, input, zone, aimed) => {
    const lk = input.look;
    if (!aimed) { cam.yaw = wrap(cam.yaw - lk.x); cam.pitch = clamp(cam.pitch + lk.y, -0.5, 1.25); }
    cam.idle = lk.x || lk.y ? 0 : cam.idle + dt;
    if (cam.fresh || at.distanceTo(me) > 9) at.set(me.x, me.y, me.z);
    else {
      const slack = 0.2, dx = me.x - at.x, dz = me.z - at.z, d = Math.hypot(dx, dz), left = Math.min(slack * 2, Math.min(d, slack) * Math.exp(-5 * dt) + Math.max(0, d - slack) * Math.exp(-11 * dt)), k = d > 1e-4 ? (d - left) / d : 0;
      at.x += dx * k; at.z += dz * k; at.y = damp(at.y, me.y, me.grounded ? 9 : Math.abs(me.y - at.y) > 1 ? 9 : 4, dt);
    }
    if (aimed) {
      const dx = aimed.x - at.x, dz = aimed.z - at.z, d = Math.hypot(dx, dz), off = Math.asin(Math.min(0.9, 1.07 / Math.max(d + DIST, 1))), goal = Math.atan2(-dx, -dz) + off * 1.2, e = wrap(goal - cam.yaw), same = cam.on === aimed.id, near = smooth(d, 0.7, 2.3);
      if (!same) { cam.spin = cam.lead = 0; cam.on = aimed.id; }
      cam.lead = damp(cam.lead, same && dt > 0 ? clamp(wrap(goal - cam.goal) / dt, -3, 3) * near : 0, 7, dt); cam.goal = goal; // keeps pace with someone who runs round it
      cam.spin = damp(cam.spin, clamp(cam.lead + Math.sign(e) * Math.max(0, Math.abs(e) - LOCK.slack) * LOCK.stiff * near, -LOCK.top, LOCK.top), 14, dt); cam.yaw = wrap(cam.yaw + cam.spin * dt);
      const rise = aimed.y - at.y - 1.2;
      cam.pitch = damp(cam.pitch, clamp(0.24 - 0.8 * Math.atan2(rise, Math.max(d, 2.5)), -0.3, 1.2), 4, dt);
    } else {
      cam.on = null;
      if (me.speed > 1 && cam.idle > 1.2) { const d = wrap(me.yaw - cam.yaw), over = Math.sign(d) * Math.max(0, Math.abs(d) - 0.3); if (Math.abs(d) < 2.4) cam.yaw = wrap(cam.yaw + over * (1 - Math.exp(-0.7 * dt))); }
    }
    cam.lean = damp(cam.lean, aimed ? 1 : 0, 5, dt);
    const big = me.big ?? 1, grown = me.grown ?? big, dist = DIST * grown ** (grown < 1 ? 0.45 : 0.7), up = 0.55 * Math.min(1, big) + me.tall * big * 0.62 + (me.buffs?.some((b) => b.mount) ? 0.5 : 0), side = 0.3 + 0.75 * cam.lean;
    fwd.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)); chest.set(me.x, me.y + up * 0.85, me.z);
    from.set(at.x - fwd.z * side, at.y + up, at.z + fwd.x * side);
    const open = zone.sight(chest, from, 0.25); if (open < 1) from.lerpVectors(chest, from, Math.max(0, open - 0.05));
    // Never below the ground: it goes round the hero, up and over the hill, and stays as far away as ever
    const cave = zone.under(me), spot = (p) => want.set(from.x - fwd.x * Math.cos(p) * dist, from.y + Math.sin(p) * dist, from.z - fwd.z * Math.cos(p) * dist), low = () => (cave ? (zone.within(want.x, want.y, want.z) === cave && cave.caves.sample(want.x, want.z).roofed ? Math.min(me.y + 2, zone.height(want.x, want.z, want.y)) : me.y) : zone.height(want.x, want.z)) + 0.3;
    let need = 0; while (spot(cam.pitch + need).y < low() && cam.pitch + need < 1.4) need += 0.04; cam.lift = cam.fresh ? need : damp(cam.lift, need, need > cam.lift ? 9 : 3, dt); spot(Math.min(1.45, cam.pitch + cam.lift)); want.y = Math.max(want.y, low() - 0.2);
    cam.hidden = damp(cam.hidden, zone.sight(from, want, 0.28) < 0.97 ? 1 : 0, 6, dt);
    camera.position.lerp(want, cam.fresh ? 1 : 1 - Math.exp(-45 * dt)); look.lerp(from, cam.fresh ? 1 : 1 - Math.exp(-45 * dt)); cam.fresh = false;
    const sky = cam.pitch < 0 ? Math.min(0.32, cam.lift) * Math.min(1, -cam.pitch * 4) * dist : 0; // looking up from the ground
    cam.shake = Math.max(0, cam.shake - dt * 2.6);
    if (cam.shake) { const s = cam.shake ** 2 * 0.06, t = performance.now() / 1000; camera.position.x += Math.sin(t * 91) * s; camera.position.y += Math.sin(t * 77) * s; }
    look.y += sky; camera.lookAt(look); look.y -= sky;
    const fov = camera.aspect < 1 ? 62 : 50; if (fov !== camera.fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  };
  return cam;
}
