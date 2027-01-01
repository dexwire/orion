// Parts of the game that are built but taken out for now. Set one to true and it is back, everywhere.
export const OPEN = {
  chests: false, // in camps, towers and dungeons
  shops: true, // the tailor, the trader and the hatter, their stalls, and the market that makes them cheaper
};
/** What stands in a zone only while its part of the game is open. */
export const closed = (kind) => (kind === 'treasure' && !OPEN.chests) || (kind === 'stall' && !OPEN.shops);
