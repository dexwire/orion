// The title, signing in, choosing a hero and a world, and then the game.
import { createGame } from './play/game.js';
import { Input } from './play/input.js';
import { createAudio } from './play/audio.js';
import { createSession } from './net/session.js';
import { createLocal } from './net/local.js';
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
let page = 'title', making = null, busy = '', wrong = '', secret = null, playing = false;
const button = (act, label, cls = '', data = '') => `<button type="button" class="${cls}" data-go="${act}" ${data}>${label}</button>`;
const WORDS = 'amber anvil apple arrow autumn badger banner basil beacon berry birch bramble bridge bronze brook candle canyon castle cedar cherry cinder clover cobalt comet copper coral cricket crystal daisy dapple dragon drift dusk eagle ember falcon feather fennel fern fiddle flint forest fossil fox frost garnet ginger glade granite harbor hazel heron hollow honey indigo iron island ivory ivy jasper juniper kettle lantern lark laurel lichen lilac linen lotus lynx maple marble meadow mint mirror moss nettle nutmeg oak oasis ochre olive onyx opal orchid otter owl paper pebble pepper pine plum pocket poppy quartz quill rabbit raven reed river robin rocket saffron sage scarlet shadow silver slate sparrow spruce starling stone storm summer sunset tangle thistle thunder timber topaz tulip velvet violet walnut willow winter wolf wren yarrow'.split(' ');
/** A recovery code: six words, picked by the browser's safe dice. */
const newCode = () => [...crypto.getRandomValues(new Uint32Array(6))].map((n) => WORDS[n % WORDS.length]).join('-') + `-${crypto.getRandomValues(new Uint32Array(1))[0] % 9000 + 1000}`;

const pages = {
  title: () => { const known = store.get('orion.account', null); return `<div class="title"><h1>Orion <span>Online</span><small>by Dexwire Games</small></h1><nav class="menu-list">${known ? button('online', `Play as ${esc(known.name)}`, '', 'data-first') : button('to', 'Play with friends', '', 'data-id="sign" data-first')}${button('alone', 'Play alone')}${known ? button('to', 'Use another name', '', 'data-id="sign"') : ''}</nav></div><footer class="keys-help">${input.device === 'touch' ? '' : input.device === 'gamepad' ? '<span><kbd>Left stick</kbd>Move</span><span><kbd>A</kbd>Pick</span>' : '<span><kbd>↑ ↓</kbd>Move</span><span><kbd>Enter</kbd>Pick</span><span>Best with a controller</span>'}</footer>`; },
  sign: () => `<div class="title"><h2>Play with friends</h2><form data-form="signup"><h4>I am new here</h4><div class="row"><input name="name" maxlength="16" placeholder="Pick a player name" aria-label="Pick a player name" autocomplete="off" data-first><button class="main">Make an account</button></div><p class="note">No email. You get a recovery code instead.</p></form><form data-form="signin"><h4>I have a name and a code</h4><div class="row"><input name="name" maxlength="16" placeholder="Player name" aria-label="Player name" autocomplete="username"><input name="code" maxlength="80" placeholder="Recovery code" aria-label="Recovery code" autocomplete="off"><button>Sign in</button></div></form>${button('to', 'Back', 'quiet', 'data-id="title"')}</div>`,
  code: () => `<div class="title"><h2>Keep this safe, ${esc(secret.name)}</h2><p class="lead">This recovery code is the only way back to your heroes and worlds from another device. Nobody can send it to you again.</p><output class="code">${esc(secret.code)}</output><nav>${button('copy', 'Copy it')}${button('kept', 'I have saved it', 'main', 'data-first')}</nav></div>`,
  heroes: () => { const all = net.heroes(); return `<header><h2>Your heroes</h2></header><div class="scroll">${all.map((h) => `<button type="button" class="hero ${h.id === net.heroId ? 'on' : ''}" data-go="hero" data-id="${h.id}" style="--c:${h.hero.look.cloth}">${faceOf(h.hero.look.kind)}<span><b>${esc(h.name)}</b><small>Level ${levelOf(h.hero)} ${creatureById(h.hero.look.kind).name.toLowerCase()}, ${h.hero.kills} foes beaten</small></span></button>`).join('') || '<p class="lead">Nobody yet. Make your first hero.</p>'}</div><footer>${net.heroId ? button('to', 'Play', 'main', 'data-id="worlds" data-first') : ''}${all.length < 6 ? button('make', 'New hero', net.heroId ? '' : 'main') : ''}${net.heroId ? button('drop', 'Delete', 'quiet') : ''}${button('out', net.alone ? 'Back' : 'Sign out', 'quiet')}</footer>`; },
  worlds: () => `<header><h2>Where to?</h2></header><div class="scroll">${panels.worldList(null)}${net.alone ? '' : `<h4>Friends</h4>${panels.friendList()}`}</div><footer>${button('to', 'Back to heroes', 'quiet', 'data-id="heroes"')}</footer>`,
};
function show(name = page) {
  const same = name === page && box.innerHTML; page = name; if (playing || making) return; const here = document.activeElement, typing = same && box.contains(here) && here.matches('input:not([type=button])'); if (typing) return; const top = box.querySelector('.scroll')?.scrollTop ?? 0;
  box.hidden = false; box.dataset.page = name; box.innerHTML = pages[name]() + (busy ? `<p class="busy">${esc(busy)}</p>` : '') + (wrong ? `<p class="wrong" role="alert">${esc(wrong)}</p>` : ''); box.inert = !!busy; if (same && box.querySelector('.scroll')) box.querySelector('.scroll').scrollTop = top; focus.first(box);
  stage.side = name === 'title' ? 0.22 : 0.2; stage.start(...game.size); const h = name === 'heroes' || name === 'worlds' ? net.hero : null; if (h) stage.show(sizedLook(h), true); else if (name === 'title' && !same) stage.show(randomLook());
}
/** Runs something that takes a while, and shows what goes wrong with it. */
async function during(text, work) { if (busy) return; busy = text; wrong = ''; show(); try { await work(); } catch (e) { console.warn(e); wrong = e.message || 'That did not work. Try again.'; audio.ui('poor'); } finally { busy = ''; if (!playing) show(); } }
const go = {
  to: (d) => { wrong = ''; show(d.id); },
  alone: () => during('One moment', async () => { net.use(createLocal(localStorage)); if (!net.account) await net.act('signup', { name: 'Traveller', code: newCode() }); await net.act('hello'); home(); }),
  online: () => during('Finding your worlds', async () => { const known = store.get('orion.account', null); await connect(); if (!net.account) await signin(known.name, known.code); await net.act('hello'); await net.watchHome(); home(); }),
  copy: (d, b) => { navigator.clipboard?.writeText(`${secret.name}: ${secret.code}`).then(() => { b.textContent = 'Copied'; }).catch(() => ui.toast('Select it and copy it by hand.')); },
  kept: () => { secret = null; home(); },
  hero: (d) => { if (net.heroId === d.id) return show('worlds'); net.heroId = d.id; store.set(`orion.hero.${net.alone}`, d.id); show(); box.querySelector(`[data-id="${d.id}"]`)?.focus(); }, make: () => make(),
  drop: (d, b) => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Really delete?'; b.classList.add('warn'); return; } during('Saying goodbye', async () => { const id = net.heroId; await net.act('dropHero', { id }); net.heroId = net.heroes().find((h) => h.id !== id)?.id ?? null; stage.hide(); }); },
  out: () => during('One moment', async () => { if (!net.alone) { await net.act('signout').catch(() => {}); store.set('orion.account', null); } net.use(null); page = 'title'; }),
};
const known = (code) => { if (!net.account) throw new Error(code); };
/** Waits until something is there, for instance a row that the server still has to send. Gives null if it never comes. */
async function until(find, ms = 9000) { for (const end = Date.now() + ms; ;) { if (!net.backend) throw new Error('The connection was lost. Try again.'); const it = find(); if (it || Date.now() > end) return it || null; await new Promise((r) => setTimeout(r, 40)); } }
async function connect() { if (net.backend && !net.alone && net.backend.status === 'ready') return; const { createCloud } = await import('./net/cloud.js'); net.use(await createCloud()); net.backend.news = (what, name) => { if (playing && what === 'old') ui.toast(`You and ${name} have different versions of the game open. Load the page again, both of you.`); if (playing && what === 'alone') ui.toast(`Your browser cannot reach ${name}'s yet. You play in your own copy of this world until it does.`); }; net.backend.onLost = () => { if (playing) { leave(true); } net.use(null); if (making) return ui.toast('The connection was lost. Your new hero is still here, just try again.'); wrong = 'The connection was lost. Your heroes are safe.'; show('title'); }; }
async function signin(name, code) { await net.act('signin', { name, code }); await net.backend.settle?.(); known('That is not the right code for this name.'); }
const forms = {
  signup: (v) => during('Making your account', async () => { await connect(); if (net.account) await net.act('signout'); const code = newCode(), name = v.name.trim(); await net.act('signup', { name, code }); await net.backend.settle?.(); known('That did not work. Try again.'); store.set('orion.account', { name, code }); secret = { name, code }; await net.watchHome(); page = 'code'; }),
  signin: (v) => during('Signing in', async () => { await connect(); if (net.account) await net.act('signout'); const name = v.name.trim(), code = v.code.trim().toLowerCase().replace(/^.*:\s*/, ''); await signin(name, code); store.set('orion.account', { name: net.name || name, code }); await net.watchHome(); home(); }),
};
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
async function again() { const known = store.get('orion.account', null); await connect(); if (!net.account && known) await signin(known.name, known.code); await net.act('hello'); await net.watchHome(); }
async function travel(world) {
  if (playing) return; // a second click while the first is on its way
  wrong = '';
  if (!net.heroId) return show('heroes'); playing = true; box.hidden = true; stage.stop(); stage.hide(); input.grab(); await game.travel(world, 'land'); if (!playing) return; if (!game.place) { leave(true); wrong = `The way into ${world.name} was cut short. Try again.`; show('worlds'); } else if (!store.get('orion.told', false)) { store.set('orion.told', true); ui.toast(input.device === 'gamepad' ? 'Left stick to move, A to jump, RT to attack. Up on the pad is where you learn.' : input.device === 'touch' ? 'Drag on the left to move, on the right to look.' : 'W A S D to move, Space to jump, click to attack. Tab is where you learn.'); }
}
function leave(quiet = false) { panels.close(); game.leave(); ui.show(false); ui.loading(null); ui.show(false); if (!quiet) net.act('leave').catch(() => {}); net.backend?.save?.(); input.free(); input.open = true; playing = false; document.querySelector('#loading').hidden = true; if (net.backend) { net.backend.watch('zone', null, null); show('worlds'); } }
/** A world would not open, not even the second time. */
game.onFailed = (world, e) => {
  const ours = e?.constructor === Error, why = ours ? e.message : /fetch|import|network|load/i.test(e?.message ?? '') ? 'A piece of the game did not arrive.' : `Something in it could not be made (${e?.message ?? 'unknown'}).`;
  if (!ours) window.refetch?.(); if (playing) leave(true); wrong = `${world.name} did not open, and a second try did not help. ${why} Your heroes and worlds are safe.${ours ? '' : ' Refresh the page and try again.'}`; show('worlds');
};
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
function idle(now) { requestAnimationFrame(idle); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (playing) return; input.open = true; input.update(dt); if (making) return making.input(dt); if (page !== 'title' && Math.abs(input.look.x) > 0 && input.device === 'gamepad') stage.turn(-input.look.x); focus.update(dt, { back: () => { if (busy) return; if (page === 'worlds') show('heroes'); else if (page === 'sign') show('title'); } }); }
requestAnimationFrame(idle); show('title');
// The goat runs until someone stands on the title screen, or for a few seconds more if they take too long
Promise.race([stage.ready, new Promise((r) => setTimeout(r, 6000))]).finally(() => { if (!playing) ui.loaded(); });
window.orion = { game, net, ui, input, stage, panels, settings };
