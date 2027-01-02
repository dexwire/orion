// How long a world takes, on paper: for every section the way from its quest giver to what a quest is about and back, the fights with tools/fights.mjs, and how far heroes get in the tree. `node tools/length.mjs [heroes] [seed ...]`. Run it after any change to sections, quests, XP or fights. test/length.test.js holds the limits.
import { createLand } from '../src/world/land.js';
import { foeById, membersOf } from '../src/rules/foes.js';
import { FINDS, NEED } from '../src/rules/finds.js';
import { MANY, SOME, worthOf, counts, plenty } from '../src/rules/hunts.js';
import { LANDS, QUESTS, landLevel } from '../src/rules/sections.js';
import { HEAD, levelFor } from '../src/rules/hero.js';
import { learnsFrom, paceAt, teaches, xpOf } from '../src/rules/loadout.js';
import { BUILDS, measure } from './fights.mjs';

const RUN = 6.2, BENDS = 1.35; // metres a second, and how much longer the way is than a straight line
/** Seconds: to talk to somebody and read, to look around before a camp and pick oneself up after it, to gather, and to spend XP and find the next way in once for every section. */
const TALK = 20, BREATH = 9, PICK = 2.5, PAUSE = 75;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), walk = (m) => (m * BENDS) / RUN;
/** The way through the closest spots, one after the other, until take() says it is enough. Ends back where it began. */
function round(from, spots, take) { let at = from, way = 0, left = [...spots]; while (left.length) { const q = left.reduce((a, b) => (far(at, b) < far(at, a) ? b : a)); way += far(at, q); at = q; left = left.filter((o) => o !== q); if (take(q)) break; } return way + far(at, from); }

/** One world: { minutes, level, sections: [{ level, minutes }] }. heroes: how many play together. Friends split up: each does a quest of their own, as all of them count for the way on. Everyone gets the XP for all of them. */
export function world(land, { heroes = 1, builds = ['sword', 'fire'] } = {}) {
  const fights = new Map(), pack = (level, size) => { const key = `${level}`; if (!fights.has(key)) fights.set(key, builds.map((b) => measure(b, level).time).reduce((a, b) => a + b) / builds.length); return (fights.get(key) * size) / 3 + BREATH; };
  const marks = {}, out = []; let xp = HEAD, all = 0;
  for (let s = 0; s < LANDS; s++) {
    const giver = land.folk.find((f) => f.role === 'keeper' && f.section === s), level = (marks[s] = landLevel(s, (i) => marks[i] ?? 0, [levelFor(xp)])), packs = land.packs.filter((p) => !p.cave && p.section === s), small = packs.filter((p) => !p.lord), quests = [];
    const hunt = (need, fits) => { let n = 0, time = 0, won = 0; const way = round(giver, small.filter((p) => membersOf(p).some(fits)), (p) => { const m = membersOf(p); time += pack(level, m.length); won += m.length; return (n += m.filter(fits).length) >= need; }); if (n >= need) quests.push({ time: time + walk(way), foes: won, xp: worthOf('hunt', level) }); };
    for (const k of plenty(packs).keys()) hunt(SOME, (m) => m.kind === k); hunt(MANY, (m) => counts({ kind: 'wild', zone: giver.biome }, { foe: m.kind }));
    for (const p of packs.filter((q) => q.lord)) quests.push({ time: walk(2 * far(giver, p)) + 3 * pack(level + 1, 3), foes: 0, big: p.lord, xp: worthOf('hunt', level) });
    for (const d of land.caves.filter((c) => c.section === s && c.cave.packs.some((p) => p.boss))) { const inside = d.cave.packs.filter((p) => !p.boss && !p.lord), lord = d.cave.packs.find((p) => p.boss), size = inside.reduce((n, p) => n + membersOf(p).length, 0); let way = far(giver, d); quests.push({ time: walk(way * 2 + round(d, [...inside, lord], () => false)) + inside.reduce((t, p) => t + pack(level, membersOf(p).length) * 0.8, 0) + 4 * pack(level + 1, 3), foes: size * 0.8, big: membersOf(lord)[0].kind, xp: worthOf('boss', level) }); }
    const kinds = new Map(); for (const f of land.finds) if (!f.cave && f.section === s) kinds.set(f.kind, [...(kinds.get(f.kind) ?? []), f]); for (const [k, list] of kinds) { const need = NEED[FINDS[k].tier]; if (list.length >= need) { let n = 0; quests.push({ time: walk(round(giver, list, () => ++n >= need)) + need * PICK + 2 * pack(level, 3), foes: 6, xp: worthOf('gather', level) + FINDS[k].tier }); } }
    // what people pick: neither the shortest three nor the longest. A dungeon or a giant in every other section
    quests.sort((a, b) => a.time - b.time); const mine = [quests[0], quests[Math.floor(quests.length / 3)], quests[Math.floor((quests.length * (s % 2 ? 2 : 1)) / (s % 2 ? 3 : 2))]].slice(0, QUESTS); const { boss } = land.sections.list[s]; if (boss && !mine.some((q) => q.big)) mine.push({ time: walk(2 * far(giver, boss)) + 3 * pack(level + 1, 3), foes: 0, big: boss.lord, xp: 0 }); // the boss, unless one of the quests is about one
    let time = PAUSE; const busy = Array(heroes).fill(0);
    for (const q of mine.sort((a, b) => b.time - a.time)) { const i = busy.indexOf(Math.min(...busy)); busy[i] += q.time + TALK; for (let n = 0; n < (i ? 0 : q.foes); n++) xp += xpOf('raider', level) * learnsFrom(levelFor(xp), level) * paceAt(levelFor(xp)); if (!i && q.big && foeById(q.big)) xp += xpOf(q.big, level + 1) * learnsFrom(levelFor(xp), level + 1) * paceAt(levelFor(xp)); if (q.xp) xp += teaches({ section: s, level, xp: q.xp }, levelFor(xp)) * paceAt(levelFor(xp)); }
    time += Math.max(...busy); const next = s < LANDS - 1 ? land.folk.find((f) => f.role === 'keeper' && f.section === s + 1) : null; if (next) time += walk(far(giver, next)); all += time; out.push({ level, minutes: time / 60, hero: levelFor(xp) });
  }
  return { minutes: all / 60, level: levelFor(xp), xp, sections: out };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const heroes = Number(process.argv[2] ?? 1), seeds = process.argv.slice(3); console.log(`${heroes} hero${heroes > 1 ? 'es' : ''}, ${Object.keys(BUILDS).length} builds known`);
  for (const seed of seeds.length ? seeds : ['abc', 'orion', 'one']) { const r = world(createLand(seed), { heroes }); console.log(seed.padEnd(8), `${(r.minutes / 60).toFixed(1)} hours, level ${r.level} at the end:`, r.sections.map((s) => `${s.minutes.toFixed(0)}m/L${s.level}`).join(' ')); }
}
