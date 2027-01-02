// A world opens bit by bit. Its lands are blocked off at first, and lie in a spiral: once around the town, then once around further out. Three quests done in the newest open land, and the next one can be bought from its quest giver. world/sections.js knows where the lands are, this file only what it takes to open one.
import { TOP } from './foes.js';

/** How many different quests of a land have to be done before the next one is for sale. */
export const QUESTS = 3;
/** How many wild places of the spiral each section takes in, one after the other. The last one has the most room. */
export const PARTS = [2, 2, 2, 2, 2, 2, 2, 3];
/** How many sections a world has. The first is open from the start. In the code they are called lands. */
export const LANDS = PARTS.length;
/** Which section a wild place belongs to, by its place in the spiral. */
export const landOf = (() => { const of = PARTS.flatMap((n, i) => Array(n).fill(i)); return (place) => of[Math.max(0, Math.min(of.length - 1, place))]; })();
/** What the way on costs, compared to the gold that those quests paid. */
export const SHARE = 0.5;
/** The mark of a world that says how many lands have been bought, and the marks for the quests done in one: with the gold they paid. */
export const OPENED = 'opened', questMark = (land, { kind, zone }) => `done:${land}:${kind}:${zone ?? ''}`;
/** What stands in the way of the next land. bought: the value of OPENED. marks: every mark of that world. Gives { land, done: names of marks, ready, price }, or land: null when all of them are open. */
export function wayOn(bought, marks) {
  const land = Math.max(0, Math.floor(bought || 0)); if (land >= LANDS - 1) return { land: null, done: [], ready: false, price: 0 };
  const own = marks.filter((m) => m.name.startsWith(`done:${land}:`));
  return { land, done: own.map((m) => m.name), ready: own.length >= QUESTS, price: Math.ceil(own.reduce((sum, m) => sum + m.value, 0) * SHARE) };
}
/** Splits a price between people with this much gold each: the same for everyone, and whoever has less gives what they have. Null if it is not enough together. */
export function split(price, purses) {
  if (purses.reduce((a, b) => a + b, 0) < price) return null; const out = purses.map(() => 0); let left = price;
  const order = purses.map((gold, i) => [gold, i]).sort((a, b) => a[0] - b[0]); order.forEach(([gold, i], k) => { out[i] = Math.min(gold, Math.ceil(left / (order.length - k))); left -= out[i]; });
  return out;
}
/** How much stronger the foes of a land are than the heroes who first come there: none around the town, and up to two levels in the lands that open last. */
export const toughOf = (land) => Math.floor((land / LANDS) * 3);
/** The mark that says which level a land has. It is set when somebody first comes there, and stays. */
export const levelMark = (land) => `rank:${land}`;
/** What level a land gets, or has. fixed(land): the one it was given, or 0. levels: those of everyone in this world now, of which the mean counts. Never below a land that opens earlier, nor above one that opens later. */
export function landLevel(land, fixed, levels) {
  if (fixed(land)) return fixed(land); let low = 1, high = TOP; for (let i = 0; i < LANDS; i++) if (fixed(i)) { if (i < land) low = Math.max(low, fixed(i)); else if (i > land) high = Math.min(high, fixed(i)); }
  return Math.max(low, Math.min(high, Math.round(levels.reduce((a, b) => a + b, 0) / (levels.length || 1)) + toughOf(land)));
}
/** Worlds once had as many sections as wild places. What was done in one then: its marks, as [{ name, value }], become those of today. Nothing that was open closes, and whoever was halfway through what is one section now has quests to their credit. Null if there is nothing to change. */
export function joined(marks) {
  const old = marks.filter((m) => m.name === 'lands' || /^(level|quest):\d+/.test(m.name)); if (!old.length) return null; const out = new Map(), at = old.find((m) => m.name === 'lands')?.value ?? 0, land = landOf(at);
  if (land) out.set(OPENED, land);
  for (const { name, value } of old) { const [, what, n, rest] = /^(level|quest):(\d+)(.*)$/.exec(name) ?? []; if (what === 'level') { const mark = levelMark(landOf(+n)); out.set(mark, Math.min(value, out.get(mark) ?? Infinity)); } else if (what === 'quest' && landOf(+n) === land) out.set(`done:${land}${rest}`, value); }
  const first = PARTS.slice(0, land).reduce((a, b) => a + b, 0); for (let i = 0; i < Math.round((QUESTS * (at - first)) / PARTS[land]); i++) out.set(`done:${land}:before:${i}`, 0);
  return { old: old.map((m) => m.name), marks: [...out].map(([name, value]) => ({ name, value })) };
}
