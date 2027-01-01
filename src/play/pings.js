// Spots that heroes have marked on the map, one for each. A hero tells the others about theirs along with where they are, so nothing of it goes through the database.
import * as THREE from 'three';

const MINE = '#ff6ac0', THEIRS = ['#5ac8ff', '#a8ff5a', '#ffa03c', '#c896ff', '#fff06a', '#6affd0'], NEAR = 3.5;
/** The colour of somebody's ping: always the same one for the same player. */
export const pingColor = (id) => { if (id === undefined) return MINE; let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return THEIRS[h % THEIRS.length]; };

/** w: the place, as in game.js. */
export function createPings(scene, w) {
  const marks = new Map(), { zone } = w; let mine = null; // id, or '' for the hero's own: { id, name, x, y, z, color, cave, root }
  const geo = new THREE.CylinderGeometry(0.3, 0.3, 1, 10, 1, true).translate(0, 0.5, 0), ring = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), fade = []; for (let i = 0; i < geo.attributes.position.count; i++) { const v = geo.attributes.position.getY(i) > 0.5 ? 0 : 0.75; fade.push(v, v, v); } geo.setAttribute('color', new THREE.Float32BufferAttribute(fade, 3));
  const look = (color, more) => new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, ...more });
  const drop = (id) => { const p = marks.get(id); if (!p) return; marks.delete(id); scene.remove(p.root); for (const m of p.root.children) m.material.dispose(); };
  const put = (id, name, [x, y, z]) => {
    drop(id); const color = pingColor(id || undefined), root = new THREE.Group(), beam = new THREE.Mesh(geo, look(color, { vertexColors: true })), around = new THREE.Mesh(ring, look(color)), cave = zone.under({ x, y, z });
    beam.scale.y = cave ? 7 : 60; around.position.y = 0.25; root.add(beam, around); root.position.set(x, y, z); scene.add(root); marks.set(id, { id, name, x, y, z, color, cave, root, mine: id === '' });
  };
  const pings = {
    get mine() { return mine; }, list: () => [...marks.values()],
    /** Where a spot of the map is in the world, or null where nobody can go. cave: the one whose map it is, or null for the land. */
    spot(x, z, cave) {
      if (!cave) return Math.hypot(x, z) < zone.radius ? [x, zone.height(x, z), z] : null;
      for (let r = 0; r <= 14; r += 1) for (let i = 0, n = r ? Math.ceil(r * 5) : 1; i < n; i++) { const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = cave.caves.sample(px, pz); if (s.roofed && zone.under({ x: px, y: s.floor, z: pz }) === cave) return [px, s.floor, pz]; } // rock is not a place: the nearest floor is meant
      return null;
    },
    /** Marks a spot for this hero, in place of the one before. */
    set(at) { mine = at.map((v) => Math.round(v * 10) / 10); put('', 'You', mine); },
    clear() { mine = null; drop(''); },
    /** What another player says of theirs. Answers whether it is a new one. */
    tell(id, name, at) {
      if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isFinite)) { drop(id); return false; } const was = marks.get(id); if (was && was.x === at[0] && was.z === at[2] && was.y === at[1]) return false;
      put(id, name, at); return true;
    },
    gone: drop,
    /** The way to a ping from where the hero is: the spot itself, or the opening that leads there. */
    toward(p) { const here = zone.under(w.me); if (here === p.cave) return p; const m = (here ?? p.cave).mouth; return { x: m.x, y: m.y ?? zone.height(m.x, m.z), z: m.z, through: true }; },
    update(dt, time) {
      for (const p of marks.values()) { const d = Math.hypot(p.x - w.me.x, p.z - w.me.z), [beam, around] = p.root.children, wide = Math.max(1, d / 30), t = (time * 0.7) % 1; beam.scale.x = beam.scale.z = wide; beam.material.opacity = 0.75 + Math.sin(time * 4) * 0.15; around.scale.setScalar((0.6 + t * 1.8) * Math.min(4, wide)); around.material.opacity = 1 - t; }
      if (mine && Math.hypot(mine[0] - w.me.x, mine[2] - w.me.z) < NEAR && Math.abs(mine[1] - w.me.y) < 6) { pings.clear(); w.say('You are at your ping.'); }
    },
    dispose() { for (const id of [...marks.keys()]) drop(id); geo.dispose(); ring.dispose(); },
  };
  return pings;
}
