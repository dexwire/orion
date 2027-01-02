// What the jobs of a hero count, and how nobody ever has to wait to finish one: a land only asks for what it has enough of, and foes that were beaten already come back early for a job that would run short.
import { denOf, foeById, livesIn, membersOf } from './foes.js';

const MINUTE = 60e3, BACK = { foe: 5 * MINUTE, big: 12 * MINUTE, cave: 12 * MINUTE, boss: 25 * MINUTE, world: 30 * MINUTE };
/** How long a foe stays away once it is beaten. id: which one, as in its pack. */
export const backOf = (kind, id) => { const k = foeById(kind); return k.world ? BACK.world : k.boss ? BACK.boss : k.big ? BACK.big : denOf(id) ? BACK.cave : BACK.foe; };
/** How long ago a foe has to have fallen before a job can call it back, and how far from everybody it then stands up: in the same place, and with rock between. */
export const EARLY = 20e3, ALOOF = 30, APART = 12;
/** How many a hunt asks for: of one kind, of anything that lives in a land, and of anything in a dungeon. Few, so that there are always more about than anybody needs. */
export const SOME = 4, MANY = 6, DEEP = 6;
/** How many of a kind a land has to have for a hunt: twice as many as it asks for. */
const SPARE = 2;
/** XP for a job of a land with such a level. As with foes, more the higher it is. what: a 'hunt' or anything else with a fight, a 'boss', 'gather', or 'quiet' work. */
export const worthOf = (what, level) => Math.round((6 + 3 * level) * { hunt: 1, boss: 2, gather: 0.8, quiet: 0.9 }[what]);
/** How many a job asks for that is done by fighting. */
export const needOf = (kind) => { const foe = foeById(kind); return kind === 'boss' || kind === 'spy' || foe?.big || foe?.boss ? 1 : foe ? SOME : kind === 'any' ? DEEP : MANY; };
/** Whether a foe that fell counts for a job. gain: { foe: its kind, den: the dungeon it lived in, boss }. */
export const counts = (j, gain) => (j.kind === 'boss' ? gain.boss && gain.den === j.zone : j.kind === 'any' ? gain.den === j.zone : j.kind === 'wild' ? !gain.den && livesIn(j.zone).includes(gain.foe) : j.kind === gain.foe);
/** The kinds of foe of which these packs have enough for a hunt: a map of kind to how many. The big ones go alone. */
export function plenty(packs) {
  const many = new Map(); for (const p of packs) if (!p.lord) for (const m of membersOf(p)) many.set(m.kind, (many.get(m.kind) ?? 0) + 1);
  return new Map([...many].filter(([, n]) => n >= SOME * SPARE));
}
/** Whether a job is done by fighting, or needs a camp to be there. */
const fights = (j) => (!j.deed || j.kind === 'spy') && !['gather', 'steal', 'trial'].includes(j.kind);
/** Who counts for a job: { left: the packs with those who stand, as [pack, how many], much: how many that are, gone: the ids of the fallen }. What people ask for on the hills is looked for there, and below the ground only if there is none of it above. The rest as for missing. */
export function prey(j, packs, dead, open = () => true) {
  const placed = ['boss', 'any', 'spy'].includes(j.kind), all = []; // those jobs name the place themselves
  for (const p of packs) {
    if (p.world || !open(p.section) || (!placed && j.section !== undefined && p.section !== j.section)) continue;
    const own = p.members.filter((m) => (j.kind === 'spy' ? p.id === j.zone : counts(j, { foe: m.kind, den: denOf(m.id), boss: foeById(m.kind).boss }))); if (own.length) all.push([p, own]);
  }
  const hills = all.filter(([, own]) => !denOf(own[0].id)), use = placed || !hills.length ? all : hills, left = use.map(([p, own]) => [p, own.filter((m) => !dead(m.id)).length]).filter(([, n]) => n);
  return { left, much: left.reduce((n, [, k]) => n + k, 0), gone: use.flatMap(([, own]) => own.filter((m) => dead(m.id)).map((m) => m.id)) };
}
/** The fallen foes that have to come back early, because a job needs more than are still about: a set of ids. jobs: those of one hero in this world. packs: with their members. dead(id): whether that one has fallen. open(section): whether one gets there. */
export function missing(jobs, packs, dead, open) {
  const out = new Set(); for (const j of jobs) if (j.have < j.need && fights(j)) { const { much, gone } = prey(j, packs, dead, open); if (much < j.need - j.have) for (const id of gone) out.add(id); } return out;
}
/** A job that asks for more than are still about asks for less instead: how many are left for it, or null if it is fine, or if nobody is left and nothing done yet. */
export function eased(j, packs, dead, open) {
  if (j.have >= j.need || j.deed || j.need < 2 || !fights(j)) return null; const { much } = prey(j, packs, dead, open); return much < j.need - j.have && j.have + much >= 1 ? much : null;
}
/** Who has fallen in a dungeon that is done: the one who rules it, or else its big one, is beaten. Nobody, as long as it is not: whoever died on the way in goes on where they were. packs: those of the dungeon. */
export function cleared(packs, dead) {
  const lords = packs.some((p) => p.boss) ? packs.filter((p) => p.boss) : packs.filter((p) => p.lord); if (!lords.length || !lords.every((p) => p.members.every((m) => dead(m.id)))) return [];
  return packs.flatMap((p) => p.members.filter((m) => dead(m.id)).map((m) => m.id));
}
/** Who stands up again in a dungeon once nobody is left in its land. Until then whoever fell there stays down, however long that is. That is everybody if it was cleared, and otherwise those a job needs and those who have been gone for long. until(id): when that one would be back by the clock, 0 if it stands. */
export function refill(packs, until, due, now) {
  const done = new Set(cleared(packs, (id) => until(id) > 0)); return packs.flatMap((p) => p.members.map((m) => m.id)).filter((id) => until(id) > 0 && (done.has(id) || due?.has(id) || until(id) <= now));
}
/** Whether a job has to wait until its dungeon fills again: too few are left, and all who could come back lie in there. set(id): whether that one is on its way already. */
export const spent = (j, packs, dead, open, set) => { const ids = [...missing([j], packs, dead, open)]; return ids.length > 0 && ids.every((id) => denOf(id) && !set(id)); };
