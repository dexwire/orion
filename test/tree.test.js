// The map of the whole skill tree: everything on it has a place and a size, so that nothing is invisible and nothing breaks the picture when it is pressed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE, layout } from '../src/ui/web.js';
import { iconPath, moveIcon, moveLines, tierMark } from '../src/ui/icons.js';
import { MOVES } from '../src/rules/moves.js';
import { givenBy } from '../src/rules/arms.js';
import { begun, branchCost, costOf, learn, newHero, readHero, spentOn } from '../src/rules/hero.js';
import { ABILITIES, MASTERY_NEEDS, PATHS } from '../src/rules/traits.js';
import { NODES } from '../src/rules/tree.js';

test('every choice and every ability stands somewhere on the map, and can be looked at', () => {
  const all = layout(), by = new Map(all.map((n) => [n.id, n]));
  for (const id of [...NODES.keys(), ...ABILITIES.keys()]) assert.ok(by.has(id), id); assert.equal(by.size, all.length);
  for (const n of all) { assert.ok([n.x, n.y, n.r].every(Number.isFinite) && n.r > 5, `${n.id} has a place and a size`); assert.ok(CLOSE[n.kind] > 0, `${n.id} can be looked at`); assert.ok(n.name, n.id); if (n.id !== 'start') assert.ok(n.up, n.id); assert.equal(typeof n.open, 'boolean', n.id); if (n.kind !== 'ability') assert.ok(n.open, `${n.id} is open`); }
  const big = all.filter((n) => n.kind !== 'ability'); for (let i = 0; i < big.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(big[i].x - big[j].x, big[i].y - big[j].y) > (big[i].r + big[j].r) * 0.9, `${big[i].id} and ${big[j].id} do not lie on each other`);
});
test('every ability has a picture', () => { for (const a of ABILITIES.values()) { const m = MOVES.get(a.id); assert.ok(iconPath(a.path.id)); assert.ok(moveIcon(a.id, m).includes('<svg')); tierMark(a.id); if (m?.do) moveLines(m); } });

/** What an ability comes down to: how it looks as it goes off, and what it is for. Numbers do not count, as more of the same is still the same. */
function gist(m) {
  const main = (o = {}) => Object.keys(o)[0] ?? '', self = m.self ?? {}, flag = (...names) => names.filter((n) => m[n]).join('+');
  if (!m.do) return `always ${main(Object.fromEntries(Object.entries(m).filter(([k]) => !['id', 'name', 'say', 'lock', 'bulk', 'body'].includes(k))))}`;
  switch (m.do) {
    case 'buff': return `buff ${flag('hide', 'form', 'mount', 'grow', 'pulse', 'blocks', 'shield', 'reflect', 'next', 'noshots') || main(self)}${m.form ? m.form.kind : ''}`;
    case 'heal': return `heal ${flag('revive', 'tick', 'brew', 'mana') || (m.all ? 'all' : 'self')}`;
    case 'pet': return `pet ${m.pet}`;
    case 'move': return `move ${m.move}`;
    case 'bolt': return `bolt ${m.el} ${flag('lob', 'home', 'fast')} ${m.look ?? ''} ${m.n > 1 ? 'many' : ''} ${main(m.fx)}`;
    case 'zone': case 'rain': case 'wall': case 'trap': return `${m.do} ${m.el} ${flag('follow', 'here', 'heal', 'gather', 'stops')}`;
    case 'blink': return `blink ${m.dmg > 0 ? 'hit' : ''} ${flag('leave')}`;
    case 'strike': return `strike ${m.far ? 'far' : 'near'} ${m.el} ${flag('r', 'late', 'hits', 'drain')} ${main(m.fx)}`;
    default: return `${m.do} ${m.el} ${m.dmg > 0 ? 'hit' : ''} ${m.far && m.do === 'nova' ? 'far' : ''} ${flag('spin', 'late')} ${main(m.fx)}`;
  }
}
test('no two abilities of a branch are the same under another name', () => {
  const same = []; for (const p of PATHS.values()) {
    const seen = new Map(), strikes = new Map(); for (const a of p.abilities) {
      const m = MOVES.get(a.id), g = gist(m); if (a.mastery || givenBy(a.id) !== undefined) continue; // a mastery may be the biggest of its kind, and what gives a weapon is about the weapon
      if (seen.has(g)) same.push(`${p.id}: ${seen.get(g)} and ${a.name} (${g})`); seen.set(g, a.name);
      if (m.do === 'strike') { const k = `${m.far ? 'far' : 'near'} ${m.el}`; strikes.set(k, (strikes.get(k) ?? 0) + 1); if (strikes.get(k) > 3) same.push(`${p.id}: too many blows that look like ${a.name}`); }
    }
  }
  assert.deepEqual(same, []);
});
test('every branch can still be walked to its end', () => {
  for (const p of PATHS.values()) {
    assert.ok(p.abilities.length >= MASTERY_NEEDS + 3 && p.abilities.length <= 14, p.id); assert.ok(p.abilities.at(-1).mastery && p.abilities[0].tier === 1, p.id);
    for (const b of p.branches) { assert.ok(p.spots[b.first], `${p.id} ${b.label}`); for (const n of b.rest) assert.equal(p.spots[n].needs, p.spots[b.first]); }
  }
});
test('every new branch costs more than the last, and by more each time', () => {
  const hero = { ...newHero('x', { kind: 'fox' }), nodes: [...NODES.keys()].filter((id) => id !== 'start'), xp: 5000, earned: 5000 }, paid = [], before = spentOn(hero);
  for (const p of [...PATHS.values()].slice(0, 6)) { const was = hero.xp; assert.equal(costOf(hero, p.abilities[0]), branchCost(begun(hero) + 1)); assert.ok(learn(hero, p.abilities[0])); paid.push(was - hero.xp); }
  assert.deepEqual(paid, [1, 5, 10, 16, 23, 31]); assert.equal(spentOn(hero) - before, 86); assert.equal(costOf(hero, PATHS.get('str.might').spots[1]), 4, 'going on in a branch costs the same as ever');
});
test('a hero who knows something that is gone can still play', () => {
  const old = { ...newHero('x', { kind: 'fox' }), owned: ['int.engineering.good-measure', 'mag.fire.spark', 'mag.fire.boiling-point'], nodes: ['wits', 'int', 'design', 'int.engineering', 'power', 'mag', 'elements', 'mag.fire'], slots: ['mag.fire.boiling-point', 'mag.fire.spark', null, null, null, null] }, now = readHero(JSON.stringify(old));
  assert.deepEqual(now.owned, ['mag.fire.spark']); assert.deepEqual(now.slots.slice(0, 2), [null, 'mag.fire.spark']); assert.ok(!now.nodes.includes('design') && spentOn(now) > 0);
});
