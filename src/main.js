// The title, signing in, choosing a hero and a world, and then the game.
import { createGame } from './play/game.js';
import { Input } from './play/input.js';
import { createAudio } from './play/audio.js';
import { createSession } from './net/session.js';
import { createLocal } from './net/local.js';
import * as mail from './net/mail.js';
import { levelOf, readHero, sizedLook } from './rules/hero.js';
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
const panels = createPanels({ input, net, audio, game, focus, stage, settings, ui, quit: () => leave(false, 'title') }); ui.game(game, panels); ui.show(false);

// ---------------------------------------------------------------- Screens outside of the game
const box = document.createElement('section'); box.className = 'panel outside'; screens.prepend(box);
let page = 'title', making = null, busy = '', wrong = '', tried = '', playing = false;
const button = (act, label, cls = '', data = '') => `<button type="button" class="${cls}" data-go="${act}" ${data}>${label}</button>`;

const pages = {
  title: () => { const signed = mail.known(), name = signed && store.get('orion.account', null)?.name; return `<div class="title"><h1>Orion <span>Online</span><small>by Dexwire Games</small></h1><nav class="menu-list">${signed ? button('online', name ? `Play as ${esc(name)}` : 'Play with friends', '', 'data-first') : button('to', 'Play with friends', '', 'data-id="sign" data-first')}${button('alone', 'Play alone')}${button('tree', 'Skill tree')}${signed ? button('out', 'Use another email') : ''}${button('quit', 'Quit')}</nav></div><footer class="keys-help">${input.device === 'touch' ? '' : input.device === 'gamepad' ? '<span><kbd>Left stick</kbd>Move</span><span><kbd>A</kbd>Pick</span>' : '<span><kbd>↑ ↓</kbd>Move</span><span><kbd>Enter</kbd>Pick</span><span>Best with a controller</span>'}</footer>`; },
  bye: () => `<div class="title"><h2>See you soon</h2><p class="lead">Everything is saved. You can close this tab now.</p><nav>${button('to', 'Back to the title', 'main', 'data-id="title" data-first')}</nav></div>`,
  sign: () => `<div class="title"><h2>Play with friends</h2><p class="lead">Orion Online signs you in by email. Type your address on the next page and open the link you get. There is no password. Other players never see your email.</p><nav>${button('mail', 'Sign in with email', 'main', 'data-first')}${button('to', 'Back', 'quiet', 'data-id="title"')}</nav></div>`,
  name: () => `<div class="title"><h2>Pick a player name</h2><form data-form="signup"><div class="row"><input name="name" maxlength="16" value="${esc(tried)}" placeholder="Player name" aria-label="Player name" autocomplete="off" data-first><button class="main">Take it</button></div><p class="note">Friends find you by this name.</p></form>${button('out', 'Use another email', 'quiet')}</div>`,
  heroes: () => { const all = net.heroes(); return `<header><h2>Your heroes</h2></header><div class="scroll">${all.map((h) => `<button type="button" class="hero ${h.id === net.heroId ? 'on' : ''}" data-go="hero" data-id="${h.id}" style="--c:${h.hero.look.cloth}">${faceOf(h.hero.look.kind)}<span><b>${esc(h.name)}</b><small>Level ${levelOf(h.hero)} ${creatureById(h.hero.look.kind).name.toLowerCase()}, ${h.hero.kills} foes beaten</small></span></button>`).join('') || '<p class="lead">Nobody yet. Make your first hero.</p>'}</div><footer>${net.heroId ? button('to', 'Play', 'main', 'data-id="worlds" data-first') : ''}${all.length < 6 ? button('make', 'New hero', net.heroId ? '' : 'main') : ''}${net.heroId ? button('drop', 'Delete', 'quiet') : ''}${button('out', net.alone ? 'Back' : 'Sign out', 'quiet')}</footer>`; },
  worlds: () => `<header><h2>Where to?</h2></header><div class="scroll">${panels.worldList(null)}${net.alone ? '' : `<h4>Friends</h4>${panels.friendList()}`}</div><footer>${button('to', 'Back to heroes', 'quiet', 'data-id="heroes"')}</footer>`,
};
function show(name = page) {
  const same = name === page && box.innerHTML; page = name; if (playing || making) return; const here = document.activeElement, typing = same && box.contains(here) && here.matches('input:not([type=button])'); if (typing) return; const top = box.querySelector('.scroll')?.scrollTop ?? 0;
  box.hidden = false; box.dataset.page = name; box.innerHTML = pages[name]() + (busy ? `<p class="busy">${esc(busy)}</p>` : '') + (wrong ? `<p class="wrong" role="alert">${esc(wrong)}</p>` : ''); box.inert = !!busy; if (same && box.querySelector('.scroll')) box.querySelector('.scroll').scrollTop = top; focus.first(box);
  stage.side = name === 'title' ? 0.22 : 0.2; stage.start(...game.size); const h = name === 'heroes' || name === 'worlds' ? net.hero : null; if (h) { remember(h); stage.show(sizedLook(h), true); } else if (name === 'title' && !same) stage.show(randomLook());
}
/** Runs something that takes a while, and shows what goes wrong with it. */
async function during(text, work) { if (busy) return; busy = text; wrong = ''; if (box.contains(document.activeElement)) document.activeElement.blur(); show(); try { await work(); } catch (e) { console.warn(e); wrong = e.message || 'That did not work. Try again.'; audio.ui('poor'); } finally { busy = ''; if (!playing) show(); } }
const go = {
  to: (d) => { wrong = ''; show(d.id); },
  alone: () => during('One moment', async () => { net.use(createLocal(localStorage)); if (!net.account) await net.act('signup', { name: 'Traveller' }); await net.act('hello'); home(); }),
  /** Only to look at, before anyone plays. */
  tree: () => { wrong = ''; box.hidden = true; box.innerHTML = ''; stage.stop(); panels.gaze(() => { show('title'); box.querySelector('[data-go="tree"]')?.focus(); }); },
  /** Most browsers only let a page close itself if it was opened as an app or by another page. Everywhere else it says goodbye. */
  quit: () => during('Saving', async () => { net.backend?.save?.(); await new Promise((r) => setTimeout(r, 250)); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); net.use(null); page = 'bye'; window.close(); }),
  online: () => during('Finding your worlds', arrive),
  mail: () => during('One moment', () => mail.ask()),
  hero: (d) => { if (net.heroId === d.id) return show('worlds'); net.heroId = d.id; store.set(`orion.hero.${net.alone}`, d.id); show(); box.querySelector(`[data-id="${d.id}"]`)?.focus(); }, make: () => make(),
  drop: (d, b) => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Really delete?'; b.classList.add('warn'); return; } during('Saying goodbye', async () => { const id = net.heroId; await net.act('dropHero', { id }); net.heroId = net.heroes().find((h) => h.id !== id)?.id ?? null; stage.hide(); }); },
  out: () => during('One moment', async () => { const alone = net.backend && net.alone; if (!alone && net.account) await net.act('hello').catch(() => {}); net.use(null); page = 'title'; if (!alone) { store.set('orion.account', null); await mail.forget(); } }),
};
/** Waits until something is there, for instance a row that the server still has to send. Gives null if it never comes. */
async function until(find, ms = 9000) { for (const end = Date.now() + ms; ;) { if (!net.backend) throw new Error('The connection was lost. Try again.'); const it = find(); if (it || Date.now() > end) return it || null; await new Promise((r) => setTimeout(r, 40)); } }
/** here: stay on this page, whatever happens. Otherwise it goes to the page that asks for the email if it has to. */
async function connect(here = false) { if (net.backend && !net.alone && net.backend.status === 'ready') return; const token = await mail.token(); if (!token && here) throw new Error('You have to sign in again. Go back to the title for that.'); if (!token) await mail.ask(); const { createCloud } = await import('./net/cloud.js'); net.use(await createCloud(token, mail.token).catch((e) => { if (e.stale) mail.stale(); throw e; })); net.backend.news = (what, name) => { if (playing && what === 'away') ui.toast('The connection dropped. Play on, it comes back by itself.'); if (playing && what === 'back') ui.toast('You are connected again.'); if (playing && what === 'old') ui.toast(`You and ${name} have different versions of the game open. Load the page again, both of you.`); if (playing && what === 'alone') ui.toast(`Your browser cannot reach ${name}'s yet. You play in your own copy of this world until it does.`); }; net.backend.onLost = () => { if (playing) { leave(true); } net.use(null); if (making) return ui.toast('The connection was lost. Your new hero is still here, just try again.'); wrong = 'The connection was lost. Your heroes are safe.'; show('title'); }; }
/** Signed in by email: on to the heroes, or to pick a name the first time. */
async function arrive() { await connect(); if (!net.account) { page = 'name'; return; } await net.act('hello'); await net.watchHome(); store.set('orion.account', { name: net.name }); home(); }
const forms = {
  signup: (v) => during('One moment', async () => { tried = v.name.trim(); await connect(); await net.act('signup', { name: tried }); if (!(await until(() => net.account))) throw new Error('That did not work. Try again.'); await arrive(); }),
};
/** What the hero looks like whom one played last, for the skill tree on the title screen, where nobody is signed in yet. */
const remember = (h) => { if (h) store.set('orion.self', { look: sizedLook(h), arm: h.arm ?? null }); };
function self() { if (net.hero) return { look: sizedLook(net.hero), arm: net.hero.arm }; const kept = store.get('orion.self', null); if (kept) return kept; const alone = store.get('orion.alone', null)?.heroes, row = alone?.find((h) => h.id === store.get('orion.hero.true', null)) ?? alone?.[0]; if (!row) return null; const h = readHero(row.data); return { look: sizedLook(h), arm: h.arm }; }
function home() { const all = net.heroes(), last = store.get(`orion.hero.${net.alone}`, null); net.heroId = (all.find((h) => h.id === last) ?? all[0])?.id ?? null; page = 'heroes'; if (!all.length) setTimeout(make); else setTimeout(show); }
function make() {
  if (making) return; box.hidden = true; stage.side = 0.2; making = creator({ look: randomLook(), input, focus, audio, stage, done: async (look, name) => {
    if (!look) { making = null; box.innerHTML = ''; show(net.backend ? 'heroes' : 'title'); return; }
    const over = (name, text = '') => { making = null; box.innerHTML = ''; wrong = text; show(name); return true; }; wrong = '';
    try {
      if (!net.backend) await again(); const before = new Set(net.heroes().map((h) => h.id)), had = new Set(net.worlds().map((w) => w.id)); await net.act('newHero', { name, look });
      // From here on the hero exists. Whatever goes wrong now must not ask for it to be made once more
      try {
        const h = await until(() => net.heroes().find((q) => !before.has(q.id))); if (!h) return over('heroes', `${name} was made, but the server is slow to answer. Look here again in a moment.`); net.heroId = h.id; store.set(`orion.hero.${net.alone}`, h.id);
        if (!had.size) { await net.act('newWorld', { name: worldName(Math.random), seed: '' }); if (!(await until(() => net.worlds().length))) return over('worlds', `${name} is ready. The server is slow with the world, look here again in a moment.`); }
      } catch (e) { console.warn(e); return over(net.backend ? 'worlds' : 'title', `${name} is safe. ${e.message}`); }
      audio.ui('accept'); making = null; box.innerHTML = ''; if (!had.size && !before.size) travel(net.worlds()[0]); else show('worlds'); return true;
    } catch (e) { ui.toast(e.message); return false; }
  } });
}
/** Back to the shared worlds after the connection was lost. */
async function again() { await connect(true); await net.act('hello'); await net.watchHome(); }
async function travel(world) {
  if (playing) return; // a second click while the first is on its way
  wrong = '';
  if (!net.heroId) return show('heroes'); playing = true; box.hidden = true; stage.stop(); stage.hide(); input.grab(); remember(net.hero); await game.travel(world, 'land'); if (!playing) return; if (!game.place) { leave(true); wrong = `The way into ${world.name} was cut short. Try again.`; show('worlds'); } else if (!store.get('orion.told', false)) { store.set('orion.told', true); ui.toast(input.device === 'gamepad' ? 'Left stick to move, A to jump, RT to attack. Up on the pad is where you learn.' : input.device === 'touch' ? 'Drag on the left to move, on the right to look.' : 'W A S D to move, Space to jump, click to attack. Tab is where you learn.'); }
}
/** to: the page it ends on. */
function leave(quiet = false, to = 'worlds') { panels.close(); game.leave(); ui.show(false); ui.loading(null); ui.show(false); if (!quiet) net.act('leave').catch(() => {}); net.backend?.save?.(); input.free(); input.open = true; playing = false; document.querySelector('#loading').hidden = true; if (net.backend) { net.backend.watch('zone', null, null); show(to); } }
/** A world would not open, not even the second time. */
game.onFailed = (world, e) => {
  const ours = e?.constructor === Error, why = ours ? e.message : /fetch|import|network|load/i.test(e?.message ?? '') ? 'A piece of the game did not arrive.' : `Something in it could not be made (${e?.message ?? 'unknown'}).`;
  if (!ours) window.refetch?.(); if (playing) leave(true); wrong = `${world.name} did not open, and a second try did not help. ${why} Your heroes and worlds are safe.${ours ? '' : ' Refresh the page and try again.'}`; show('worlds');
};
game.onKicked = () => { if (!playing) return; leave(true); wrong = 'You are back at the start: that world was closed, or you opened the game somewhere else.'; show('worlds'); };

panels.outside({ self, get travel() { return playing ? null : travel; }, refresh() { if (!playing && !making && (page === 'worlds' || page === 'heroes')) show(); } });
panels.wire(box);
box.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { audio.ui('tick'); go[b.dataset.go](b.dataset, b); } });
box.addEventListener('submit', (e) => { const f = forms[e.target.dataset.form]; if (!f) return; e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); if (v.name.trim()) f(v); });
box.addEventListener('pointerdown', (e) => { if (e.target === box && stage.on) box.setPointerCapture(e.pointerId); }); box.addEventListener('pointermove', (e) => { if (e.buttons && e.target === box) stage.turn(e.movementX * 0.011); });
addEventListener('resize', () => { if (stage.on) stage.start(...game.size); });
document.fonts?.ready.then(() => document.body.classList.add('ready'));
let last = performance.now();
/** Out of the game nothing else reads the controls. */
function idle(now) { requestAnimationFrame(idle); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (playing) return; input.open = true; input.update(dt); if (making) return making.input(dt); if (panels.gazing()) return panels.input(dt); if (page !== 'title' && Math.abs(input.look.x) > 0 && input.device === 'gamepad') stage.turn(-input.look.x); focus.update(dt, { back: () => { if (busy) return; if (page === 'worlds') show('heroes'); else if (page === 'sign' || page === 'name' || page === 'bye') show('title'); } }); }
addEventListener('pageshow', (e) => { if (e.persisted && busy) location.reload(); }); // back from the sign-in page with the browser's own button
// Left open in the background, as an app on a phone often is: coming back to the title is an opening too
document.addEventListener('visibilitychange', () => { const may = () => !document.hidden && !playing && !making && !busy && !panels.gazing() && (page === 'title' || page === 'bye'); if (may()) window.renewed?.(may); });
requestAnimationFrame(idle); show('title'); if (mail.returning()) during('Signing in', async () => { await mail.finish(); await arrive(); });
// The goat runs until someone stands on the title screen, or for a few seconds more if they take too long
Promise.race([stage.ready, new Promise((r) => setTimeout(r, 6000))]).finally(() => { if (!playing) ui.loaded(); });
window.orion = { game, net, ui, input, stage, panels, settings };
