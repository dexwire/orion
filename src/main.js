// The title, signing in, choosing a hero and a world, and then the game.
import { createGame } from './play/game.js';
import { Input } from './play/input.js';
import { createAudio } from './play/audio.js';
import { createSession } from './net/session.js';
import { createLocal } from './net/local.js';
import * as mail from './net/mail.js';
import { levelOf, sizedLook } from './rules/hero.js';
import { creatureById } from './art/character.js';
import { createHud, esc } from './ui/hud.js';
import { createFocus } from './ui/focus.js';
import { createStage } from './ui/stage.js';
import { createPanels } from './ui/panels.js';
import { creator, faceOf, randomLook } from './ui/creator.js';
import { worldName } from './world/names.js';

const store = { get(key, other) { try { return JSON.parse(localStorage.getItem(key)) ?? other; } catch { return other; } }, set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } } };
const coarse = matchMedia('(pointer: coarse)').matches, settings = { sound: 0.8, music: 0.5, look: 1, detail: coarse ? 'low' : 'high', invert: false, shake: true, rumble: true, adapt: true, ...store.get('orion.settings', {}) };
settings.save = () => { const { save, ...rest } = settings; store.set('orion.settings', rest); };
const canvas = document.querySelector('#view'), screens = document.querySelector('#screens'), input = new Input(canvas), audio = createAudio(settings), net = createSession();
input.invert = settings.invert; input.speed = settings.look;
const ui = createHud({ input, net, audio }), game = createGame({ canvas, input, audio, net, ui, settings }), focus = createFocus(input, audio), stage = createStage(game.renderer);
const panels = createPanels({ input, net, audio, game, focus, stage, settings, ui, quit: () => leave() }); ui.game(game, panels); ui.show(false);

// ---------------------------------------------------------------- Screens outside of the game
const box = document.createElement('section'); box.className = 'panel outside'; screens.prepend(box);
let page = 'title', making = null, busy = '', wrong = '', tried = '', playing = false;
const button = (act, label, cls = '', data = '') => `<button type="button" class="${cls}" data-go="${act}" ${data}>${label}</button>`;

const pages = {
  title: () => { const signed = mail.known(), name = signed && store.get('orion.account', null)?.name; return `<div class="title"><h1>Orion <span>Online</span><small>by Dexwire Games</small></h1><nav class="menu-list">${signed ? button('online', name ? `Play as ${esc(name)}` : 'Play with friends', '', 'data-first') : button('to', 'Play with friends', '', 'data-id="sign" data-first')}${button('alone', 'Play alone')}${signed ? button('out', 'Use another email') : ''}</nav></div><footer class="keys-help">${input.device === 'touch' ? '' : input.device === 'gamepad' ? '<span><kbd>Left stick</kbd>Move</span><span><kbd>A</kbd>Pick</span>' : '<span><kbd>↑ ↓</kbd>Move</span><span><kbd>Enter</kbd>Pick</span><span>Best with a controller</span>'}</footer>`; },
  sign: () => `<div class="title"><h2>Play with friends</h2><p class="lead">Orion Online signs you in by email. Type your address on the next page and open the link you get. There is no password. Other players never see your email.</p><nav>${button('mail', 'Sign in with email', 'main', 'data-first')}${button('to', 'Back', 'quiet', 'data-id="title"')}</nav></div>`,
  name: () => `<div class="title"><h2>Pick a player name</h2><form data-form="signup"><div class="row"><input name="name" maxlength="16" value="${esc(tried)}" placeholder="Player name" aria-label="Player name" autocomplete="off" data-first><button class="main">Take it</button></div><p class="note">Friends find you by this name.</p></form>${button('out', 'Use another email', 'quiet')}</div>`,
  heroes: () => { const all = net.heroes(); return `<header><h2>Your heroes</h2></header><div class="scroll">${all.map((h) => `<button type="button" class="hero ${h.id === net.heroId ? 'on' : ''}" data-go="hero" data-id="${h.id}" style="--c:${h.hero.look.cloth}">${faceOf(h.hero.look.kind)}<span><b>${esc(h.name)}</b><small>Level ${levelOf(h.hero)} ${creatureById(h.hero.look.kind).name.toLowerCase()}, ${h.hero.kills} foes beaten</small></span></button>`).join('') || '<p class="lead">Nobody yet. Make your first hero.</p>'}</div><footer>${net.heroId ? button('to', 'Play', 'main', 'data-id="worlds" data-first') : ''}${all.length < 6 ? button('make', 'New hero', net.heroId ? '' : 'main') : ''}${net.heroId ? button('drop', 'Delete', 'quiet') : ''}${button('out', net.alone ? 'Back' : 'Sign out', 'quiet')}</footer>`; },
  worlds: () => `<header><h2>Where to?</h2></header><div class="scroll">${panels.worldList(null)}${net.alone ? '' : `<h4>Friends</h4>${panels.friendList()}`}</div><footer>${button('to', 'Back to heroes', 'quiet', 'data-id="heroes"')}</footer>`,
};
function show(name = page) {
  const same = name === page && box.innerHTML; page = name; if (playing || making) return; const here = document.activeElement, typing = same && box.contains(here) && here.matches('input:not([type=button])'); if (typing) return; const top = box.querySelector('.scroll')?.scrollTop ?? 0;
  box.hidden = false; box.dataset.page = name; box.innerHTML = pages[name]() + (busy ? `<p class="busy">${esc(busy)}</p>` : '') + (wrong ? `<p class="wrong" role="alert">${esc(wrong)}</p>` : ''); box.inert = !!busy; if (same && box.querySelector('.scroll')) box.querySelector('.scroll').scrollTop = top; focus.first(box);
  stage.side = name === 'title' ? 0.22 : 0.2; stage.start(...game.size); const h = name === 'heroes' || name === 'worlds' ? net.hero : null; if (h) stage.show(sizedLook(h), true); else if (name === 'title' && !same) stage.show(randomLook());
}
/** Runs something that takes a while, and shows what goes wrong with it. */
async function during(text, work) { if (busy) return; busy = text; wrong = ''; if (box.contains(document.activeElement)) document.activeElement.blur(); show(); try { await work(); } catch (e) { console.warn(e); wrong = e.message || 'That did not work. Try again.'; audio.ui('poor'); } finally { busy = ''; if (!playing) show(); } }
const go = {
  to: (d) => { wrong = ''; show(d.id); },
  alone: () => during('One moment', async () => { net.use(createLocal(localStorage)); if (!net.account) await net.act('signup', { name: 'Traveller' }); await net.act('hello'); home(); }),
  online: () => during('Finding your worlds', arrive),
  mail: () => during('One moment', () => mail.ask()),
  hero: (d) => { if (net.heroId === d.id) return show('worlds'); net.heroId = d.id; store.set(`orion.hero.${net.alone}`, d.id); show(); box.querySelector(`[data-id="${d.id}"]`)?.focus(); }, make: () => make(),
  drop: (d, b) => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Really delete?'; b.classList.add('warn'); return; } during('Saying goodbye', async () => { const id = net.heroId; await net.act('dropHero', { id }); net.heroId = net.heroes().find((h) => h.id !== id)?.id ?? null; stage.hide(); }); },
  out: () => during('One moment', async () => { const alone = net.backend && net.alone; if (!alone && net.account) await net.act('hello').catch(() => {}); net.use(null); page = 'title'; if (!alone) { store.set('orion.account', null); await mail.forget(); } }),
};
async function connect() { if (net.backend && !net.alone && net.backend.status === 'ready') return; const token = await mail.token(); if (!token) await mail.ask(); const { createCloud } = await import('./net/cloud.js'); net.use(await createCloud(token).catch((e) => { if (e.stale) mail.stale(); throw e; })); net.backend.news = (what, name) => { if (playing && what === 'old') ui.toast(`You and ${name} have different versions of the game open. Load the page again, both of you.`); if (playing && what === 'alone') ui.toast(`Your browser cannot reach ${name}'s yet. You play in your own copy of this world until it does.`); }; net.backend.onLost = () => { if (playing) { leave(true); } wrong = 'The connection was lost. Your heroes are safe.'; net.use(null); show('title'); }; }
/** Signed in by email: on to the heroes, or to pick a name the first time. */
async function arrive() { await connect(); if (!net.account) { page = 'name'; return; } await net.act('hello'); await net.watchHome(); store.set('orion.account', { name: net.name }); home(); }
const forms = {
  signup: (v) => during('One moment', async () => { tried = v.name.trim(); await connect(); await net.act('signup', { name: tried }); await net.backend.settle?.(); if (!net.account) throw new Error('That did not work. Try again.'); await arrive(); }),
};
function home() { const all = net.heroes(), last = store.get(`orion.hero.${net.alone}`, null); net.heroId = (all.find((h) => h.id === last) ?? all[0])?.id ?? null; page = 'heroes'; if (!all.length) setTimeout(make); else setTimeout(show); }
function make() {
  if (making) return; box.hidden = true; stage.side = 0.2; making = creator({ look: randomLook(), input, focus, audio, stage, done: async (look, name) => {
    if (!look) { making = null; box.innerHTML = ''; show('heroes'); return; }
    try { const before = new Set(net.heroes().map((h) => h.id)); await net.act('newHero', { name, look }); await net.backend.settle?.(); const h = net.heroes().find((q) => !before.has(q.id)); net.heroId = h?.id ?? net.heroId; store.set(`orion.hero.${net.alone}`, net.heroId); if (!net.worlds().length) { await net.act('newWorld', { name: worldName(Math.random), seed: '' }); await net.backend.settle?.(); } making = null; box.innerHTML = ''; audio.ui('accept'); if (net.worlds().length === 1 && before.size === 0) { travel(net.worlds()[0]); } else show('worlds'); return true; } catch (e) { ui.toast(e.message); return false; }
  } });
}
async function travel(world) {
  if (!net.heroId) return show('heroes'); playing = true; box.hidden = true; stage.stop(); stage.hide(); input.grab(); await game.travel(world, 'land'); if (!game.place) leave(true); else if (!store.get('orion.told', false)) { store.set('orion.told', true); ui.toast(input.device === 'gamepad' ? 'Left stick to move, A to jump, RT to attack. Up on the pad is where you learn.' : input.device === 'touch' ? 'Drag on the left to move, on the right to look.' : 'W A S D to move, Space to jump, click to attack. Tab is where you learn.'); }
}
function leave(quiet = false) { panels.close(); game.leave(); ui.show(false); ui.loading(null); ui.show(false); if (!quiet) net.act('leave').catch(() => {}); net.backend?.save?.(); input.free(); input.open = true; playing = false; document.querySelector('#loading').hidden = true; if (net.backend) { net.backend.watch('zone', null, null); show('worlds'); } }
game.onKicked = () => { if (!playing) return; leave(true); wrong = 'You are back at the start: that world was closed, or you opened the game somewhere else.'; show('worlds'); };

panels.outside({ get travel() { return playing ? null : travel; }, refresh() { if (!playing && !making && (page === 'worlds' || page === 'heroes')) show(); } });
panels.wire(box);
box.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { audio.ui('tick'); go[b.dataset.go](b.dataset, b); } });
box.addEventListener('submit', (e) => { const f = forms[e.target.dataset.form]; if (!f) return; e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); if (v.name.trim()) f(v); });
box.addEventListener('pointerdown', (e) => { if (e.target === box && stage.on) box.setPointerCapture(e.pointerId); }); box.addEventListener('pointermove', (e) => { if (e.buttons && e.target === box) stage.turn(e.movementX * 0.011); });
addEventListener('resize', () => { if (stage.on) stage.start(...game.size); });
document.fonts?.ready.then(() => document.body.classList.add('ready'));
let last = performance.now();
/** Out of the game nothing else reads the controls. */
  title: () => { const known = store.get('orion.account', null); return `<div class="title"><h1>Orion <span>Online</span><small>by Dexwire Games</small></h1><nav class="menu-list">${known ? button('online', `Play as ${esc(known.name)}`, '', 'data-first') : button('to', 'Play with friends', '', 'data-id="sign" data-first')}${button('alone', 'Play alone')}${known ? button('to', 'Use another name', '', 'data-id="sign"') : ''}</nav></div><footer class="keys-help">${input.device === 'touch' ? '' : input.device === 'gamepad' ? '<span><kbd>Left stick</kbd>Move</span><span><kbd>A</kbd>Pick</span>' : '<span><kbd>↑ ↓</kbd>Move</span><span><kbd>Enter</kbd>Pick</span><span>Best with a controller</span>'}</footer>`; },
  sign: () => `<div class="title"><h2>Play with friends</h2><form data-form="signup"><h4>I am new here</h4><div class="row"><input name="name" maxlength="16" placeholder="Pick a player name" aria-label="Pick a player name" autocomplete="off" data-first><button class="main">Make an account</button></div><p class="note">No email. You get a recovery code instead.</p></form><form data-form="signin"><h4>I have a name and a code</h4><div class="row"><input name="name" maxlength="16" placeholder="Player name" aria-label="Player name" autocomplete="username"><input name="code" maxlength="80" placeholder="Recovery code" aria-label="Recovery code" autocomplete="off"><button>Sign in</button></div></form>${button('to', 'Back', 'quiet', 'data-id="title"')}</div>`,
  code: () => `<div class="title"><h2>Keep this safe, ${esc(secret.name)}</h2><p class="lead">This recovery code is the only way back to your heroes and worlds from another device. Nobody can send it to you again.</p><output class="code">${esc(secret.code)}</output><nav>${button('copy', 'Copy it')}${button('kept', 'I have saved it', 'main', 'data-first')}</nav></div>`,
// The goat runs until someone stands on the title screen, or for a few seconds more if they take too long
Promise.race([stage.ready, new Promise((r) => setTimeout(r, 6000))]).finally(() => { if (!playing) ui.loaded(); });
window.orion = { game, net, ui, input, stage, panels, settings };
