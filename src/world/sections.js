// The lands that a world is divided into, and the walls of light around those that are still closed. Every land is what lies closest to one of the wild places. The town in the middle belongs to none and is always open. No drawing here, see view/veil.js.
import { LANDS, toughOf } from '../rules/sections.js';

export const TOWN = 48; // metres from the well to where the lands begin, just outside of the walls
const BODY = 0.55, DEEP = 3; // how far heroes stay from a wall, and how far behind one they can be and still just be pushed back
const TURN = Math.PI * 2, around = (a) => ((a % TURN) + TURN) % TURN;

/** sites: as in land.js, those behind a gate first and in order. radius: how far out heroes can go. */
export function createSections(sites, radius) {
  // The spiral: once around from the first gate, then on with whatever lies closest outside of the last one, the same way round
  const inner = sites.filter((s) => s.near), last = inner.at(-1), off = (s) => Math.abs(around(s.a - last.a + Math.PI) - Math.PI), outer = sites.filter((s) => !s.near), first = outer.reduce((p, q) => (off(q) < off(p) ? q : p));
  const list = [...inner, ...outer.sort((p, q) => around(p.a - first.a + 1e-6) - around(q.a - first.a + 1e-6))]; if (list.length !== LANDS) throw new Error('A world has to have as many lands as the rules say.');
  const at = (x, z) => { let best = 0, least = Infinity; for (let i = 0; i < list.length; i++) { const d = (x - list[i].x) ** 2 + (z - list[i].z) ** 2; if (d < least) { least = d; best = i; } } return best; };
  /** How far p is from the line between two lands, on the side of the first. */
  const apart = (x, z, a, b) => { const p = list[a], q = list[b], l = Math.hypot(p.x - q.x, p.z - q.z); return ((x - q.x) ** 2 + (z - q.z) ** 2 - (x - p.x) ** 2 - (z - p.z) ** 2) / (2 * l); };
  const s = {
    list, version: 0, upto: Infinity,
    /** The land of a spot on the hills, by its place in the spiral, or -1 in town. */
    at: (x, z) => (Math.hypot(x, z) < TOWN ? -1 : at(x, z)),
    /** The furthest along of all the lands that some spots belong to: something that reaches into two is open when both are. */
    most: (spots) => Math.max(...spots.map((p) => s.at(p.x, p.z))),
    open: (i) => i === undefined || i <= s.upto,
    isOpen: (x, z) => s.open(s.at(x, z)),
    /** Metres to the nearest edge of the land that a spot lies in. */
    inside(x, z) { const own = at(x, z); let least = Math.hypot(x, z) - TOWN; for (let i = 0; i < list.length; i++) if (i !== own) least = Math.min(least, apart(x, z, own, i)); return least; },
    /** The level of every land, as the world has it: see rules/sections.js. Until somebody says, that for a beginner. */
    levels: Array.from({ length: LANDS }, (_, i) => 1 + toughOf(i)),
    /** upto: the last land that is open. */
    set(upto) { if (upto === s.upto) return false; s.upto = upto; s.version++; return true; },
    /** Keeps somebody out of closed lands, however high up they are. was: a spot in an open one where they were before. Answers with the land that was in the way, or null. */
    hold(p, was) {
      if (s.upto >= list.length - 1) return null; let held = null;
      for (let round = 0; round < 3; round++) {
        const out = Math.hypot(p.x, p.z), own = at(p.x, p.z); let gap = Infinity, nx = 0, nz = 0, by = null;
        const wall = (g, x, z, i) => { if (g < gap) { gap = g; nx = x; nz = z; by = i; } };
        const line = (a, b, sign) => { const q = list[a], r = list[b], l = Math.hypot(q.x - r.x, q.z - r.z); wall(apart(p.x, p.z, a, b) * sign, ((q.x - r.x) / l) * sign, ((q.z - r.z) / l) * sign, sign > 0 ? b : a); };
        if (out < TOWN) { if (!s.open(own)) wall(TOWN - out, -p.x / (out || 1), -p.z / (out || 1), own); } // in town, before a closed gate
        else if (s.open(own)) { for (let i = 0; i < list.length; i++) if (!s.open(i)) line(own, i, 1); }
        else { let way = Infinity, to = -1; for (let i = 0; i < list.length; i++) if (s.open(i)) { const d = apart(p.x, p.z, own, i); if (d < way) { way = d; to = i; } } if (to < 0 || out - TOWN < way) wall(TOWN - out, -p.x / out, -p.z / out, own); else line(own, to, -1); }
        if (gap >= BODY) return held; held = by; if (gap < -DEEP) break; p.x += nx * (BODY - gap + 1e-4); p.z += nz * (BODY - gap + 1e-4);
      }
      if (!s.isOpen(p.x, p.z)) { if (was) Object.assign(p, was); else Object.assign(p, { x: 0, z: 10 }); } return held;
    },
    /** The walls now: lines of [x, z], about step metres from spot to spot. */
    walls(step = 2) {
      const out = []; if (s.upto >= list.length - 1) return out;
      for (let a = 0; a < list.length; a++) for (let b = 0; b < list.length; b++) {
        if (!s.open(a) || s.open(b)) continue; const p = list[a], q = list[b], mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, l = Math.hypot(p.x - q.x, p.z - q.z), dx = -(p.z - q.z) / l, dz = (p.x - q.x) / l; let low = -radius * 2, high = radius * 2;
        for (let i = 0; i < list.length; i++) if (i !== a && i !== b) { const g0 = apart(mx, mz, a, i), k = apart(mx + dx, mz + dz, a, i) - g0; if (Math.abs(k) < 1e-9) { if (g0 < 0) high = low; } else if (k > 0) low = Math.max(low, -g0 / k); else high = Math.min(high, -g0 / k); }
        const mid = -(mx * dx + mz * dz), foot2 = mx * mx + mz * mz - mid * mid, rim = radius + 6, far = Math.sqrt(Math.max(0, rim * rim - foot2)), hole = Math.sqrt(Math.max(0, TOWN * TOWN - foot2)); low = Math.max(low, mid - far); high = Math.min(high, mid + far);
        for (const [u, v] of hole ? [[low, Math.min(high, mid - hole)], [Math.max(low, mid + hole), high]] : [[low, high]]) if (v - u > 0.05) { const n = Math.ceil((v - u) / step); out.push(Array.from({ length: n + 1 }, (_, i) => { const t = u + ((v - u) * i) / n; return [mx + dx * t, mz + dz * t]; })); }
      }
      // Around the town, in front of every gate that is still shut
      const n = Math.ceil((TURN * TOWN) / step), spot = (i) => [Math.cos((i / n) * TURN) * TOWN, Math.sin((i / n) * TURN) * TOWN], shut = Array.from({ length: n }, (_, i) => !s.open(at(...spot(i + 0.5)))), from = shut.indexOf(false); let run = null;
      for (let k = 0; k <= n; k++) { const i = (Math.max(0, from) + k) % n; if (k < n && shut[i]) (run ??= [spot(i)]).push(spot(i + 1)); else if (run) { out.push(run); run = null; } }
      return out;
    },
  };
  return s;
}
