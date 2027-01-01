// Sculpts every body, every set of clothes and every part once and stores them in src/art/bodies/. Run `npm run bake` after a change to creatures.js, clothes.js, heroes.js or sculpt.js. Names after it bake only those.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);
const { made, pack, parts, fileOf } = await import('../src/art/bodies.js');
const { SPECIES, critter, allParts, pieceFor } = await import('../src/art/creatures.js');
const { HEROES, modelOf } = await import('../src/art/heroes.js');
const { rockBody } = await import('../src/art/rockbody.js');
const { OUTFITS } = await import('../src/art/clothes.js');
const { Clay } = await import('../src/art/sculpt.js');
const { thinned } = await import('../src/art/thin.js');
const only = process.argv.slice(2), out = new URL('../src/art/bodies/', import.meta.url), wanted = (name) => !only.length || only.some((o) => name.includes(o));
mkdirSync(out, { recursive: true }); parts.thin = (g, share = 0.5) => thinned(g, share);
let all = 0;
function keep(name, g) { const bytes = gzipSync(pack({ [name]: g }), { level: 9 }); writeFileSync(new URL(fileOf(name), out), bytes); all += bytes.length; console.log(name.padEnd(18), String(g.index.count / 3).padStart(6), 'triangles', Math.round(bytes.length / 1024), 'KB'); }
const saved = new Set(), save = () => { for (const list of [parts.skins, parts.clothes]) for (const [name, g] of Object.entries(list)) if (!saved.has(name)) { saved.add(name); if (g.index.count) keep(name, g); } };
HEROES.forEach(({ name }, i) => { if (wanted(name)) modelOf(i); for (const wear in OUTFITS) if (wanted(`${name} ${wear}`)) modelOf(i, wear); save(); });
for (const wear in OUTFITS) if (wanted(`Rock ${wear}`)) rockBody(wear); save();
const bones = { hips: { at: [0, 0, 0] }, head: { at: [0, 0, 0] } };
for (const name of allParts()) { if (SPECIES[name]) { for (const wear in OUTFITS) if (wanted(`${name} ${wear}`)) critter(name, { outfit: wear }); save(); } else if (wanted(name)) pieceFor(...name.split(' '), new Clay(bones), [0, 0, 0], 1, '#fff'); }
for (const [name, fine] of Object.entries(made)) if (!saved.has(name)) keep(name, thinned(fine, name.startsWith('Rock') ? 0.32 : 0.5));
console.log(Math.round(all / 1024), 'KB in all');
