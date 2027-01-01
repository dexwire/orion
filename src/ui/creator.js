// Makes a hero, or changes how one looks.
import { COLORS, CREATURES, EYES, PARTS, SIZE_NAMES, WINGS, creatureById, wholeLook } from '../art/character.js';
import { personName } from '../world/names.js';
import { UNDYED } from '../rules/goods.js';
import { esc } from './hud.js';
import { icon } from './icons.js';

const FACES = { human: 'Human', elf: 'Elf', dwarf: 'Dwarf', gnome: 'Gnome', goblin: 'Goblin', orc: 'Orc', troll: 'Trollkin', devilkin: 'Tiefling', kobold: 'Lizardfolk', dragonkin: 'Dragonborn', lizard: 'Crocfolk', frog: 'Frogfolk', cat: 'Catfolk', wolf: 'Wolffolk', fox: 'Foxfolk', rabbit: 'Rabbitfolk', mouse: 'Mousefolk', bear: 'Bearfolk', bull: 'Minotaur', goat: 'Goatfolk', owl: 'Owlfolk', raven: 'Ravenfolk', mushroom: 'Mushroomfolk', golem: 'Construct' };
export const faceOf = (kind) => icon(`r.${FACES[kind] ?? 'custom'}`);

const SACK = { outfit: 'sack', cloth: UNDYED };
const title = (s) => s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
const pick = (l) => l[Math.floor(Math.random() * l.length)];
export function randomLook(kind) {
  const c = kind ? creatureById(kind) : pick(CREATURES), look = { kind: c.id, skin: Math.random() < 0.75 ? pick(c.tones) : pick(COLORS), cloth: pick(COLORS), hairColor: pick(COLORS), eye: Math.random() < 0.5 ? pick(EYES) : null, size: 1 + Math.floor(Math.random() * 3), weapon: 4, stage: 0 };
  for (const part of Object.keys(PARTS)) look[part] = Math.random() < 0.5 && !c.own.includes(part) ? pick(PARTS[part]) : c.usual[part]; if (look.beard !== 'none' && Math.random() < 0.6) look.beard = c.usual.beard; return wholeLook(look);
}
/** done(look, name) is called at the end, or done(null) when they go back. known: only the look of someone who exists. */
export function creator({ look, name = '', wings = false, known = false, input, focus, audio, stage, done, fail }) {
  let l = wholeLook({ ...(look ?? randomLook()), ...(known ? {} : SACK) }), tab = 'kind', called = name; const box = document.createElement('section'); box.className = 'panel maker'; document.querySelector('#screens').append(box);
  const tabs = [['kind', 'Creature'], ['colors', 'Colours'], ['parts', 'Parts'], ['body', 'Size'], ...(wings ? [['wings', 'Wings']] : [])];
  const swatches = (key, list, extra = []) => `<div class="swatches">${[...new Set([...extra, ...list])].map((c) => `<button type="button" data-set="${key}" data-v="${c ?? ''}" class="${(l[key] ?? '') === (c ?? '') ? 'on' : ''}" style="--c:${c ?? '#0000'}" aria-label="${c ?? 'Usual'}">${c ? '' : 'Usual'}</button>`).join('')}<label class="any" title="Any colour" style="--c:${l[key] ?? '#888888'}"><input type="color" data-key="${key}" value="${l[key] ?? '#888888'}" aria-label="Any colour">＋</label></div>`;
  const choice = (key, list, names = title) => `<div class="options">${list.map((v, i) => { const value = Array.isArray(list) && typeof v === 'number' ? v : v; return `<button type="button" data-set="${key}" data-v="${value}" class="${String(l[key]) === String(value) ? 'on' : ''}">${names(v, i)}</button>`; }).join('')}</div>`;
  const pages = {
    kind: () => `<div class="faces">${CREATURES.map((c) => `<button type="button" data-kind="${c.id}" class="${c.id === l.kind ? 'on' : ''}" style="--c:${c.tones[0]}">${faceOf(c.id)}<b>${c.name}</b></button>`).join('')}</div><p class="lead">How you look changes nothing about what you can do.</p>`,
    colors: () => { const c = creatureById(l.kind); return `<h4>${['raven', 'owl'].includes(l.kind) ? 'Feathers' : ['lizard', 'kobold', 'dragonkin'].includes(l.kind) ? 'Scales' : l.kind === 'golem' ? 'Stone' : c.own.length || !['human', 'elf', 'dwarf', 'orc', 'troll', 'devilkin'].includes(l.kind) ? 'Skin or fur' : 'Skin'}</h4>${swatches('skin', COLORS, c.tones)}<h4>${c.cap ? 'Cap' : 'Hair and beard'}</h4>${swatches('hairColor', COLORS)}<h4>Eyes</h4>${swatches('eye', EYES, [null])}<p class="lead">${known ? 'Clothes, dyes and hats are in your wardrobe, in the bag.' : 'Everyone starts in an old sack. Gold buys better clothes in town.'}</p>`; },
    parts: () => { const c = creatureById(l.kind); return Object.keys(PARTS).filter((p) => !c.own.includes(p)).map((p) => `<h4>${title(p)}</h4>${choice(p, PARTS[p])}`).join('') + (c.own.length ? `<p class="lead">A ${c.name.toLowerCase()} keeps its own ${c.own.join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>` : ''); },
    body: () => `<h4>Size</h4><div class="sizes">${[0, 1, 2, 3, 4].map((i) => `<button type="button" data-set="size" data-v="${i}" class="${l.size === i ? 'on' : ''}"><span style="font-size:${1.1 + i * 0.32}rem">${faceOf(l.kind)}</span>${SIZE_NAMES[i]}</button>`).join('')}</div>${known ? '' : '<p class="lead">You start with your bare hands. Weapons are something you learn.</p>'}`,
    wings: () => `<h4>Shape</h4>${choice('wings', WINGS)}<h4>Colour</h4>${swatches('wingColor', COLORS, [null])}`,
  };
  const draw = () => { const here = document.activeElement, key = here && box.contains(here) ? (here.dataset.kind ? `[data-kind="${here.dataset.kind}"]` : here.dataset.set ? `[data-set="${here.dataset.set}"][data-v="${here.dataset.v}"]` : here.dataset.tab ? `[data-tab="${here.dataset.tab}"]` : here.dataset.do ? `[data-do="${here.dataset.do}"]` : null) : null, top = box.querySelector('.scroll')?.scrollTop ?? 0; box.innerHTML = `<header><h2>${known ? esc(name) : 'Who are you?'}</h2><button type="button" data-do="random" class="quiet dice">${icon('k.roll')}Surprise me</button></header><nav class="sides">${tabs.map(([id, n]) => `<button type="button" data-tab="${id}" class="${id === tab ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="scroll body">${pages[tab]()}</div><footer>${known ? '' : `<input name="name" maxlength="18" placeholder="Name of your hero" aria-label="Name of your hero" autocomplete="off" value="${esc(called)}">`}<button type="button" data-do="back" class="quiet">Back</button><button type="button" data-do="done" class="main">${known ? 'Keep this look' : 'Begin'}</button></footer>`; box.querySelector('.scroll').scrollTop = top; if (key) box.querySelector(key)?.focus({ preventScroll: true }); show?.(l); };
  const show = stage ? (x) => stage.show(x) : null; let over = false;
  const end = (...a) => { if (over) return; over = true; box.remove(); done(...a); };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; audio.ui('tick');
    if (d.tab) tab = d.tab; if (d.kind) { const c = creatureById(d.kind), same = creatureById(l.kind); l = wholeLook({ ...l, kind: d.kind, skin: same.tones.includes(l.skin) ? c.tones[0] : l.skin, ...Object.fromEntries(Object.keys(PARTS).map((p) => [p, l[p] === same.usual[p] ? c.usual[p] : l[p]])) }); }
    if (d.set) l = wholeLook({ ...l, [d.set]: d.v === '' ? null : d.set === 'size' ? Number(d.v) : d.v }); if (d.do === 'random') { l = wholeLook({ ...randomLook(), ...(known ? { outfit: l.outfit, cloth: l.cloth, weapon: l.weapon, stage: l.stage, gem: l.gem, wings: l.wings, wingColor: l.wingColor, hat: l.hat, face: l.face, neck: l.neck } : SACK) }); if (!known) called ||= personName(Math.random); }
    if (d.do === 'back') return end(null); if (d.do === 'done') { if (known) return end(l); if (called.trim().length < 2) { called = personName(Math.random); } Promise.resolve(done(l, called.trim())).then((ok) => { if (ok !== false) { over = true; box.remove(); } }); return; } draw();
  });
  box.addEventListener('input', (e) => { if (e.target.name === 'name') called = e.target.value; if (e.target.type === 'color') { l = wholeLook({ ...l, [e.target.dataset.key]: e.target.value }); e.target.parentElement.style.setProperty('--c', e.target.value); show?.(l); } });
  draw(); if (input.device !== 'touch') (box.querySelector('.faces .on') ?? box.querySelector('button')).focus({ preventScroll: true }); const turnBox = (e) => { if (e.buttons && !box.contains(e.target)) stage?.turn(e.movementX * 0.011); }; addEventListener('pointermove', turnBox);
  return { box, input(dt) { focus.update(dt, { back: () => end(null), tab: (n) => { tab = tabs[(tabs.findIndex(([id]) => id === tab) + n + tabs.length) % tabs.length][0]; audio.ui('tick'); draw(); focus.first(box.querySelector('.body')); } }); if (stage && Math.abs(input.look.x) > 0.001 && input.device === 'gamepad') stage.turn(-input.look.x); if (input.pressed('pause') && !focus.typing()) end(null); } };
}
