// Any place that can be walked in: the open land of a world, or one of its dungeons.
import { EASE, STEEP } from './trails.js';
import { OPEN, closed } from '../rules/open.js';
import { edgeOf, topOf } from '../art/shape.js';
import { foeLevel } from '../rules/foes.js';

const CELL = 8;
const NONE = [];

/** Turns a spot around a middle: [x, z] measured from it, with the same turn that a model gets from rotation.y. */
export const turned = (at, yaw, x, z) => ({ x: at.x + x * Math.cos(yaw) + z * Math.sin(yaw), z: at.z - x * Math.sin(yaw) + z * Math.cos(yaw) });

/** Numbers from a text, for the seeds of everything that belongs to it. */
export function seedOf(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h >>> 0) % 2147483647;
}

const LEVEL = { much: 0, x: 0, z: 0 }, SLIDE = 1.08;

export class Zone {
  /** The levels of the weakest and the strongest hero in here. The foes are as strong as they are. */
  span = [1, 1];
  /** How far into the wild a spot is, from 0 to 1. */
  deep = () => 0;
  /** Foes near the way in are a match for the weakest hero, and those furthest away for the strongest. */
  levelAt(x, z, y) { return foeLevel(this.span[0] + (this.span[1] - this.span[0]) * this.deep(x, z, y)); }
  /** The cave that a point is in, if any. In there, everything goes by the cave: floor, walls, roof and what stands around. */
  within() { return null; }
  /** The height of the ground, or with y, of the floor of the cave at that height. */
  height(x, z, y) { return ((y !== undefined && this.within(x, y, z)) || this).ground(x, z); }
  /** The cave that someone is down in, and not only at its opening. */
  /** How the open ground rises at a spot: { much: metres up for every metre, x, z: which way is up }. Nothing in caves, or on top of something. */
  slope(x, z, y) {
    if (this.within(x, y + 0.6, z)) return LEVEL; const e = 0.7, gx = (this.height(x + e, z, y + 0.6) - this.height(x - e, z, y + 0.6)) / (2 * e), gz = (this.height(x, z + e, y + 0.6) - this.height(x, z - e, y + 0.6)) / (2 * e), much = Math.hypot(gx, gz);
    return much > EASE && y < this.height(x, z, y + 0.6) + 0.35 ? { much, x: gx / much, z: gz / much } : LEVEL;
  }
  /** What is left of a step [x, z] of somebody on foot: slower uphill where it is steep, and not at all where it is a cliff. There they slide down. */
  onFoot(s, px, pz) {
    if (s.much <= EASE) return [px, pz]; const up = px * s.x + pz * s.z, less = up > 0 ? up * Math.min(1, ((s.much - EASE) / (STEEP - EASE)) ** 1.5) : 0, slide = s.much > SLIDE ? Math.min(6, 1.5 + (s.much - SLIDE) * 6) : 0;
    return [px - s.x * (less + slide), pz - s.z * (less + slide)];
  }
  under({ x, y, z }) { const cave = this.within(x, y + 0.6, z); return cave?.caves.sample(x, z).roofed ? cave : null; }
  /** Whether rock lies between two, one on the hills and one below them. */
  apart(a, b) { return Math.abs(a.y - b.y) > 5 && this.within(a.x, a.y + 0.6, a.z) !== this.within(b.x, b.y + 0.6, b.z); }
  #cells = new Map();

  /**
   * colliders: { x, z, r } or { x, z, w, d, yaw }, with top and bottom, the heights of its sides.
   * endless: too high to stand on. peak: a pointed roof, this high in the middle. thin: the camera looks past it. off: not there now.
   */
  constructor(parts) {
    Object.assign(this, { props: [], colliders: [], waters: [], pools: [], packs: [], chests: [], folk: [], radius: 1e6 }, parts);
    this.props = this.props.filter((p) => !closed(p.kind)); this.colliders = this.colliders.filter((c) => !closed(c.of)); if (!OPEN.chests) this.chests = [];
    for (const c of this.colliders) this.#list(c);
  }

  #list(c) {
    const reach = (c.r ?? Math.hypot(c.w, c.d) / 2) + 1.5;
    for (let i = Math.floor((c.x - reach) / CELL); i <= Math.floor((c.x + reach) / CELL); i++) {
      for (let j = Math.floor((c.z - reach) / CELL); j <= Math.floor((c.z + reach) / CELL); j++) {
        const key = i * 1000 + j;
        if (!this.#cells.has(key)) this.#cells.set(key, []);
        this.#cells.get(key).push(c);
      }
    }
  }

  /** Puts up one more obstacle, such as the seal of a door. */
  add(c) { this.colliders.push(c); this.#list(c); return c; }

  near(x, z) { return this.#cells.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) ?? NONE; }

  /** The highest thing to stand on below y + step. */
  floor(x, z, y, step = 0.35, r = 0.3) {
    const cave = this.within(x, y, z); if (cave) return cave.floor(x, z, y, step, r);
    let best = this.ground(x, z);
    for (const c of this.near(x, z)) {
      if (c.endless || c.off) continue;
      const top = topOf(c, x, z);
      if (top > best && top <= y + step && edgeOf(c, x, z).dist < r * 0.8) best = top;
    }
    return best;
  }

  /** The lowest thing overhead. */
  roof(x, z, y, tall) {
    const cave = this.within(x, y, z); if (cave) return cave.roof(x, z, y, tall);
    let low = this.ceiling?.(x, z) ?? Infinity;
    for (const c of this.near(x, z)) if (!c.off && c.bottom !== undefined && c.bottom >= y + tall * 0.7 && c.bottom < low && edgeOf(c, x, z).dist < 0.15) low = c.bottom;
    return low;
  }

  /** Moves someone out of walls and obstacles. Returns true if something was in the way. */
  push(p, r, tall, step = 0.35) {
    if (this.within(p.x, p.y, p.z)?.caves.sample(p.x, p.z).roofed) return this.within(p.x, p.y, p.z).push(p, r, tall, step);
    let hit = false;
    for (let round = 0; round < 3; round++) {
      let moved = false;
      for (const c of this.near(p.x, p.z)) {
        if (c.off || (c.bottom ?? -1e9) >= p.y + tall) continue;
        if (!c.endless && topOf(c, p.x, p.z) <= p.y + step) continue;
        const e = edgeOf(c, p.x, p.z);
        if (e.dist >= r) continue;
        p.x += e.x * (r - e.dist); p.z += e.z * (r - e.dist);
        moved = hit = true;
      }
      if (this.wall?.(p, r)) moved = hit = true;
      if (!moved) break;
    }
    const far = Math.hypot(p.x, p.z);
    if (far > this.radius) { p.x *= this.radius / far; p.z *= this.radius / far; hit = true; }
    return hit;
  }

  /** True where a ball touches the ground, a wall or an obstacle. see: for a camera, which looks past thin things. */
  solid(x, y, z, size, see = false) {
    const cave = this.within(x, y, z), low = (cave ?? this).ground(x, z); if (cave?.caves.sample(x, z).roofed) return cave.solid(x, y, z, size, see);
    if (this.rock?.(x, y, z, size)) return true;
    if (y - size < low) return true;
    for (const c of this.near(x, z)) if (!c.off && !(see && c.thin) && y - size < topOf(c, x, z) && y + size > (c.bottom ?? -1e9) && edgeOf(c, x, z).dist < size) return true;
    return false;
  }

  /** How far one can see from a to b, from 0 to 1. */
  sight(a, b, size = 0.2, see = true) {
    const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.4));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (this.solid(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, size, see)) return (i - 1) / n;
    }
    return 1;
  }

  /** In lava. */
  burns(x, y, z) { const cave = this.within(x, y, z); return cave ? cave.burns(x, y, z) : this.pools.some((p) => y < p.y + 0.3 && Math.hypot(x - p.x, z - p.z) < p.r); }

  /** How deep someone stands in water, in metres. */
  wet(x, y, z) { const cave = this.within(x, y, z); if (cave) return cave.wet(x, y, z); for (const w of this.waters) if (y < w.y && Math.hypot(x - w.x, z - w.z) < w.r) return w.y - y; return 0; }
}
