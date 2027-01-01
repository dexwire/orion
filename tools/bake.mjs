// Sculpts every body and part once and stores them in src/art/bodies/. Run `npm run bake` after a change to creatures.js, heroes.js or sculpt.js. Names after it bake only those.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);
const { made, pack, fileOf } = await import('../src/art/bodies.js');
const { SPECIES, critter, allParts, pieceFor } = await import('../src/art/creatures.js');
const { HEROES, modelOf } = await import('../src/art/heroes.js');
const { Clay } = await import('../src/art/sculpt.js');
const { thinned } = await import('../src/art/thin.js');
const only = process.argv.slice(2), out = new URL('../src/art/bodies/', import.meta.url);
mkdirSync(out, { recursive: true });
if (!only.length) HEROES.forEach((_, i) => modelOf(i));
const bones = { hips: { at: [0, 0, 0] }, head: { at: [0, 0, 0] } };
for (const name of allParts()) {
  if (only.length && !only.some((o) => name.includes(o))) continue;
  if (SPECIES[name]) critter(name); else pieceFor(...name.split(' '), new Clay(bones), [0, 0, 0], 1, '#fff');
}
let all = 0;
for (const [name, fine] of Object.entries(made)) {
  const g = thinned(fine, 0.5);
  const bytes = gzipSync(pack({ [name]: g }), { level: 9 });
  writeFileSync(new URL(fileOf(name), out), bytes);
  all += bytes.length;
  console.log(name.padEnd(18), String(fine.index.count / 3).padStart(6), 'to', String(g.index.count / 3).padStart(6), 'triangles', Math.round(bytes.length / 1024), 'KB');
}
console.log(Math.round(all / 1024), 'KB in all');
