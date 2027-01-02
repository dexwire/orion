// What is shown over the picture while one plays.
import * as THREE from 'three';
import { ELEMENTS, MOVES } from '../rules/moves.js';
import { ARMS } from '../rules/arms.js';
import { LOOKS, itemById } from '../rules/goods.js';
import { SLOTS, jobsOf, levelOf } from '../rules/hero.js';
import { learnsFrom } from '../rules/loadout.js';
import { icon, moveIcon, tierMark } from './icons.js';
import { ABILITIES } from '../rules/traits.js';
import { drawMap } from './map.js';
import { FOOTING } from '../rules/sections.js';
import { roleOf } from '../play/people.js';
import { FINDS } from '../rules/finds.js';

// What can be wrong with the hero, and the colour of it
const AILS = { fire: ['Burning', 'fire'], poison: ['Poisoned', 'poison'], ice: ['Chilled', 'ice'], root: ['Held', 'life'], weak: ['Exposed', 'rage'], soft: ['Weakened', 'shadow'], hush: ['Silenced', 'mind'], blood: ['Bleeding', 'blood'] };

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createHud({ input, net, audio }) {
  const $ = (s) => document.querySelector(s), hud = $('#hud'), toasts = $('#toasts'), v = new THREE.Vector3(), rankOf = (f) => { const k = learnsFrom(levelOf(net.hero), f.level); return k > 1 ? 'above' : k <= 0 ? 'nothing' : k < 1 ? 'below' : ''; }; let game = null, panels = null;
  // The deck, after the one in the Dungeon game: a low arch of discs with the bars below. Triggers outside, bumpers inside, both bumpers in the middle, the rest above.
  const DISCS = { s0: [46, 78, 25], s1: [122, 66, 27], s3: [250, 56, 33], s2: [378, 66, 27], attack: [454, 78, 25], s4: [313, 34, 21], s5: [187, 34, 21] };
  // What one learns further up a path looks grander: bigger, with a second ring, then the points of a star. So many diamonds say which step it is.
  const SIZE = [1, 0.94, 1, 1.07, 1.14], star = (n, r, out) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r : out; return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('') + 'Z';
  const frame = (t, r) => (t < 2 ? '' : t === 2 ? `<circle class="rank" r="${r + 4}"/>` : `<path class="rank star" d="${star(t === 3 ? 8 : 16, r + 2, r + (t === 3 ? 8 : 10))}"/>`);
  const gems = (t, r) => Array.from({ length: t }, (_, i) => { const a = ((i - (t - 1) / 2) * 11.5) / (r + 2), x = Math.sin(a) * (r + 2), y = -Math.cos(a) * (r + 2); return `<path class="gem" d="M${x.toFixed(1)} ${(y - 5.4).toFixed(1)}l4.4 5.4l-4.4 5.4l-4.4 -5.4Z"/>`; }).join('');
  const JOIN = 'M150 66C160 60 166 72 175 65S194 60 215 60M285 60L303 57L307 70L322 60L326 72L350 66';
  hud.innerHTML = `<div id="party"></div><div id="corner"><button type="button" class="bare" data-open="map" aria-label="Map"><canvas id="mini" width="260" height="260"></canvas></button><p id="where"></p></div><div id="task"></div>
    <div id="deck"><div id="sneak" hidden></div><div id="buffs"></div><svg viewBox="0 0 500 118" aria-hidden="true"></svg><div id="belt"><button type="button" class="orb potion" data-tap="potion" data-key="potion" aria-label="Use something"><i></i><b></b><kbd></kbd></button>
      <div id="bars"><div class="life hp"><s></s><i></i><em></em><b></b></div><div class="life mp" hidden><i></i><b></b></div><div class="life breath" hidden><i></i></div><div class="life wind" hidden><i></i></div></div>
      <button type="button" class="orb xp" data-open="tree" aria-label="Learn">${icon('start')}<b></b><kbd></kbd></button></div></div>
    <div id="near" hidden></div><div id="plates"></div><div id="numbers"></div><div id="boss" hidden><p></p><div class="life"><s></s><i></i></div></div><div id="big"></div><div id="hurt"></div><div id="fallen" hidden></div><div id="touch"></div>`;
  const vital = document.createElement('div'); vital.id = 'vital'; vital.hidden = true; vital.innerHTML = '<i></i><p role="alert" hidden></p>'; document.body.append(vital); let warned = 0;
  const deck = $('#deck'), arch = deck.querySelector('svg'), plates = $('#plates'), numbers = $('#numbers'), mini = $('#mini'); let beat = 0, shownDeck = '', bigT = 0, discs = [], was = {}, rank = {}, lag = 1, bossLag = 1;
  const life = (sel) => hud.querySelector(sel), bars = (sel, share, text) => { const b = life(sel); b.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, share))})`; if (text !== undefined) { const t = b.querySelector('b'); if (t && t.textContent !== text) t.textContent = text; } };
  /** Touches the page only where something has changed. */
  const set = (key, v, apply) => { if (was[key] !== v) { const old = was[key]; was[key] = v; apply(v, old); } };
  const pulse = (el, name) => { const t = el.querySelector?.('.body') ?? el; t.getAnimations?.().forEach((a) => a.cancel()); t.animate?.(name === 'no' ? [{ translate: '0' }, { translate: '-5px' }, { translate: '5px' }, { translate: '-3px' }, { translate: '0' }] : [{ scale: 1, filter: 'brightness(2.4)' }, { scale: 1.16, filter: 'brightness(2)' }, { scale: 1, filter: 'none' }], name === 'no' ? 220 : 340); };
  /** The buttons and what is on them. */
  function deal() {
    const hero = net.hero, me = game?.me; if (!hero || !me) return; const text = JSON.stringify([hero.slots, input.device, me.weapon, me.base.el]); if (text === shownDeck) return; shownDeck = text; was = {};
    const on = { attack: { pic: icon(ARMS[me.weapon].icon), color: ELEMENTS[me.base.el][0] } };
    hero.slots.forEach((id, i) => { if (id) on[`s${i}`] = { id, pic: moveIcon(id, MOVES.get(id)), color: ELEMENTS[MOVES.get(id).el][0], tier: ABILITIES.get(id)?.tier ?? 1 }; });
    const disc = ([k, [x, y, r0]]) => { const d = on[k], r = Math.round(r0 * SIZE[d?.tier ?? 2]); if (!d) return `<g class="none" transform="translate(${x} ${y})"><circle r="9"/></g>`; const name = input.name(k), w = Math.max(24, 13 + name.length * 6.6), p = r * 1.16; return `<g class="disc" data-key="${k}" style="--c:${d.color}" transform="translate(${x} ${y})"><g class="body"><circle class="glow" r="${r + 10}"/>${d.tier ? frame(d.tier, r) : ''}<circle class="base" r="${r}"/><circle class="shine" r="${r}"/>${d.pic.replace('<svg class="icon"', `<svg class="pic" x="${-p / 2}" y="${-p / 2 - 1}" width="${p}" height="${p}"`)}<circle class="wait" r="${r / 2}" stroke-width="${r}" pathLength="100" transform="rotate(-90) scale(1 -1)"/><circle class="ring" r="${r}"/><circle class="fill" r="${r + 4.5}" pathLength="100" transform="rotate(-90)"/>${d.tier ? gems(d.tier, r) : ''}<text class="secs" y="7"></text><g class="key" transform="translate(0 ${r + 1})"><rect x="${-w / 2}" y="-8.5" width="${w}" height="17" rx="8.5"/><text y="4.2">${esc(name)}</text></g></g></g>`; };
    arch.innerHTML = `<defs><radialGradient id="shine" cy=".8" r=".85"><stop stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${on.s1 && on.s2 && on.s3 ? `<path class="join" d="${JOIN}"/>` : ''}${Object.entries(DISCS).map(disc).join('')}`;
    discs = [...arch.querySelectorAll('.disc')].map((g) => ({ g, k: g.dataset.key, id: on[g.dataset.key].id, m: MOVES.get(on[g.dataset.key].id), wait: g.querySelector('.wait'), fill: g.querySelector('.fill'), secs: g.querySelector('.secs') }));
    life('.potion kbd').textContent = input.name('potion'); life('.xp kbd').textContent = input.name('tree'); touch();
    for (const d of discs) d.touch = $(`#touch [data-hold="${d.k}"]`);
  }
  function touch() {
    const t = $('#touch'), me = game.me, hero = net.hero, b = (key, pic, cls = '', color = '') => `<button type="button" class="${cls}" data-hold="${key}" aria-label="${key}" style="--c:${color || '#dfe6ee'}">${pic}</button>`; if (input.device !== 'touch') { t.innerHTML = ''; return; }
    t.innerHTML = `${b('attack', icon(ARMS[me.weapon].icon), 'big')}${b('jump', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14l7-8 7 8M5 20h14"/></svg>')}${hero.slots.map((id, i) => (id ? b(`s${i}`, moveIcon(id, MOVES.get(id)) + tierMark(id), `rank${ABILITIES.get(id)?.tier ?? 1}`, ELEMENTS[MOVES.get(id).el][0]) : '')).join('')}${me.has('lock') ? b('lock', icon('dex.precision'), 'small') : ''}<nav>${[['bag', 'con.armor', 'Bag'], ['pause', 'cra.gadgets', 'Menu']].map(([k, i, n]) => `<button type="button" data-open="${k}" aria-label="${n}">${icon(i)}</button>`).join('')}</nav>`;
  }
  function drawDeck(me, hero, dt) {
    const most = me.stat('hp'), hp = Math.max(0, me.hp / most); bars('.hp', hp, `${Math.ceil(me.hp)}`); lag = hp > lag ? hp : lag + (hp - lag) * Math.min(1, dt * 3); life('.hp s').style.transform = `scaleX(${lag})`; set('low', hp < 0.3 && hp > 0, (v) => hud.classList.toggle('low', v));
    set('mana', !!me.base.mp, (v) => { life('.mp').hidden = !v; }); if (me.base.mp) bars('.mp', me.mp / me.base.mp, `${Math.floor(me.mp)}`);
    const cost = 30 * (1 - me.stat('dashes')); set('dash', me.has('dash') ? Math.round(cost) : 0, (v) => { life('.breath').hidden = !v; life('.breath').style.setProperty('--part', `${v}%`); }); if (me.has('dash')) { bars('.breath', me.stamina / 100); set('spent', me.stamina < cost, (v) => life('.breath').classList.toggle('spent', v)); }
    set('fly', me.has('fly') && me.wind < 99, (v) => { life('.wind').hidden = !v; }); if (me.has('fly')) bars('.wind', me.wind / 100);
    for (const d of discs) {
      const left = d.id && me.waits[d.id] ? me.wait(d.id) : 0, share = left > 0 ? left / me.waits[d.id] : 0, held = d.k[0] === 's' && me.held?.slot === +d.k[1] ? me.held.power : d.k === 'attack' && me.attackTime >= 0 && me.power1 > 0 ? me.power1 : -1, poor = (!!d.m?.mp && me.mp < d.m.mp) || (d.m?.move === 'dash' && me.stamina < cost) || (d.m?.move === 'fly' && me.wind < 8 && !me.flying);
      set(`${d.k}on`, !!d.id && me.on(d.id), (v) => { d.g.classList.toggle('active', v); d.touch?.classList.toggle('active', v); });
      set(`${d.k}w`, Math.ceil(share * 100), (v) => { d.wait.style.strokeDasharray = `${v} 100`; d.touch?.style.setProperty('--wait', `${v}%`); }); set(`${d.k}t`, left <= 0 ? '' : left < 1 ? left.toFixed(1) : `${Math.ceil(left)}`, (v) => { d.secs.textContent = v; });
      set(`${d.k}c`, left > 0, (v, old) => { d.g.classList.toggle('cooling', v); if (old && !v) pulse(d.g, 'ready'); }); set(`${d.k}p`, poor, (v) => d.g.classList.toggle('poor', v)); set(`${d.k}h`, Math.round(held * 100), (v) => { d.g.classList.toggle('live', v >= 0); d.g.classList.toggle('full', v >= 100); d.fill.style.strokeDasharray = `${Math.max(0, v)} 200`; });
    }
    set('quick', me.item, (v) => { const i = itemById(v); life('.potion i').innerHTML = icon(i.icon); life('.potion').style.setProperty('--o', i.color); life('.potion').title = i.name; }); set('potions', me.count(me.item), (v) => { life('.potion b').textContent = v; life('.potion').classList.toggle('out', !v); }); { const v = levelOf(hero), id = net.heroId; set('level', v, () => { life('.hp em').textContent = `Level ${v}`; }); if (rank.id === id && v > rank.v) ui.toast(`You are level ${v} now.`); rank = { id, v }; } set('xp', hero.xp, (v, old) => { life('.xp b').textContent = v; life('.xp').classList.toggle('has', v > 0); if (old !== undefined && v > old) pulse(life('.xp'), 'ready'); });
    const under = panels.busy(); set('vital', under, (v) => { vital.hidden = !v; warned = 0; }); // one's life stays in sight in every menu, because nothing waits
    if (under) { if (me.hurtT >= 0 && me.hurtT < 0.2) warned = 3; else warned -= dt; set('vitalHp', hp.toFixed(3), (v) => { vital.firstChild.style.transform = `scaleX(${v})`; }); set('vitalLow', hp < 0.3, (v) => vital.classList.toggle('low', v)); set('vitalHit', warned > 0 ? Math.ceil(me.hp) : -1, (v) => { vital.classList.toggle('hit', v >= 0); vital.lastChild.hidden = v < 0; vital.lastChild.textContent = v < 0 ? '' : `You are being hurt. ${v} health left`; }); }
    $('#hurt').style.opacity = me.hp <= 0 ? 0 : Math.max(me.hurtT < 0.5 && me.hurtT >= 0 ? (0.5 - me.hurtT) * 1.5 : 0, hp < 0.3 ? 0.3 + 0.12 * Math.sin(performance.now() / 260) : 0).toFixed(2);
  }
  const keyOf = (e) => e.target.closest('[data-hold]')?.dataset.hold ?? e.target.closest('[data-tap]')?.dataset.tap;
  hud.addEventListener('pointerdown', (e) => { const k = keyOf(e); if (k) { e.preventDefault(); input.trigger(k); e.target.closest('[data-hold], [data-tap]').setPointerCapture(e.pointerId); } });
  for (const kind of ['pointerup', 'pointercancel']) hud.addEventListener(kind, (e) => { const k = keyOf(e); if (k) input.release(k); });
  hud.addEventListener('click', (e) => { const o = e.target.closest('[data-open]'); if (o) panels.open(o.dataset.open);  if (e.target.closest('#near')) game.use(); if (e.target.closest('[data-wake]')) game.wake(); });
  let seen = null, finished = null;
  const flat = (x, y, z) => { v.set(x, y, z).project(game.camera); return v.z < 1 ? [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight] : null; };
  const plate = new Map();
  function drawPlates() {
    const { me, foes, people, folk } = game.place, want = new Map(), locked = game.locked ?? game.soft;
    for (const f of foes.near(me.x, me.z, 30)) if (!f.kindOf.boss && !f.kindOf.big && (f.shown > 0 || f === locked)) want.set(f, { name: f.kindOf.name, sub: f.level, rank: rankOf(f), share: f.hp / f.most, foe: true, up: f.tall + 0.35 + (f.hop ?? 0) });
    for (const o of people.list()) want.set(o, { name: o.name, share: o.hp / (o.most || 1), friend: true, down: o.hp <= 0, up: (o.tall ?? 1.6) + 0.35 }); for (const f of folk.all) if (f.model && Math.hypot(f.x - me.x, f.z - me.z) < (f.role === 'folk' ? 6 : 24)) want.set(f, { name: f.name, sub: roleOf(f), up: (f.tall ?? 1.5) + 0.32 });
    for (const [who, el] of plate) if (!want.has(who)) { el.remove(); plate.delete(who); }
    for (const [who, w] of want) { let el = plate.get(who); if (!el) { el = document.createElement('div'); el.className = `plate ${w.foe ? 'foe' : w.friend ? 'friend' : 'folk'}`; el.innerHTML = `<span></span>${w.share !== undefined ? '<div><i></i></div>' : ''}`; plates.append(el); plate.set(who, el); } const at = flat(who.x, who.y + w.up, who.z); el.hidden = !at; if (!at) continue; const text = w.foe ? `${w.name} <em class="${w.rank}">${w.sub}</em>` : `${esc(w.name)}${w.sub ? ` <em>${w.sub}</em>` : ''}${w.down ? ' <em>needs help</em>' : ''}`; if (el.text !== text) el.firstChild.innerHTML = el.text = text; if (w.share !== undefined) el.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, w.share))})`; el.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) translate(-50%, -100%)`; }
  }
  /** Where the pings are: over the spot, or at the rim of the picture on the side to turn to. */
  const pins = new Map();
  function drawPings() {
    const { me, pings } = game.place, list = pings.list(); for (const [id, el] of pins) if (!list.some((p) => p.id === id)) { el.remove(); pins.delete(id); }
    for (const p of list) {
      let el = pins.get(p.id); if (!el) { el = document.createElement('div'); el.className = 'ping'; el.innerHTML = '<svg viewBox="-11 -29 22 31"><path d="M0 0C-4-8-9-11-9-18A9 9 0 0 1 9-18C9-11 4-8 0 0Z"/><circle cy="-18" r="3.4"/></svg><b></b><span></span>'; plates.append(el); pins.set(p.id, el); }
      const at = pings.toward(p), far = Math.hypot(at.x - me.x, at.z - me.z); v.set(at.x, at.y + 2.4, at.z).applyMatrix4(game.camera.matrixWorldInverse); const back = v.z > -0.1; v.applyMatrix4(game.camera.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -1; }
      const out = back || Math.abs(x) > 0.92 || y > 0.8 || y < -0.5; if (out) { const k = Math.max(Math.abs(x) / 0.92, y > 0 ? y / 0.8 : -y / 0.5); x /= k; y /= k; }
      el.classList.toggle('out', out); el.style.setProperty('--c', p.color); el.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
      const name = p.mine ? '' : p.name, text = `${Math.round(far)} m${at.through ? (p.cave ? ', go in' : ', go out') : ''}`; if (el.children[1].textContent !== name) el.children[1].textContent = name; if (el.children[2].textContent !== text) el.children[2].textContent = text;
    }
  }
  /** The quest giver to go to, over their head or at the rim of the picture on the side to turn to. */
  let guide = null, shownWay = null;
  function drawGuide() {
    const way = shownWay, { me, zone } = game.place, end = way ? null : game.end(), who = zone.under(me) ? null : way ? (way.calls ? way.keeper : way.done >= way.need ? way.lord : null) : end?.calls ? end : null; if (!who) { guide?.remove(); guide = null; return; }
    if (!guide) { guide = document.createElement('div'); guide.className = 'guide'; guide.innerHTML = '<b>!</b><span></span>'; plates.append(guide); } const far = Math.hypot(who.x - me.x, who.z - me.z); v.set(who.x, (who.y ?? zone.height(who.x, who.z)) + (who.tall ?? 1.5) + (far < 24 ? 1.05 : 0.6), who.z).applyMatrix4(game.camera.matrixWorldInverse); const back = v.z > -0.1; v.applyMatrix4(game.camera.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -1; }
    const out = back || Math.abs(x) > 0.9 || y > 0.72 || y < -0.45; if (out) { const k = Math.max(Math.abs(x) / 0.9, y > 0 ? y / 0.72 : -y / 0.45); x /= k; y /= k; } guide.classList.toggle('out', out); guide.style.transform = `translate(${((x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-y * 0.5 + 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    const sign = who === way?.lord ? '☠' : '!'; if (guide.firstChild.textContent !== sign) guide.firstChild.textContent = sign; const text = far < 5 ? '' : `${who.name}, ${Math.round(far)} m`; if (guide.lastChild.textContent !== text) guide.lastChild.textContent = text;
  }
  const ui = {
    game(g, p) { game = g; panels = p; }, busy: () => panels.busy(), roams: () => panels.now() === 'map', shut: () => panels.shut(), role: roleOf,
    show(on) { hud.hidden = !on; if (!on) { vital.hidden = true; was.vital = false; } }, clear() { for (const el of plate.values()) el.remove(); plate.clear(); for (const el of pins.values()) el.remove(); pins.clear(); guide?.remove(); guide = shownWay = null; numbers.replaceChildren(); $('#boss').hidden = true; ui.fallen(false); shownDeck = ''; },
    loaded() { $('#loading').hidden = true; },
    loading(text) { const l = $('#loading'); l.hidden = !text; if (text) { l.querySelector('p').textContent = text; hud.hidden = true; } else hud.hidden = false; },
    arrive(zone, world) { ui.big(world.name, `${zone.town.name}, under ${zone.sky.name}`); $('#where').textContent = ''; seen = null; },
    toast(text) { const last = toasts.lastChild; if (last?.textContent === text) return; const el = document.createElement('p'); el.textContent = text; toasts.append(el); while (toasts.children.length > 4) toasts.firstChild.remove(); setTimeout(() => el.classList.add('out'), 3600); setTimeout(() => el.remove(), 4200); },
    big(text, sub = '') { const b = $('#big'); b.innerHTML = `<h2>${esc(text)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}`; b.className = ''; void b.offsetWidth; b.className = 'on'; bigT = 4; },
    number(at, text, color, big) { if (numbers.children.length > 40) return; const p = flat(at.x + (Math.random() - 0.5) * 0.5, at.y + (at.tall ?? 0) + 0.2, at.z); if (!p) return; const el = document.createElement('span'); el.textContent = text; el.style.cssText = `left:${p[0]}px;top:${p[1]}px;color:${color}`; if (big) el.className = 'crit'; numbers.append(el); el.addEventListener('animationend', () => el.remove()); },
    deny(what) { const c = deck.querySelector(`[data-key="${what}"]`) ?? (what === 'mp' ? hud.querySelector('.mp') : null); if (c) pulse(c, 'no'); if (what === 'dash') pulse(hud.querySelector('.breath'), 'no'); },
    near(n) { const el = $('#near'); el.hidden = !n; if (n) el.innerHTML = `<kbd>${input.name('use')}</kbd><span>${esc(n.text)}${n.more ? `<small>${esc(n.more)}</small>` : ''}</span><i></i>`; }, help(share) { const i = $('#near i'); if (i) i.style.transform = `scaleX(${share})`; },
    gain(d) { if (d.prize) { const g = LOOKS.get(d.prize), el = document.createElement('p'); el.className = 'item'; el.style.setProperty('--rare', '#ffc83c'); el.innerHTML = `<b>${g.name}</b>It is in your wardrobe now`; toasts.append(el); setTimeout(() => el.classList.add('out'), 6500); setTimeout(() => el.remove(), 7200); } const bits = [d.xp && `${d.xp} XP`, d.gold && `${d.gold} gold`].filter(Boolean); if (bits.length) { const el = document.createElement('span'); el.textContent = `+${bits.join(', ')}`; el.className = 'gain'; numbers.append(el); el.addEventListener('animationend', () => el.remove()); } if (d.got) { const i = FINDS[d.got], el = document.createElement('p'); el.className = 'item'; el.style.setProperty('--rare', i.color); el.innerHTML = `<b>${i.name}</b>You have ${net.hero.stock?.[d.got] ?? 1}`; toasts.append(el); while (toasts.children.length > 4) toasts.firstChild.remove(); setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3200); } for (const id of d.finds ?? []) { const i = itemById(id), el = document.createElement('p'); el.className = 'item'; el.style.setProperty('--rare', i.color); el.innerHTML = `<b>${i.name}</b>${i.text}`; toasts.append(el); setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => el.remove(), 6600); } },
    hero() {
      shownDeck = ''; panels.refresh(); const jobs = jobsOf(net.hero), done = jobs.filter((j) => j.have >= j.need).map((j) => j.id);
      for (const j of jobs) if (done.includes(j.id) && finished && !finished.has(j.id)) { ui.toast(`${j.name}: done. Anyone who gives out work pays you.`); audio.ui('ready'); } finished = new Set(done);
    }, talk: (who, line) => panels.open('talk', { who, line }), open: (name, more) => panels.open(name, more), input: (dt) => panels.input(dt), device() { shownDeck = ''; document.body.dataset.device = input.device; ui.near(game?.near?.() ?? null); panels?.refresh(); },
    fallen(on) { const f = $('#fallen'); f.hidden = !on; if (on) { f.innerHTML = `<h2>You are down</h2><p>${net.alone || !game.place.people.list().length ? '' : 'A friend can help you up. Or:'}</p><button type="button" class="main" data-wake data-first>Wake up at the ${game.wakesAt().name}</button><small>You lose a little gold. XP and things stay yours.</small>`; input.free(); } },
    update(dt) {
      if (!game?.place) return; hud.classList.toggle('under', panels.busy()); const { me, zone, foes, people } = game.place, hero = net.hero; deal(); drawDeck(me, hero, dt);
      if (input.pressed('use') && me.fallen && me.fallen.t > 1) game.wake(); if (me.fallen && input.pads.has('A') && me.fallen.t > 1) game.wake();
      const boss = foes.near(me.x, me.z, 40).find((f) => (f.kindOf.boss || f.kindOf.big) && (f.shown > 0 || f.target)), b = $('#boss'); set('boss', boss?.id ?? '', (v) => { b.hidden = !v; if (v) { b.querySelector('p').innerHTML = `${esc(boss.kindOf.name)} <small class="${rankOf(boss)}">${boss.level}</small>`; bossLag = boss.hp / boss.most; } }); if (boss) { const share = Math.max(0, boss.hp / boss.most); bossLag += (share - bossLag) * Math.min(1, dt * 3); b.querySelector('i').style.transform = `scaleX(${share})`; b.querySelector('s').style.transform = `scaleX(${bossLag})`; }
      beat -= dt; if (beat < 0) {
        beat = 0.1; set('buffs', me.buffs.filter((q) => q.name || MOVES.has(q.id)).slice(0, 6).map((q) => `<span style="--c:${(ELEMENTS[q.el ?? MOVES.get(q.id)?.el] ?? ELEMENTS.gold)[0]};--left:${(q.left / q.time).toFixed(2)}">${esc(q.name ?? MOVES.get(q.id).name)}</span>`).join('') + Object.entries(me.ails).map(([k, q]) => `<span style="--c:${ELEMENTS[AILS[k][1]][0]};--left:${Math.min(1, q.left / 3).toFixed(2)}">${AILS[k][0]}</span>`).join(''), (v) => { $('#buffs').innerHTML = v; }); const eyes = me.sneak ? (foes.near(me.x, me.z, 30).some((f) => f.target === me || (!f.mine && f.shown > 0)) ? 'seen' : 'unseen') : ''; set('sneak', eyes, (v) => { const s = $('#sneak'); s.hidden = !v; s.className = v; s.innerHTML = v ? `${icon('dex.stealth')}${v === 'seen' ? 'They see you' : 'Unseen'}` : ''; });
        const near = people.list().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)); set('party', near.slice(0, 6).sort((a, b) => a.name.localeCompare(b.name)).map((o) => `<p class="${o.hp <= 0 ? 'down' : ''}">${esc(o.name)}<i><u style="transform:scaleX(${Math.max(0, o.hp / (o.most || 1)).toFixed(2)})"></u></i></p>`).join('') + (near.length > 6 ? `<p>and ${near.length - 6} more</p>` : ''), (v) => { $('#party').innerHTML = v; });
        const cave = zone.under(me), deepTown = cave && zone.haven(me.x, me.z, me.y + 0.6), here = jobsOf(hero).filter((j) => j.world === game.world.id); const way = game.way(); shownWay = way && { ...way, calls: game.calls(way) }; drawMap(mini, game.place, { giver: way?.keeper, lord: way?.lord, end: game.end(), wide: cave ? 70 : 120, opened: game.place.opened, cleared: (id) => net.row('marks', `${game.world.id}/cleared:${id}`), jobs: here, goal: game.lastOne(cave) ?? game.goal });
        const village = !cave && zone.haven(me.x, me.z) ? (Math.hypot(me.x, me.z) < 46 ? zone.town : [...zone.villages, ...zone.places].reduce((p, q) => (Math.hypot(q.x - me.x, q.z - me.z) < Math.hypot(p.x - me.x, p.z - me.z) ? q : p))) : null, isle = cave ? null : zone.isles.find((q) => me.y > q.top - 8 && Math.hypot(me.x - q.x, me.z - q.z) < 32), wild = village || cave ? null : zone.places.find((p) => p.hold && Math.hypot(me.x - p.x, me.z - p.z) < 20)?.name ?? (zone.arena?.holds(me, 6) ? zone.arena.name : zone.regionAt(me.x, me.z)), name = (cave && (cave.town && !deepTown ? `${cave.name} caverns` : cave.name)) ?? isle?.name ?? village?.name ?? wild ?? 'The green fields', much = zone.levelAt(me.x, me.z, me.y + 0.6), level = village || isle || deepTown ? '' : `Level ${much}`;
        set('where', `${esc(name)}${level ? `<small>${level}</small>` : ''}`, (v) => { $('#where').innerHTML = v; }); if (name !== seen) { if (seen !== null && (bigT <= 0 || cave) && name !== 'The green fields') ui.big(name, level && `Foes of level ${much}`); seen = name; game.deed('place', 1, name); }
        const shut = cave?.gate && !deepTown ? `<b>The boss area is ${cave.toGo ? 'sealed' : 'open'}</b><span>${cave.toGo ? `${cave.toGo} more foe${cave.toGo > 1 ? 's' : ''} to beat${cave.toGo > 4 ? '' : '. Red blades on the map'}` : 'The others can stay where they are'}</span>` : '';
        const path = way ? `<b>${way.ready ? 'The way on is for sale' : esc(way.name)}</b><span>${way.ready ? `See ${esc(way.keeper.name)}. It costs ${way.price} gold` : `${way.done} of ${way.need} quests done${here.some((j) => j.section === way.land) || way.done ? '' : `. ${esc(way.keeper.name)} has them`}. ${way.boss ? 'Boss beaten' : `Boss: ${esc(way.lord?.name ?? 'still stands')}`}`}</span>` : ''; const firm = Math.round(FOOTING * 100 * game.place.footing_), ground = firm && !village ? `<span class="firm">You know this land: ${firm}% stronger</span>` : '';
        set('task', path + ground + shut + (here.length ? here.slice().sort((a, b) => (b.have >= b.need) - (a.have >= a.need)).map((t) => `<b>${esc(t.name)}</b><span>${t.have >= t.need ? 'Done. Get your reward' : `${Math.floor(t.have)} of ${t.need}`}</span>`).join('') : hero.xp >= 1 && !hero.owned.length ? `<b>You have ${hero.xp} XP to spend</b><span><kbd>${input.name('tree')}</kbd> Learn something</span>` : ''), (v) => { $('#task').innerHTML = v; });
      }
      drawPlates(); drawPings(); drawGuide(); if (bigT > 0 && (bigT -= dt) <= 0) $('#big').className = '';
    },
  };
  input.onDevice = () => ui.device(); document.body.dataset.device = input.device; return ui;
}
export { SLOTS };
