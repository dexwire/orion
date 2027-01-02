// A world opens bit by bit. Its lands are blocked off at first, and lie in a spiral: once around the town, then once around further out. Three quests done in the newest open land, and the next one can be bought from its quest giver. world/sections.js knows where the lands are, this file only what it takes to open one.

/** How many different quests of a land have to be done before the next one is for sale. */
export const QUESTS = 3;
/** How many lands a world has. The first is open from the start. */
export const LANDS = 17;
/** What the way on costs, compared to the gold that those quests paid. */
export const SHARE = 0.5;
/** The mark of a world that says how many lands have been bought, and the marks for the quests done in one: with the gold they paid. */
export const OPENED = 'lands', questMark = (land, { kind, zone }) => `quest:${land}:${kind}:${zone ?? ''}`;
/** What stands in the way of the next land. bought: the value of OPENED. marks: every mark of that world. Gives { land, done: names of marks, ready, price }, or land: null when all of them are open. */
export function wayOn(bought, marks) {
  const land = Math.max(0, Math.floor(bought || 0)); if (land >= LANDS - 1) return { land: null, done: [], ready: false, price: 0 };
  const own = marks.filter((m) => m.name.startsWith(`quest:${land}:`));
  return { land, done: own.map((m) => m.name), ready: own.length >= QUESTS, price: Math.ceil(own.reduce((sum, m) => sum + m.value, 0) * SHARE) };
}
/** Splits a price between people with this much gold each: the same for everyone, and whoever has less gives what they have. Null if it is not enough together. */
export function split(price, purses) {
  if (purses.reduce((a, b) => a + b, 0) < price) return null; const out = purses.map(() => 0); let left = price;
  const order = purses.map((gold, i) => [gold, i]).sort((a, b) => a[0] - b[0]); order.forEach(([gold, i], k) => { out[i] = Math.min(gold, Math.ceil(left / (order.length - k))); left -= out[i]; });
  return out;
}
