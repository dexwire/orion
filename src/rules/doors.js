// What keeps the boss area of a dungeon shut: the foes outside of it. The last one or two never have to be looked for.
import { membersOf } from './foes.js';

/** How many may be left when the way opens. */
export const spare = (all) => (all < 9 ? 1 : 2);
/** Everyone in a dungeon who counts: all but the boss. */
export const guardsOf = (cave) => cave.packs.filter((p) => !p.boss).flatMap((p) => membersOf(p).map((m) => m.id));
/** How many still have to fall. fell: the ids of all who did, even if somebody new came in their place since. */
export const toGo = (guards, fell) => Math.max(0, guards.length - spare(guards.length) - guards.filter((id) => fell.has(id)).length);
