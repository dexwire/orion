// Parts of the game that are built but taken out for now. Set one to true and it is back, everywhere.
export const OPEN = {
  chests: false, // in camps, towers and dungeons
  nodes: true, // every choice on the way to an ability has to be bought. cloud.js turns it off while the database does not know it yet
  arms: true, // the bow, the crossbow, the ball and chain, the boomerang and the great axe. The same
  townwork: false, // quests from the crier inside the walls of the town
  shops: true, // the tailor, the trader and the hatter, their stalls, and the market that makes them cheaper
};
/** What stands in a zone only while its part of the game is open. */
export const closed = (kind) => (kind === 'treasure' && !OPEN.chests) || (kind === 'stall' && !OPEN.shops);
