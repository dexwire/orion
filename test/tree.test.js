// The map of the whole skill tree: everything on it has a place and a size, so that nothing is invisible and nothing breaks the picture when it is pressed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE, layout } from '../src/ui/web.js';
import { iconPath, moveIcon, moveLines, tierMark } from '../src/ui/icons.js';
import { MOVES } from '../src/rules/moves.js';
import { ABILITIES } from '../src/rules/traits.js';
import { NODES } from '../src/rules/tree.js';

test('every choice and every ability stands somewhere on the map, and can be looked at', () => {
  const all = layout(), by = new Map(all.map((n) => [n.id, n]));
  for (const id of [...NODES.keys(), ...ABILITIES.keys()]) assert.ok(by.has(id), id); assert.equal(by.size, all.length);
  for (const n of all) { assert.ok([n.x, n.y, n.r].every(Number.isFinite) && n.r > 5, `${n.id} has a place and a size`); assert.ok(CLOSE[n.kind] > 0, `${n.id} can be looked at`); assert.ok(n.name, n.id); if (n.id !== 'start') assert.ok(n.up, n.id); assert.equal(typeof n.open, 'boolean', n.id); if (n.kind !== 'ability') assert.ok(n.open, `${n.id} is open`); }
  const big = all.filter((n) => n.kind !== 'ability'); for (let i = 0; i < big.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(big[i].x - big[j].x, big[i].y - big[j].y) > (big[i].r + big[j].r) * 0.9, `${big[i].id} and ${big[j].id} do not lie on each other`);
});
test('every ability has a picture', () => { for (const a of ABILITIES.values()) { const m = MOVES.get(a.id); assert.ok(iconPath(a.path.id)); assert.ok(moveIcon(a.id, m).includes('<svg')); tierMark(a.id); if (m?.do) moveLines(m); } });
