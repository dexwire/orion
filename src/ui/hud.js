// What is shown over the picture while one plays.
import * as THREE from 'three';
import { ELEMENTS, MOVES } from '../rules/moves.js';
import { RARE, SLOTS, itemLines, levelOf } from '../rules/hero.js';
import { icon } from './icons.js';
import { drawMap } from './map.js';
import { ROLES } from '../play/people.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const pathIcon = (id) => icon(id === 'dive' ? 'mag.storm' : id.split('.').slice(0, 2).join('.'));

export function createHud({ input, net, audio }) {
  const $ = (s) => document.querySelector(s), hud = $('#hud'), toasts = $('#toasts'), v = new THREE.Vector3(); let game = null, panels = null;
  hud.innerHTML = `<div id="vitals"><button type="button" class="bare" id="xp" data-open="tree"></button><div class="bar hp"><i></i><b></b></div><div class="bar mp" hidden><i></i><b></b></div><div class="thin breath" hidden><i></i></div><div class="thin wind" hidden><i></i></div><div id="buffs"></div></div>
    <div id="corner"><canvas id="mini" width="220" height="220"></canvas><p id="where"></p></div><div id="deck"></div><div id="near" hidden></div><div id="plates"></div><div id="numbers"></div><div id="boss" hidden><p></p><div class="bar"><i></i></div></div><div id="big"></div><div id="fallen" hidden></div><div id="task"></div><div id="touch"></div>`;
  const deck = $('#deck'), plates = $('#plates'), numbers = $('#numbers'), spare = [], mini = $('#mini'); let beat = 0, denied = {}, shownDeck = '', hint = null, bigT = 0;
  const bars = (sel, share, text) => { const b = hud.querySelector(sel); b.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, share))})`; if (text !== undefined) { const t = b.querySelector('b'); if (t && t.textContent !== text) t.textContent = text; } };
  /** The buttons and what is on them. */
  function deal() {
    const hero = net.hero, me = game?.me; if (!hero || !me) return; const text = JSON.stringify([hero.slots, hero.tech, input.device, me.weapon, me.potions, me.has('dash'), me.has('lock')]); if (text === shownDeck) return; shownDeck = text;
    const cell = (key, pic, name, more = '') => `<div class="cell ${more}" data-key="${key}">${pic}<u></u>${more === 'empty' ? '' : `<kbd>${esc(input.name(key))}</kbd>`}<small>${esc(name)}</small></div>`;
    deck.innerHTML = cell('attack', icon(me.weapon < 2 ? 'wpn.melee' : 'wpn.ranged'), 'Attack', 'main') + hero.slots.map((id, i) => (id ? `<div class="cell" data-key="s${i}" style="--el:${ELEMENTS[MOVES.get(id).el][0]}">${pathIcon(id)}<u></u><kbd>${input.name(`s${i}`)}</kbd><small>${esc(MOVES.get(id).name)}</small></div>` : i < Math.max(1, hero.slots.filter(Boolean).length + 1) ? cell(`s${i}`, '', '', 'empty') : '')).join('') + (me.has('dash') ? cell('dash', icon('dex.mobility'), 'Dash') : '') + cell('potion', icon('cra.alchemy'), `${me.potions} left`, 'potion');
    if (input.device === 'touch') touch();
  }
  function touch() {
    const t = $('#touch'), me = game.me, hero = net.hero, b = (key, pic, cls = '') => `<button type="button" class="${cls}" data-hold="${key}" aria-label="${key}">${pic}</button>`;
    t.innerHTML = `${b('attack', icon(me.weapon < 2 ? 'wpn.melee' : 'wpn.ranged'), 'big')}${b('jump', icon('dex.mobility'))}${me.has('dash') ? b('dash', icon('quick')) : ''}${hero.slots.map((id, i) => (id ? b(`s${i}`, pathIcon(id), `s s${i}`) : '')).join('')}${me.has('lock') ? b('lock', icon('dex.precision'), 'small') : ''}${b('potion', icon('cra.alchemy'), 'small')}<nav>${[['tree', 'Learn'], ['bag', 'Bag'], ['map', 'Map'], ['pause', 'Menu']].map(([k, n]) => `<button type="button" data-open="${k}">${n}</button>`).join('')}</nav>`;
  }
  hud.addEventListener('pointerdown', (e) => { const k = e.target.closest('[data-hold]')?.dataset.hold; if (k) { e.preventDefault(); input.trigger(k); e.target.closest('[data-hold]').setPointerCapture(e.pointerId); } });
  for (const kind of ['pointerup', 'pointercancel']) hud.addEventListener(kind, (e) => { const k = e.target.closest('[data-hold]')?.dataset.hold; if (k) input.release(k); });
  hud.addEventListener('click', (e) => { const o = e.target.closest('[data-open]'); if (o) panels.open(o.dataset.open); if (e.target.closest('#near')) game.use(); if (e.target.closest('[data-wake]')) game.wake(); });
  const flat = (x, y, z) => { v.set(x, y, z).project(game.camera); return v.z < 1 ? [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight] : null; };
  const plate = new Map();
  function drawPlates() {
    const { me, foes, people, folk } = game.place, want = new Map(), locked = game.locked;
    for (const f of foes.near(me.x, me.z, 30)) if (!f.kindOf.boss && (f.shown > 0 || f === locked)) want.set(f, { name: f.kindOf.name, sub: f.level, share: f.hp / f.most, foe: true, up: f.tall + 0.35 + (f.hop ?? 0) });
    for (const o of people.list()) want.set(o, { name: o.name, share: o.hp / (o.most || 1), friend: true, down: o.hp <= 0, up: (o.tall ?? 1.6) + 0.35 }); for (const f of folk.all) if (f.model && Math.hypot(f.x - me.x, f.z - me.z) < (f.role === 'folk' ? 6 : 24)) want.set(f, { name: f.name, sub: ROLES[f.role], up: (f.tall ?? 1.5) + 0.32 });
    for (const [who, el] of plate) if (!want.has(who)) { el.remove(); plate.delete(who); }
    for (const [who, w] of want) { let el = plate.get(who); if (!el) { el = document.createElement('div'); el.className = `plate ${w.foe ? 'foe' : w.friend ? 'friend' : 'folk'}`; el.innerHTML = `<span></span>${w.share !== undefined ? '<div><i></i></div>' : ''}`; plates.append(el); plate.set(who, el); } const at = flat(who.x, who.y + w.up, who.z); el.hidden = !at; if (!at) continue; const text = w.foe ? `${w.name} <em>${w.sub}</em>` : `${esc(w.name)}${w.sub ? ` <em>${w.sub}</em>` : ''}${w.down ? ' <em>needs help</em>' : ''}`; if (el.text !== text) el.firstChild.innerHTML = el.text = text; if (w.share !== undefined) el.querySelector('i').style.transform = `scaleX(${Math.max(0, Math.min(1, w.share))})`; el.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) translate(-50%, -100%)`; }
  }
  const ui = {
    game(g, p) { game = g; panels = p; }, busy: () => panels.busy() || !!hint, role: (r) => ROLES[r] ?? '',
    show(on) { hud.hidden = !on; }, clear() { for (const el of plate.values()) el.remove(); plate.clear(); numbers.replaceChildren(); spare.length = 0; $('#boss').hidden = true; ui.fallen(false); shownDeck = ''; },
    loading(text) { const l = $('#loading'); l.hidden = !text; if (text) { l.querySelector('p').textContent = text; hud.hidden = true; } else hud.hidden = false; },
    arrive(zone, world) { ui.big(zone.kind === 'land' ? world.name : zone.name, zone.kind === 'land' ? `The town of ${zone.town.name}` : `Foes of level ${zone.level}`); $('#where').textContent = ''; },
    toast(text) { const last = toasts.lastChild; if (last?.textContent === text) return; const el = document.createElement('p'); el.textContent = text; toasts.append(el); while (toasts.children.length > 4) toasts.firstChild.remove(); setTimeout(() => el.classList.add('out'), 3600); setTimeout(() => el.remove(), 4200); },
    big(text, sub = '') { const b = $('#big'); b.innerHTML = `<h2>${esc(text)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}`; b.className = ''; void b.offsetWidth; b.className = 'on'; bigT = 4; },
    number(at, text, color, big) { if (numbers.children.length > 40) return; const p = flat(at.x + (Math.random() - 0.5) * 0.5, at.y + (at.tall ?? 0) + 0.2, at.z); if (!p) return; const el = document.createElement('span'); el.textContent = text; el.style.cssText = `left:${p[0]}px;top:${p[1]}px;color:${color}`; if (big) el.className = 'crit'; numbers.append(el); el.addEventListener('animationend', () => el.remove()); },
    deny(what) { const c = deck.querySelector(`[data-key="${what}"]`) ?? (what === 'mp' ? hud.querySelector('.mp') : null); if (c) { c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); } },
    near(n) { const el = $('#near'); el.hidden = !n; if (n) el.innerHTML = `<kbd>${input.name('use')}</kbd><span>${esc(n.text)}${n.more ? `<small>${esc(n.more)}</small>` : ''}</span><i></i>`; }, help(share) { const i = $('#near i'); if (i) i.style.transform = `scaleX(${share})`; },
    gain(d) { const bits = [d.xp && `${d.xp} XP`, d.gold && `${d.gold} gold`].filter(Boolean); if (bits.length) { const el = document.createElement('span'); el.textContent = `+${bits.join(', ')}`; el.className = 'gain'; numbers.append(el); el.addEventListener('animationend', () => el.remove()); } if (d.item) { const el = document.createElement('p'); el.className = 'item'; el.style.setProperty('--rare', RARE[d.item.rare][1]); el.innerHTML = `<b>${esc(d.item.name)}</b>${itemLines(d.item).map(esc).join('<br>')}`; toasts.append(el); setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => el.remove(), 6600); } },
    hero() { shownDeck = ''; panels.refresh(); }, talk: (who, line) => panels.open('talk', { who, line }), open: (name, more) => panels.open(name, more), input: (dt) => panels.input(dt), device() { shownDeck = ''; document.body.dataset.device = input.device; ui.near(game?.near?.() ?? null); panels?.refresh(); },
    fallen(on) { const f = $('#fallen'); f.hidden = !on; if (on) { f.innerHTML = `<h2>You are down</h2><p>${net.alone || !game.place.people.list().length ? '' : 'A friend can help you up. Or:'}</p><button type="button" class="main" data-wake data-first>Wake up at the ${game.place.zone.kind === 'cave' ? 'entrance' : 'town'}</button><small>You lose a little gold. XP and things stay yours.</small>`; input.free(); } },
    update(dt, time) {
      if (!game?.place) return; hud.classList.toggle('under', panels.busy()); const { me, zone, foes } = game.place, hero = net.hero; deal(); const most = me.stat('hp'); bars('.hp', me.hp / most, `${Math.ceil(me.hp)} / ${Math.round(most)}`); hud.querySelector('.mp').hidden = !me.base.mp; if (me.base.mp) bars('.mp', me.mp / me.base.mp, `${Math.floor(me.mp)} / ${me.base.mp}`);
      const breath = hud.querySelector('.breath'); breath.hidden = !me.has('dash') || me.stamina >= TUNE_FULL; if (!breath.hidden) bars('.breath', me.stamina / 100); const wind = hud.querySelector('.wind'); wind.hidden = !me.has('fly') || me.wind >= TUNE_FULL; if (!wind.hidden) bars('.wind', me.wind / 100);
      for (const c of deck.children) { const k = c.dataset.key, id = k[0] === 's' ? hero.slots[+k[1]] : null, w = k === 's4' && !me.grounded && me.has('dive') && !id ? 'dive' : id, share = w && me.waits[w] ? me.wait(w) / me.waits[w] : 0, m = id && MOVES.get(id); c.style.setProperty('--wait', share.toFixed(3)); c.classList.toggle('poor', !!m?.mp && me.mp < m.mp); c.classList.toggle('held', me.held?.slot === +k[1]); const u = c.children[1]; const left = share > 0 ? Math.ceil(me.wait(w)) : ''; if (u && u.textContent !== String(left)) u.textContent = left; if (k === 'dash') c.classList.toggle('poor', me.stamina < 30); if (k === 'potion') c.classList.toggle('poor', !me.potions); }
      if (input.pressed('use') && me.fallen && me.fallen.t > 1) game.wake(); if (me.fallen && input.pads.has('A') && me.fallen.t > 1) game.wake();
      beat -= dt; if (beat < 0) {
        beat = 0.1; const xp = $('#xp'), text = `<b>${esc(hero.name)}</b> <span>Level ${levelOf(hero)}</span><em class="${hero.xp > 0 ? 'has' : ''}">${hero.xp} XP</em><span>${hero.gold} gold</span>`; if (xp.text !== text) xp.innerHTML = xp.text = text; $('#buffs').innerHTML = me.buffs.filter((b) => b.name || MOVES.has(b.id)).slice(0, 6).map((b) => `<span style="--el:${(ELEMENTS[b.el ?? MOVES.get(b.id)?.el] ?? ELEMENTS.gold)[0]};--left:${(b.left / b.time).toFixed(2)}">${esc(b.name ?? MOVES.get(b.id).name)}</span>`).join('') + Object.keys(me.ails).map((k) => `<span class="bad">${{ fire: 'Burning', poison: 'Poisoned', ice: 'Chilled' }[k]}</span>`).join('');
        drawMap(mini, game.place, { wide: zone.kind === 'cave' ? 70 : 110, opened: game.place.opened, cleared: (id) => net.row('marks', `${game.world.id}/cleared:${id}`), bounty: hero.bounty }); const near = zone.kind === 'land' ? zone.haven(me.x, me.z) ? (Math.hypot(me.x - zone.town.x, me.z - zone.town.z) < 46 ? zone.town.name : zone.villages.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0].name) : `${{ meadow: 'Meadow', forest: 'Forest', swamp: 'Swamp', snow: 'Snowfields', desert: 'Desert', canyon: 'Canyon', volcano: 'Ashlands' }[zone.biomeAt(me.x, me.z)] ?? ''}, level ${Math.round(zone.levelAt(me.x, me.z))}` : zone.name; const wh = $('#where'); if (wh.textContent !== near) wh.textContent = near;
        const boss = foes.near(me.x, me.z, 40).find((f) => f.kindOf.boss && (f.shown > 0 || f.target)), b = $('#boss'); b.hidden = !boss; if (boss) { b.querySelector('p').textContent = boss.kindOf.name; b.querySelector('i').style.transform = `scaleX(${boss.hp / boss.most})`; } const t = hero.bounty, task = t && t.world === game.world.id ? `${esc(t.name)}<b>${t.have} of ${t.need}</b>${t.have >= t.need ? '<small>Go back for your reward</small>' : ''}` : hero.xp >= 3 && !hero.tech.length && !hero.owned.length ? `You have ${hero.xp} XP to spend<small>Press ${input.name('tree')} to learn something</small>` : ''; const tk = $('#task'); if (tk.text !== task) tk.innerHTML = tk.text = task;
      }
      drawPlates(); if (bigT > 0 && (bigT -= dt) <= 0) $('#big').className = '';
    },
  };
  const TUNE_FULL = 99.5; input.onDevice = () => ui.device(); document.body.dataset.device = input.device; return ui;
}
export { SLOTS };
