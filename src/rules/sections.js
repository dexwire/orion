// A world opens bit by bit. Its lands are blocked off at first, and lie in a spiral: once around the town, then once around further out. Three quests done in the newest open land and its boss beaten, and the next one can be bought from its quest giver. world/sections.js knows where the lands are, this file only what it takes to open one.
import { TOP } from './foes.js';

/** How many different quests of a land have to be done before the next one is for sale. */
export const QUESTS = 3;
/** How many sections a world has. Each is one biome. The first is open from the start, and the boss of the last one is that of the world. In the code they are called lands. */
export const LANDS = 11;
/** What the way on costs, compared to the gold that those quests paid. */
export const SHARE = 0.5;
/** The mark of a world that says how many lands have been bought, the one for a boss beaten in the newest, and those for the quests done there: with the gold they paid. */
export const OPENED = 'open', bossMark = (land) => `boss:${land}`, questMark = (land, { kind, zone }) => `did:${land}:${kind}:${zone ?? ''}`;
/** What stands in the way of the next land. bought: the value of OPENED. marks: every mark of that world. Gives { land, done: names of the marks of quests, boss: whether one is beaten, ready, price }, or land: null when all of them are open. */
export function wayOn(bought, marks) {
  const land = Math.max(0, Math.floor(bought || 0)); if (land >= LANDS - 1) return { land: null, done: [], boss: false, ready: false, price: 0 };
  const own = marks.filter((m) => m.name.startsWith(`did:${land}:`)), boss = marks.some((m) => m.name === bossMark(land));
  return { land, done: own.map((m) => m.name), boss, ready: boss && own.length >= QUESTS, price: Math.ceil(own.reduce((sum, m) => sum + m.value, 0) * SHARE) };
}
/** Splits a price between people with this much gold each: the same for everyone, and whoever has less gives what they have. Null if it is not enough together. */
export function split(price, purses) {
  if (purses.reduce((a, b) => a + b, 0) < price) return null; const out = purses.map(() => 0); let left = price;
  const order = purses.map((gold, i) => [gold, i]).sort((a, b) => a[0] - b[0]); order.forEach(([gold, i], k) => { out[i] = Math.min(gold, Math.ceil(left / (order.length - k))); left -= out[i]; });
  return out;
}
/** How many levels the foes of a land are above the heroes who first come there, so that everyone feels weak at first. Less in the first two, where nobody knows much yet, and in the last land, where the boss of the world is hard enough. */
export const toughOf = (land) => (land < 2 || land === LANDS - 1 ? 1 : 2);
/** How well heroes know their way in a land: one step for every quest done there, for everyone in that world. opened: how many lands are open beyond the first. Each step makes them deal this much more and take this much less there, but not against the boss at the end of the world. Together with what they learn meanwhile this is why a land is hard at first and fair at its end. */
export const FOOTING = 0.05;
export const footingOf = (land, opened, marks) => (land < 0 ? 0 : land < opened ? QUESTS : Math.min(QUESTS, marks.filter((m) => m.name.startsWith(`did:${land}:`)).length));
/** The mark that says which level a land has. It is set when somebody first comes there, and stays. */
export const levelMark = (land) => `tier:${land}`;
/** What level a land gets, or has. fixed(land): the one it was given, or 0. levels: those of everyone in this world now, of which the mean counts. Never below a land that opens earlier, nor above one that opens later. */
export function landLevel(land, fixed, levels) {
  if (fixed(land)) return fixed(land); let low = 1, high = TOP; for (let i = 0; i < LANDS; i++) if (fixed(i)) { if (i < land) low = Math.max(low, fixed(i)); else if (i > land) high = Math.min(high, fixed(i)); }
  return Math.max(low, Math.min(high, Math.round(levels.reduce((a, b) => a + b, 0) / (levels.length || 1)) + toughOf(land)));
}
/** Worlds once had eight sections, and before that seventeen. Where the one with this number is now: as far along as it was then. */
export const landOf = (old, count = 8) => Math.max(0, Math.min(LANDS - 1, Math.round(((old + 1) * LANDS) / count) - 1));
/** What was done in a world with other sections: its marks, as [{ name, value }], become those of today. It stays as far open as it was, and quests done in its newest land still count. Null if there is nothing to change. */
export function joined(marks) {
  const old = marks.filter((m) => m.name === 'lands' || m.name === 'opened' || /^(level|quest|rank|done|cleared):\w/.test(m.name) && !m.name.startsWith('cleared:old:')); const value = (name) => old.find((m) => m.name === name)?.value, now = value('opened') ?? value('lands');
  // Dungeons that were cleared since have names like those of old, so they only count while there is another trace
  if (!old.some((m) => !m.name.startsWith('cleared:'))) return null;
  const count = old.some((m) => m.name === 'lands' || /^(level|quest):/.test(m.name)) ? 17 : 8, at = now ?? 0, land = landOf(at, count), out = new Map(); if (land) out.set(OPENED, land);
  for (let i = 0; i <= land; i++) { const was = Math.min(at, Math.floor(((i + 0.5) * count) / LANDS)), level = value(`${count === 17 ? 'level' : 'rank'}:${was}`); if (level) out.set(levelMark(i), level); }
  for (const m of old) { const [, n, rest] = /^(?:quest|done):(\d+):(.*)$/.exec(m.name) ?? []; if (+n === at) out.set(`did:${land}:${rest}`, m.value); else if (m.name.startsWith('cleared:')) out.set(m.name.replace(':', ':old:'), m.value); }
  return { old: old.map((m) => m.name), marks: [...out].map(([name, value]) => ({ name, value })) };
}
