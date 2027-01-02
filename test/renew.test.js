// Updating on opening: the page has to find every script of the game by itself, or an old one could stay behind.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url), page = readFileSync(new URL('index.html', root), 'utf8');
const partsOf = new Function(`return ${page.match(/const partsOf = (.*);\n/)[1]}`)();

test('the page finds every script of the game', () => {
  const seen = new Set(), look = (url) => { if (seen.has(url)) return; seen.add(url); for (const u of partsOf(readFileSync(new URL(url), 'utf8'), url)) look(u); };
  for (const [, path] of page.match(/\[at\('\.\/'\).*?\]/)[0].matchAll(/at\('([^']+\.js)'\)/g)) look(new URL(path, root).href);
  const all = ['src/', 'vendor/'].flatMap((d) => readdirSync(new URL(d, root), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => new URL(d + f.replaceAll('\\', '/'), root).href));
  assert.deepEqual(all.filter((u) => !seen.has(u) && !u.endsWith('/src/art/thin.js')), []); // that one is only for the bake
});
