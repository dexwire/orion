// The clips beside the skill tree: every ability has one, and what it is shown with exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clipOf, knownFor } from '../src/play/clips.js';
import { MOVES } from '../src/rules/moves.js';
import { ABILITIES } from '../src/rules/traits.js';

test('every ability has a clip that can be played', () => {
  const shows = new Set([...readFileSync(new URL('../src/play/clip.js', import.meta.url), 'utf8').split('const SHOWS = {')[1].split('\n  };')[0].matchAll(/(\w+): \(p?\) =>/g)].map((m) => m[1]));
  for (const [id, m] of MOVES) {
    const p = clipOf(id); assert.ok(p && shows.has(p.show), `${id}: ${p?.show}`); assert.ok(p.time >= 2 && p.time <= 8, id); assert.ok(p.foes.every((f) => f.length === 2 && f.every(Number.isFinite)) && p.foes.length <= 3, id);
    if (!m.do) assert.ok(p.say.startsWith('Always on'), id); if (p.with) assert.ok(MOVES.get(p.with)?.do, id); if (!m.do && p.show === 'cast') assert.ok(p.with, id); for (const k of knownFor(id, p, p.arm)) assert.ok(ABILITIES.has(k), `${id}: ${k}`);
  }
});

test('the small field of the clips has all that fighting asks of a land', async () => {
  const { readFileSync } = await import('node:fs'), read = (f) => readFileSync(new URL(`../src/play/${f}.js`, import.meta.url), 'utf8'), field = read('clip').match(/sections: \{(.*?)\} \}/)[1];
  for (const f of ['foes', 'hero', 'powers', 'effects']) for (const [, name] of read(f).matchAll(/zone\??\.sections\??\.(\w+)/g)) assert.ok(new RegExp(`\\b${name}:`).test(field), `${f}.js needs sections.${name}`);
});
