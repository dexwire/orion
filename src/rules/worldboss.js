// The one who waits where the world ends, in the land that opens last. Everything that is special about that fight is worked out here: how much it can take from how many heroes, when it changes, what its great attacks reach, and how far shots carry. No drawing and no state, so that the page, the other players and the tests all get the same.

/** Who it is, and the mark of a world that counts how often it was beaten there. */
export const WORLD_BOSS = 'worldend', WON = 'worldend';
/** What everyone who beats it can wear from then on. Nobody sells it. */
export const PRIZE = 'halo';
/** How much it can take from one hero, two, three and so on. It hits nobody harder for that, so every friend makes it easier: one has to do everything alone, two share the blows, and with three somebody always has time to help. */
export const CROWD = [1, 1.5, 1.85, 2.5, 3.2];
export const crowdOf = (heroes) => CROWD[Math.max(1, Math.min(CROWD.length, Math.round(heroes) || 1)) - 1];
/** How close to it heroes have to be to count. */
export const COUNTED = 34;
/** The same wounds for another number of heroes: [hp, most]. most: what it can take from as many as there are now. */
export const resized = (hp, was, most) => (was === most || hp <= 0 ? [hp, most] : [Math.max(1, Math.round((hp / was) * most)), most]);

/** At which share of its health it changes: it has three parts. */
export const TURNS = [0.67, 0.34];
export const partOf = (share) => 1 + TURNS.filter((t) => share <= t).length;
/** How much sooner it strikes again in each part. */
export const HURRY = [0, 0.25, 0.6];
/** The great attack that it always makes when it changes, and then again after so many seconds. Afterwards it is spent for a moment, and everything does more. */
export const NIGHT = 'night', AGAIN = 34, SPENT = 4.6, OPEN = 1.5;

/** How much of a blow arrives from so many metres away. Its light swallows what comes from afar, so nobody can stand back and wear it down. Shots and spells get weaker on a long way anyway, and this comes on top. */
export const NEAR = 10, FAR = 17, LEAST = 0.6;
export const carried = (d) => (d <= NEAR ? 1 : d >= FAR ? LEAST : 1 - (1 - LEAST) * ((d - NEAR) / (FAR - NEAR)));

/** Its stone hardens when it loses health too fast, so that no kind of hero melts it away before it has shown what it can do. STEADY: the share of its health a second that one hero takes off without that. lost: how much it loses now. heroes: how many there are, friends do not count against each other. */
export const STEADY = 1 / 200;
export const hardened = (lost, heroes = 1) => 1 / Math.max(1, lost / ((STEADY * heroes) / crowdOf(heroes)));
/** Its light burns everyone: half of every blow goes by how much health the hero has who gets hit, so that it is as dangerous for the strong as for the frail. */
export const USUAL = 230;
export const scorch = (most) => 0.5 + (0.5 * most) / USUAL;

const TAU = Math.PI * 2;
/**
 * Whether a spot is in the light of one of its great attacks. shape:
 *   rays: { x, z, yaw, n, wide }   n beams from the middle outwards. wide: how much of the way round they fill
 *   out: { x, z, r }               everything further away than r
 *   in: { x, z, r }                everything closer than r
 *   night: { spots, r }            everything that is not in one of the pools of light
 */
export function burnt({ sort, x = 0, z = 0, yaw = 0, n = 1, wide = 0.5, r = 0, spots = [] }, px, pz) {
  const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz);
  if (sort === 'rays') { const turn = TAU / n, a = Math.atan2(-dx, -dz) - yaw, off = Math.abs(a - Math.round(a / turn) * turn); return d < 1 || off < (turn * wide) / 2; }
  if (sort === 'out') return d > r;
  if (sort === 'in') return d < r;
  return spots.every(([sx, sz]) => Math.hypot(px - sx, pz - sz) > r);
}
/** What a great attack does one after the other: [{ at: seconds after it began, shape }]. Every part shows where it will burn as soon as the one before is over. cast: { at, yaw, spots }, as it was sent to everyone. */
export function beatsOf([move, , wait, , , more = {}], { at: [x, z], yaw, spots = [] }) {
  const { n, wide, r, then } = more;
  if (move === 'rays') { const beats = [{ at: wait, shape: { sort: 'rays', x, z, yaw, n, wide } }]; for (let i = 1; i <= (then ?? 0); i++) beats.push({ at: wait + i * 1.15, shape: { sort: 'rays', x, z, yaw: yaw + (i % 2 ? Math.PI / n : 0), n, wide } }); return beats; }
  if (move === 'corona') return [{ at: wait, shape: { sort: 'out', x, z, r } }, ...(then ? [{ at: wait + 1.3, shape: { sort: 'in', x, z, r: r + 1.2 } }] : [])];
  if (move === NIGHT) return [{ at: wait, shape: { sort: 'night', spots, r } }];
  return null;
}
/** Where the pools of light lie when night falls: three of them, never two on the same side, and none under the boss. rand: numbers from 0 to 1. */
export function poolsOf(middle, boss, reach, rand) {
  const out = [], turn = rand() * TAU;
  for (let i = 0; i < 3; i++) { let best = null; for (let k = 0; k < 8 && !best; k++) { const a = turn + ((i + (rand() - 0.5) * 0.5) / 3) * TAU, d = reach * (0.3 + rand() * 0.45), p = [middle.x + Math.cos(a) * d, middle.z + Math.sin(a) * d]; if (Math.hypot(p[0] - boss.x, p[1] - boss.z) > 6) best = p; } if (best) out.push(best.map((v) => Math.round(v * 100) / 100)); }
  return out.length ? out : [[middle.x, middle.z]];
}
