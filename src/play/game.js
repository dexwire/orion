// A place, and everyone in it: loads it, runs it, draws it.
import * as THREE from 'three';
import { LEND } from '../net/logic.js';
import { createPost } from '../art/post.js';
import { HORSE, SADDLE, createMount } from '../art/mount.js';
import { loadBodies } from '../art/bodies.js';
import { fadeTo } from '../art/veil.js';
import { createCharacter, loadLook } from '../art/character.js';
import { createLand } from '../world/land.js';
import { createLandView } from '../view/land.js';
import { ELEMENTS, formLook } from '../rules/moves.js';
import { ARMS } from '../rules/arms.js';
import { createCamera } from './camera.js';
import { createEffects } from './effects.js';
import { createFinds } from './finds.js';
import { createFoes } from './foes.js';
import { createPings } from './pings.js';
import { createBeacon } from './beacon.js';
import { createVeils } from '../view/veil.js';
import { FOOTING, LANDS, OPENED, QUESTS, bossMark, footingOf, landLevel, levelMark, wayOn } from '../rules/sections.js';
import { foeById } from '../rules/foes.js';
import { WON } from '../rules/worldboss.js';
import { createFolk, createOthers, packState } from './people.js';
import { createPowers } from './powers.js';
import { Reticle } from './reticle.js';
import { Me, TUNE } from './hero.js';
import { guardsOf, toGo } from '../rules/doors.js';
import { growthOf, jobsOf, levelOf } from '../rules/hero.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TELL = 0.1;
const pause = () => new Promise((r) => setTimeout(r, 30));

/** ui: what is shown over the picture (src/ui/hud.js). net: src/net/session.js. */
export function createGame({ canvas, input, audio, net, ui, settings }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true);
  const post = createPost(renderer), cam = createCamera(), { camera } = cam; let ratio = 1, place = null, token = 0, time = 0, frames = 0, slow = 0, stop = null;
  const ready = new Map(); // the land of the world one is in, by its seed: { zone, view }
  const drop = (seed) => { ready.get(seed)?.view?.dispose(); ready.delete(seed); };
  /** Works out a world. The slow parts come one by one, so that there can be a picture in between. */
  function* making(seed) {
    for (const k of [...ready.keys()]) if (k !== seed) drop(k); let it = ready.get(seed); if (!it) { it = { zone: createLand(seed), view: null }; ready.set(seed, it); yield; }
    if (!it.view) { it.view = createLandView(renderer, it.zone, post.warm); it.own = new Set(it.view.scene.children); yield; }
    for (const { cave } of it.zone.caves) if (cave.gate) cave.gate.wall.off = false; it.view.setGrass?.({ low: 0.35, medium: 0.7 }[settings.detail] ?? 1);
  }
  function resize() { const most = { low: 0.7, medium: 1, high: 1.6 }[settings.detail] ?? 1; ratio = Math.min(devicePixelRatio, most) * (game.scale ?? 1); renderer.setPixelRatio(1); const x = Math.max(2, Math.round(innerWidth * ratio)), y = Math.max(2, Math.round(innerHeight * ratio)); renderer.setSize(x, y, false); post.resize(x, y, 1); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); game.size = [x, y]; }

  const game = {
    me: null, renderer, camera, cam, place: null, world: null, scale: 1, talking: null, locked: null, soft: null, lockOn: true,
    get hero() { return net.hero; }, id: () => net.account, time: () => time,
    /** Goes into a world. at: { x, y, z, yaw } to arrive there instead of in the town. */
    async enter(world, zoneId = 'land', at = null) {
      const mine = ++token, { seed } = world; ui.loading(`Shaping ${world.name}`); ui.near(null); await pause(); leavePlace();
      for (const _ of making(seed)) { await pause(); if (mine !== token) return; } const { zone, view } = ready.get(seed), aside = net.alone || at ? 0 : (Math.random() - 0.5) * 5, s = zone.spawn, spot = at ?? { ...s, x: s.x + Math.cos(s.yaw) * aside, z: s.z - Math.sin(s.yaw) * aside }, y = zone.floor(spot.x, spot.z, (spot.y ?? zone.height(spot.x, spot.z)) + 2, 0.4);
      await net.act('enter', { world: world.id, zone: zoneId, hero: net.heroId, state: JSON.stringify([spot.x, y, spot.z, spot.yaw ?? 0, 0]) }); if (mine !== token) return;
      if (game.world?.id !== world.id) game.goal = null; game.world = world; build(zone, zoneId, view, { ...spot, y }); await net.watchZone(world.id, `${world.id}/${zoneId}`); if (mine !== token) return; for (const r of net.rows('actors')) onActor(r); for (const r of net.rows('foes')) onFoe(r); gates();
      spread(); await wear(); await pause(); cam.snap(spot.yaw ?? 0); view.update(time); view.prepare(camera, game.me, 1, innerHeight); await place.foes.meet(120); if (mine !== token) return; const fx = place.effects, shots = ['orb', 'bolt'].map((k) => fx.flying.make(k, 'fire')).concat(['force', 'ice', 'storm', 'water', 'gravity'].map((k) => fx.flying.make('orb', k))); fx.ready(true); place.foes.omen?.ready(true); post.warm(view.scene, camera); for (const m of fx.maps()) renderer.initTexture(m); fx.ready(false); place.foes.omen?.ready(false); for (const s of shots) fx.flying.drop(s); ui.loading(null); ui.arrive(zone, world); audio.sound('open', null, { gain: 0.4 }); loop();
    },
    leave() { token++; leavePlace(); for (const it of ready.values()) { it.view?.dispose(); it.view = null; } game.world = null; },
    dress: () => wear(), resize, picture: () => { draw(0); return canvas.toDataURL('image/jpeg', 0.8); },
    use, near: () => near, frame: (dt) => frame(dt), place_: () => place, lock(on) { game.lockOn = on; if (!on) game.locked = null; },
  };

  // ---------------------------------------------------------------- A place
  function build(zone, zoneId, view, spot) {
    const { scene } = view, effects = createEffects(scene, zone); effects.spectacle.afflicted = (see) => { for (const f of place.foes.near(place.me.x, place.me.z, 45)) if (f.hp > 0) see(f); };
    const w = place = game.place = {
      zone, view, scene, effects, me: null, talking: null, sound: audio.sound, time: () => time, id_: zoneId,
      say: (t) => ui.toast(t), text: (at, t, color, big) => ui.number(at, t, color, big), deny: (what, why) => { ui.deny(what); audio.ui('off'); if (why) ui.toast(why); return false; },

      shake: (v) => { if (settings.shake) cam.shake = Math.min(1.2, Math.max(cam.shake, v)); }, rumble: (...a) => { if (settings.rumble) input.rumble(...a); }, camYaw: () => cam.yaw, camPitch: () => cam.pitch,
      cast: (d) => net.send('cast', { d }), ask: (kind, data) => net.send(kind, data), row: (id) => net.row('foes', `${game.world.id}/${zoneId}/${id}`), near: (keeper, at) => { const a = net.row('actors', keeper); return !!a && a.zone === `${game.world.id}/${zoneId}` && (keeper === net.account || (others.get(keeper) && Date.now() - others.get(keeper).at < 4500 && !(at && Math.hypot(others.get(keeper).x - at.x, others.get(keeper).z - at.z) > LEND))); },
      others: () => others.list(), jobs: () => jobsOf(net.hero).filter((j) => j.world === game.world.id), ease, spend: (id) => net.act('useItem', { id }), friend: (id) => others.get(id), aim: () => game.locked, target, fell, deed, riding: () => !!mount, fallen: (f) => { gates(); beaten(f); if (f.kindOf.world) { ui.big('The sun is back', `${f.kindOf.name} has fallen`); audio.ui('rise'); audio.ui('pay'); w.shake(1); for (let i = 0; i < 5; i++) setTimeout(() => { if (place === w) effects.gold({ x: f.x + Math.cos(i * 1.26) * 3, y: f.y, z: f.z + Math.sin(i * 1.26) * 3 }, 12); }, i * 220); } else if (f.kindOf.boss) { ui.big(`${f.kindOf.name} has fallen`); audio.ui('pay'); w.shake(1); } },
      nightfall: () => ui.toast('Night falls. Stand in one of the blue lights.'), worn: (f) => w.text({ x: f.x, y: f.y + f.tall, z: f.z, tall: 0 }, 'It is spent. Strike now', '#ffe08a', true), changed: (f, part) => ui.big(part > 2 ? 'The last light' : 'The sun turns black', part > 2 ? 'It burns twice in a row now' : 'Wherever the floor is blue, you are safe'),
      footing: () => place?.footing_ ?? 0, aura: () => (others.list().some((o) => Math.hypot(o.x - w.me.x, o.z - w.me.z) < 12) ? 0.04 : 0), home, petsNear: () => foes.pets.list.length > 0, pets: null, barred,
    };
    w.id = () => net.account; const me = game.me && !game.me.dead ? game.me : new Me(w); me.world = w; me.reset(); w.me = game.me = me; me.blessing = 0; me.become(net.hero); me.place(spot.x, spot.y, spot.z, spot.yaw ?? 0); if (me.hp <= 0) me.hp = me.stat('hp') * 0.6;
    const others = (w.people = createOthers(scene, w)), foes = (w.foes = createFoes(w)), pings = (w.pings = createPings(scene, w)), veils = (w.veils = createVeils(scene, zone)), beacon = (w.beacon = createBeacon(scene)), folk = (w.folk = createFolk(scene, zone, w)); w.pets = foes.pets; w.powers = createPowers(w); w.reticle = new Reticle(scene); w.finds = createFinds(w, { hero: () => net.hero, world: () => game.world.id, now: net.now, act: net.act, toast: (t) => ui.toast(t), progress: (k) => ui.help(k) }); game.locked = game.soft = null; w.blows = 0; w.since = time; w.tell = 0; w.opened = new Set((net.hero.chests[game.world.id] ?? []).filter((k) => k.startsWith(`${zoneId}.`)).map((k) => k.slice(zoneId.length + 1)));
    blessing(); lands(); view.arena?.win(!!game.end()?.won, true);
  }
  // ---------------------------------------------------------------- Lands that open one by one
  /** Which lands of this world are open, as its marks say. */
  function lands() { if (place) place.zone.sections.set(net.row('marks', `${game.world.id}/${OPENED}`)?.value ?? 0); }
  /** The newest open land, who gives out its quests, and what is still missing for the next one: { land, name, next, keeper, done, need, boss, lord, ready, price }. boss: whether one of this land has been beaten. lord: { x, z, name } of the one to look for, else. Null when everything is open. */
  game.way = () => { // see game.end for what comes after the last one
    if (!place) return null; const { zone } = place, { sections, folk } = zone, way = wayOn(sections.upto, net.rows('marks').filter((m) => m.world === game.world.id)); if (way.land === null) return null;
    const { boss } = sections.list[way.land];
    return { ...way, lord: way.boss || !boss ? null : { ...boss, y: zone.height(boss.x, boss.z), tall: 5, name: foeById(boss.lord).name }, names: way.done, done: Math.min(QUESTS, way.done.length), need: QUESTS, name: sections.list[way.land].name, next: sections.list[way.land + 1].name, keeper: place.folk?.all.find((f) => f.role === 'keeper' && f.section === way.land) ?? folk.find((f) => f.role === 'keeper' && f.section === way.land) };
  };
  /** The end of this world, once its last land is open: { x, y, z, name, won: how often its boss was beaten, calls: whether it is where the hero should go now }. */
  game.end = () => { const a = place?.zone.arena; if (!a || !place.zone.sections.open(a.section)) return null; const won = net.row('marks', `${game.world.id}/${WON}`)?.value ?? 0, { me } = place; return { x: a.x, y: a.y, z: a.z, tall: 7, name: a.name, won, calls: !won && !(me && a.holds(me, 24)) }; };
  /** Where somebody who has fallen wakes up: outside of the arena at the end of the world, if nobody fights there any more. Else in front of the dungeon they fell in, or in town. */
  game.wakesAt = () => { const { me, zone, people } = place, a = zone.arena, cave = zone.within(me.x, me.y + 0.6, me.z); if (cave) return { ...cave.spawn, name: 'entrance' }; if (!a?.holds(me, 4) || people.list().some((o) => o.hp > 0 && a.holds(o, 4))) return { ...zone.spawn, name: 'town' }; const l = Math.hypot(a.x, a.z), x = a.x - (a.x / l) * (a.r + 8), z = a.z - (a.z / l) * (a.r + 8); return { x, z, yaw: Math.atan2(x - a.x, z - a.z), name: 'edge of the arena' }; };
  /** Whether the quest giver is who the hero should see now: there is nothing else to do in this land, or something to be had. */
  game.calls = (way = game.way()) => { if (!way) return false; const jobs = jobsOf(net.hero).filter((j) => j.world === game.world.id && j.section !== undefined); return way.ready || jobs.some((j) => j.have >= j.need) || way.done < way.need && !jobs.some((j) => j.section === way.land && j.have < j.need); };
  let barredAt = -9;
  /** Somebody ran into the wall of a closed land. */
  function barred(land) { if (time - barredAt < 5) return; barredAt = time; const { sections } = place.zone, way = game.way(), name = sections.list[land].name; audio.ui('off'); ui.toast(!way ? `Closed: ${name}.` : land === way.land + 1 ? `Closed: ${name}. ${way.ready ? `${way.keeper.name} can open it for ${way.price} gold.` : `${[way.done < way.need && `Do ${way.need - way.done} more ${way.need - way.done > 1 ? 'quests' : 'quest'}`, !way.boss && `${way.done < way.need ? 'beat' : 'Beat'} ${way.lord?.name.replace(/^The /, 'the ') ?? 'its boss'}`].filter(Boolean).join(' and ')} in ${way.name}, then ${way.keeper.name} sells the way in.`}` : `Closed: ${name}. First comes ${way.next.replace(/^The /, 'the ')}.`); }
  /** Keeps the hero out of closed lands, on foot, in the air and on a line. Down in a cave the hill above does not matter. */
  function held(me) {
    if (me.ride || place.zone.under(me)) return; const land = place.zone.sections.hold(me, place.free); if (land === null) { place.free = { x: me.x, y: me.y, z: me.z }; return; }
    if (me.reel) me.reel.left = 0; if (me.runs) me.runs.left = 0; barred(land);
  }
  /** Says who waits at the end of the world when the hero walks in there. */
  function meets(end) {
    if (!end) return; const { me, zone, foes } = place, f = foes.get(`${zone.arena.pack}.0`); if (!zone.arena.holds(me, 40)) place.met = false; if (place.met || !f || f.hp <= 0 || f.gone || !zone.arena.holds(me, 0)) return;
    place.met = true; ui.big(f.kindOf.name, end.won ? 'It has risen again' : 'This is where the world ends'); audio.sound('roar', f, { pitch: 0.45, gain: 1.6 }); place.shake(0.8);
  }
  // ---------------------------------------------------------------- What trials and jobs count
  const deeds = new Map(); let told = 0;
  /** Something that a job may ask for. n: how often, or how much. of: who or where, if that counts only once each. */
  function deed(what, n = 1, of = '') {
    if (!place || !net.hero || !jobsOf(net.hero).some((j) => j.deed === what && j.have < j.need && j.world === game.world.id && !(of && j.seen?.includes(of)))) return;
    const key = `${what}|${of}`; deeds.set(key, of ? 1 : (deeds.get(key) ?? 0) + n);
  }
  function tellDeeds(dt) { if ((told += dt) < 1 || !deeds.size) return; told = 0; for (const [key, n] of deeds) { const [what, of] = key.split('|'); net.send('deed', { what, n: Math.round(n * 10) / 10, of }); } deeds.clear(); }
  /** A foe is down, and the hero here had a hand in it. */
  function beaten(f) {
    if (!f.by) return; const { me } = place, { path, sort } = f.by; deed('kill'); if (path) deed(`by.${path}`); if (f.kindOf.boss || f.kindOf.big) deed('bigfoe'); if (me.hp < me.most / 2) deed('lowkill'); if (f.fx.burn > 0 && f.burnEl === 'poison') deed('poisonkill'); if (f.held()) deed('heldkill'); if (sort === 'spell') deed('spellkill'); if (sort === 'pet') deed('petkill'); if (me.buffs.some((b) => b.form)) deed('formkill'); deed('kinds', 1, f.type);
  }
  game.deed = deed;
  function blessing() { if (place) { place.me.blessing = 0.08 * (net.row('marks', `${game.world.id}/town:shrine`)?.value ?? 0); } }
  function leavePlace() { stop?.(); stop = null; if (!place) return; place.foes.clear(); place.people.clear(); place.pings.dispose(); place.veils.dispose(); place.beacon.dispose(); place.folk.clear(); if (figure) { place.scene.remove(figure.root); figure.dispose(); figure = null; } if (mount) { place.scene.remove(mount.root); mount.dispose(); mount = null; } const { scene } = place, own = [...ready.values()].find((r) => r.view === place.view)?.own; for (const o of [...scene.children]) if (own && !own.has(o)) { scene.remove(o); o.traverse((q) => { if (q.userData.own) { q.geometry?.dispose(); q.material?.dispose?.(); } }); } place = game.place = null; near = null; ui.clear(); }
  let figure = null, worn = '', form = null, dressing = 0;
  async function wear() { if (!place) return; const look = formLook(net.hero.look, form), text = JSON.stringify(look), at = place, mine = ++dressing; if (figure && text === worn) return; await loadLook(look); if (at !== place || mine !== dressing) return; if (figure) { place.scene.remove(figure.root); figure.dispose(); } figure = createCharacter(look); worn = text; place.me.tall = figure.tall; place.scene.add(figure.root); }
  let mount = null;
  /** The horse under the hero, and how far up that puts them. */
  function riding(me, dt) {
    const color = me.hp > 0 && !me.gliding ? me.buffs.find((b) => b.mount)?.mount : null; if (mount && mount.color !== color) { place.scene.remove(mount.root); mount.dispose(); mount = null; } if (!color) return 0;
    if (!mount) { mount = Object.assign(createMount(color), { color }); place.scene.add(mount.root); } const size = me.big ?? 1, up = (mount.pose(me.speed, dt, me.grounded) + SADDLE) * size; mount.root.scale.setScalar(size); mount.root.position.set(me.x, me.y, me.z); mount.root.rotation.y = me.yaw; fadeTo(mount.root, me.hidden() ? 0.42 : 1, dt); me.hooves = mount.hooves; return up;
  }
  const easing = new Map(); // by job and number: when it was last asked for
  /** A hunt goes on with those who are left. */
  function ease(j, left) { const key = `${j.id}:${left}`; if (time - (easing.get(key) ?? -99) < 5) return; easing.set(key, time); net.act('ease', { id: j.id, left }).then(() => { ui.toast(left ? `Only ${left} left: that is enough for “${j.name}”.` : `That was the last of them. “${j.name}” is done.`); }).catch((e) => console.warn(e)); }
  let fellAt = -9;
  /** Writes down that a boss of the newest land lies dead: its giant, any other out there, or the lord of a dungeon. Whoever sees it first does. */
  function fallen() {
    const { sections, packs } = place.zone, land = sections.upto; if (land >= LANDS - 1 || time - fellAt < 3 || net.row('marks', `${game.world.id}/${bossMark(land)}`)) return;
    if (!packs.some((p) => p.section === land && p.lord && net.row('foes', `${zoneId()}/${p.id}.0`)?.dead)) return;
    fellAt = time; net.act('felled', { land }).then(() => { ui.big('The boss has fallen', game.way()?.ready ? 'The way on is for sale' : 'That is one thing less in the way'); audio.ui('rise'); }).catch((e) => console.warn(e));
  }
  const settling = new Map(); // by mark: when it was last asked for
  /** What level every land has. The first time somebody comes into one, it is written down and stays. */
  function spread() {
    const { zone, me } = place, { id } = game.world, { sections } = zone, all = [levelOf(net.hero), ...place.people.list().map((o) => o.level ?? 1)], fixed = (i) => net.row('marks', `${id}/${levelMark(i)}`)?.value ?? 0; for (let i = 0; i < LANDS; i++) sections.levels[i] = landLevel(i, fixed, all);
    fallen();
    const cave = zone.within(me.x, me.y + 0.6, me.z), land = cave ? cave.section : sections.at(me.x, me.z); const knew = place.footing_, was = place.land_; place.land_ = land; place.footing_ = footingOf(land, sections.upto, net.rows('marks').filter((m) => m.world === id)); if (was === land && place.footing_ > knew) ui.toast(`You know this land better now. Everyone here hits ${Math.round(FOOTING * 100 * place.footing_)}% harder and is hurt less.`); const key = `${id}/${levelMark(land)}`; if (land < 0 || me.hp <= 0 || !sections.open(land) || fixed(land) || time - (settling.get(key) ?? -99) < 5) return;
    settling.set(key, time); net.act('settle', { land }).catch((e) => console.warn(e));
  }
  const beat = new Map(); // by world: everyone in its dungeons who fell since the page was opened
  /** The way to the boss opens once most of a dungeon has fallen. Who fell stays counted, also when others take their place. told: ids that a friend has counted. */
  function gates(told) {
    const { zone, me } = place, { id } = game.world; if (!beat.has(id)) beat.set(id, new Set()); const fell = beat.get(id); if (Array.isArray(told)) for (const m of told) fell.add(String(m));
    for (const { cave } of zone.caves) {
      if (!cave.gate) continue; cave.guards ??= guardsOf(cave); for (const m of cave.guards) if (place.row(m)?.dead) fell.add(m);
      const left = (cave.toGo = toGo(cave.guards, fell)); if (left || cave.gate.wall.off) continue;
      cave.gate.wall.off = true; if (time - place.since > 0.5 && zone.within(me.x, me.y + 0.6, me.z) === cave) { ui.big('The way to the boss is open', 'Whoever is left can stay where they are'); audio.ui('rise'); place.shake(0.8); }
    }
  }
  /** What a friend who just came has to know: who fell before they were here. */
  function tellGates() { const all = [...beat.get(game.world.id) ?? []]; for (let i = 0; i < all.length; i += 200) net.send('cast', { d: { k: 'fell', list: all.slice(i, i + 200) } }); }
  /** The closest one in this dungeon who still counts, for when only a few do. */
  game.lastOne = (cave) => { if (!cave?.gate || !cave.toGo || cave.toGo > 4) return null; const { me, foes } = place, fell = beat.get(game.world.id); return foes.packs.filter((p) => p.cave && !p.boss).flatMap((p) => p.members).filter((m) => cave.guards.includes(m.id) && !fell.has(m.id)).map((m) => { const f = foes.get(m.id) ?? m; return { x: f.x, z: f.z, foe: true }; }).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0] ?? null; };


  // ---------------------------------------------------------------- From the server
  function onActor(r) { if (!place || r.zone !== `${game.world.id}/${place.id_}` || r.id === net.account) return; const fresh = !place.people.get(r.id); place.people.row(r); const o = place.people.get(r.id); if (place.pings.tell(r.id, r.name, o?.ping) && !fresh) { ui.toast(`${r.name} marked a spot on the map.`); audio.ui('ping'); } if (fresh) { ui.toast(`${r.name} is here.`); audio.ui('accept'); tellGates(); } }
  function onFoe(r) { if (place && r.zone === `${game.world.id}/${place.id_}`) { place.foes.row(r); if (r.dead) gates(); } }
  const zoneId = () => (place ? `${game.world.id}/${place.id_}` : '');
  net.on('actors', (row, old) => {
    if (!place) return; const id = (row ?? old).id, stays = row?.zone === zoneId();
    if (id === net.account) { if (!stays && !net.moving) game.onKicked?.(); return; }
    if (stays) onActor(row); else if (place.people.get(id)) { ui.toast(`${place.people.get(id).name} has left.`); place.people.gone(id); place.pings.gone(id); }
  });
  net.on('foes', (row, old) => { if (row) onFoe(row); else if (old && place && old.zone === zoneId()) place.foes.lost(old.id.slice(old.zone.length + 1)); });
  net.on('marks', () => { blessing(); lands(); if (place) place.view.arena?.win(!!game.end()?.won); });
  net.on('casts', (row) => {
    if (!row || !place || ![zoneId(), `@${net.account}`].includes(row.zone) || Date.now() - row.at > 6000) return; const d = JSON.parse(row.data);
    if (d.k === 'gain') { if (d.to === net.account) gain(d); return; } if (d.k === 'fx') return place.foes.shake(d.list, row.from); if (d.k === 'built') return ui.big(`${d.by} had something built in town`);
    if (d.k === 'opened') { const { list } = place.zone.sections, paid = d.paid?.[net.account] ?? 0; ui.big('The way is open', `${list[d.land] ? `To ${list[d.land].name.replace(/^The /, 'the ')}. ` : ''}${Object.keys(d.paid ?? {}).length > 1 ? `${d.by} bought the way in. Your part was ${paid} gold` : `You paid ${paid} gold`}`); audio.ui('rise'); if (d.land === list.length - 1) ui.toast('Far out the sun has gone dark. Something waits under it.'); return; }
    if (row.from === net.account) return; if (d.k === 'fell') gates(d.list); else if (d.k === 'foe') place.foes.wind(d); else if (d.k === 'wave') ui.toast(`${place.people.get(row.from)?.name ?? 'Someone'} waves.`); else place.powers.see(d, row.from);
  });
  net.on('heroes', (row) => { if (row && row.id === net.heroId && game.me && place) { game.me.become(net.hero); place.finds?.refresh(); wear(); ui.hero(); } });
  function gain(d) { const me = game.me; if (d.at) place.effects.gold({ x: d.at[0], z: d.at[1], y: place.zone.floor(d.at[0], d.at[1], me.y + 2) }, Math.min(12, 2 + Math.round(d.gold / 6))); if (me.stat('killheal') && d.at) me.heal(me.stat('killheal'), true); if (me.has('killspeed') && d.at) me.fast = me.base.killspeed;
    if (d.at && me.base.killcool) for (const id in me.cool) me.cool[id] = Math.max(0, me.cool[id] - me.base.killcool); if (d.at && me.base.killburst && place) place.powers.burst({ x: d.at[0], z: d.at[1], y: place.zone.floor(d.at[0], d.at[1], me.y + 2) }, 3.4, me.base.killburst * me.base.scale, 'shadow'); ui.gain(d); audio.sound('pickup', null, { gain: 0.5 }); if (d.finds) audio.ui('pay'); }

  // ---------------------------------------------------------------- Aiming
  /** Whom a shot or a spell finds by itself: near, in front of the camera or of the hero, in plain sight, and rather somebody who is after the hero. It stays with the one it has for as long as that makes sense. */
  function pick(me, r) {
    const list = []; for (const f of place.foes.near(me.x, me.z, r)) {
      const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) - f.r; if (d > r || f.hp <= 0) continue; const at = Math.atan2(-dx, -dz), angry = f.target === me || (!f.mine && f.shown > 0), a = Math.max(0, Math.min(Math.abs(wrap(at - cam.yaw)), Math.abs(wrap(at - me.yaw)) + 0.2) - Math.atan2(f.r, d + 0.5));
      if (a > (angry ? 9 : d < 6 ? 1.5 : 0.9)) continue; list.push([d + a * (angry ? 5 : 9) - (angry ? 4 : 0) - (f === game.soft ? 3 : 0) + (f.fx.charm > 0 ? 20 : 0), f]);
    }
    for (const [, f] of list.sort((p, q) => p[0] - q[0])) if (place.zone.sight({ x: me.x, y: me.y + 1.3, z: me.z }, { x: f.x, y: f.y + f.tall * 0.7, z: f.z }, 0.1) > 0.93) return f; return null;
  }
  /** Marks the one that the next shot goes for. The camera stays free, unless somebody has learned to lock on. */
  function aiming(dt) {
    const me = place.me, m = me.held?.m; if (game.locked || me.hp <= 0 || !me.aims() || place.zone.haven(me.x, me.z, me.y + 0.6)) { game.soft = null; return; }
    if (game.soft && (game.soft.hp <= 0 || place.foes.get(game.soft.id) !== game.soft)) game.soft = null; if (game.soft && (aimT -= dt) > 0) return; aimT = 0.15; game.soft = pick(me, (m?.far || ARMS[me.weapon].shot?.far || 20) * (1 + me.stat('far')) + 1);
  }
  /** Who a blow or a shot goes for: the one locked on, or whoever is about where the hero looks. */
  function target(me, r, far) {
    if (far) { const l = game.locked ?? game.soft; return l && l.hp > 0 && Math.hypot(l.x - me.x, l.z - me.z) - l.r < r ? l : pick(me, r); }
    const l = game.locked; if (l && l.hp > 0 && Math.hypot(l.x - me.x, l.z - me.z) < r + 6) return l; let best = null, much = 1e9; const near = r <= 7, wide = near ? 1.1 : 0.3; // a mild help, no more
    for (const f of place.foes.near(me.x, me.z, r)) { const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) - f.r; if (d > r) continue; const a = Math.abs(wrap(Math.atan2(-dx, -dz) - (near ? me.yaw : cam.yaw))), side = near ? a : Math.max(0, a - Math.atan2(f.r, d + 0.5)); if (side > wide && !(near && d < 1)) continue; const v = d * (near ? 1 : 0.25) + side * (near ? 1.5 : 24); if (v < much) { much = v; best = f; } }
    return best;
  }
  /** Locking on is for shots and spells. Whoever swings a weapon aims it themselves. */
  function locking() {
    const me = place.me; if (!me.has('lock') || me.hp <= 0 || !me.aims()) { game.locked = null; return; } if (input.pressed('lock')) { game.lockOn = !game.lockOn || !game.locked ? !(game.locked && game.lockOn) : false; if (!game.lockOn) game.locked = null; else game.manual = 0; }
    if (game.locked && (game.locked.hp <= 0 || Math.hypot(game.locked.x - me.x, game.locked.z - me.z) > 26)) { game.locked = null; game.manual = 0; } if (!game.lockOn) return;
    const seen = (f) => place.zone.sight({ x: me.x, y: me.y + 1.3, z: me.z }, { x: f.x, y: f.y + f.tall * 0.7, z: f.z }, 0.1) > 0.93, all = place.foes.near(me.x, me.z, 19);
    const way = input.flick ?? (input.pressed('next') ? { x: 1, y: 0 } : null);
    if (game.locked && way) { let best = null, much = 1e9; const l = game.locked, base = Math.atan2(me.x - l.x, me.z - l.z); for (const f of all) { if (f === l || !seen(f)) continue; const turn = -wrap(Math.atan2(me.x - f.x, me.z - f.z) - base) * Math.sign(way.x || 1); const v = turn > 0 ? turn : turn + 7; if (v < much) { much = v; best = f; } } if (best) { game.locked = best; game.manual = 1; audio.ui('tick'); place.rumble(0.05, 0.3, 60); } return; }
    if (game.locked) return; let best = null, much = 1e9; for (const f of all) { const angry = f.target || f.shown > 0, d = Math.hypot(f.x - me.x, f.z - me.z); if (!angry && d > 9) continue; const a = Math.abs(wrap(Math.atan2(me.x - f.x, me.z - f.z) - cam.yaw)), v = d + a * 5; if (v < much && a < 2 && seen(f)) { much = v; best = f; } } if (best) { game.locked = best; audio.ui('tick'); }
  }

  // ---------------------------------------------------------------- What is near enough to use
  let near = null;
  function look() {
    const { me, zone, folk, people } = place, was = near; near = null; if (me.hp <= 0) { near = null; return was && ui.near(null); }
    const friend = people.list().find((o) => o.hp <= 0 && Math.hypot(o.x - me.x, o.z - me.z) < 2.4), chest = zone.chests.find((c) => !place.opened.has(c.id) && Math.hypot(c.x - me.x, c.z - me.z) < 2.3 && Math.abs((c.y ?? me.y) - me.y) < 2.5), glass = zone.town?.glass && Math.hypot(zone.town.glass.x - me.x, zone.town.glass.z - me.z) < 3 ? zone.town.glass : null, who = folk.near(me.x, me.z, 2.8);
    if (friend) near = { kind: 'help', friend, text: `Hold to help ${friend.name} up` }; else if (chest) near = { kind: 'chest', chest, text: 'Open the chest' }; else if (glass) near = { kind: 'glass', text: 'Look into the Worldglass', more: 'Travel between worlds' }; else if (who) near = { kind: 'folk', who, text: `Talk to ${who.name}`, more: ui.role(who) }; else near = place.finds.near() ?? place.finds.listening;
    if (near?.text !== was?.text || near?.more !== was?.more) ui.near(near);
  }
  let helping = 0;
  function use() {
    if (!near || ui.busy()) return; const n = near;
    if (n.kind === 'chest') { const c = n.chest; if (place.foes.near(c.x, c.z, 9).some((f) => f.target)) return ui.toast('Not while something is after you.'); place.opened.add(c.id); net.act('chest', { id: c.id, level: c.level, boss: !!c.boss }).then(() => { audio.sound('open', c); }).catch((e) => ui.toast(e.message)); place.effects.gold({ x: c.x, y: c.y ?? place.zone.height(c.x, c.z), z: c.z }, 16); place.effects.lift({ x: c.x, y: c.y ?? place.zone.height(c.x, c.z), z: c.z }, 'gold'); }
    if (n.kind === 'glass') ui.open('worlds'); if (n.kind === 'find' || n.kind === 'loot' || n.kind === 'pocket') place.finds.use(n); if (n.kind === 'folk') { deed('talk', 1, n.who.id); place.talking = n.who; audio.sound('talk', n.who, { pitch: 0.9 + ((n.who.seed ?? 0) % 7) * 0.07 }); ui.talk(n.who, place.folk.says(n.who)); }
  }
  /** Goes into a world. If that fails it is tried once more from nothing, and only then told. */
  async function travel(world, zone, at) {
    if (net.moving) return; net.moving = true; let wrong = null; // a second click does not cut the first one short
    try {
      for (let i = 0; i < 2; i++) { try { await game.enter(world, zone, at); return; } catch (e) { console.error(e); wrong = e; try { leavePlace(); } catch (f) { console.error(f); place = game.place = null; } drop(world.seed); await new Promise((r) => setTimeout(r, 400)); } }
    } finally { net.moving = false; }
    ui.loading(null); game.onFailed?.(world, wrong);
  }
  game.travel = travel;
  function fell() { ui.shut(); ui.fallen(true); }
  /** Which way one looks, for the map. */
  game.facing = () => cam.yaw; game.cam = cam;
  /** Back to the town. */
  function home() { const { me, zone } = place, s = zone.spawn; place.effects.lift(me, 'time'); me.cancel(); me.place(s.x, zone.floor(s.x, s.z, zone.height(s.x, s.z) + 1), s.z, s.yaw ?? 0); me.heal(me.stat('hp')); me.cure(); cam.snap(s.yaw ?? 0); place.effects.lift(me, 'time'); }
  /** Wakes up again after a fall: see game.wakesAt. */
  game.wake = () => { const { me, zone } = place; if (!me.fallen) return; ui.fallen(false); net.act('fell', {}).catch(() => {}); const s = game.wakesAt(); me.place(s.x, zone.floor(s.x, s.z, (s.y ?? zone.height(s.x, s.z)) + 1), s.z, s.yaw ?? 0); me.rise(1); place.foes.pets.clear(); cam.snap(s.yaw ?? 0); };

  // ---------------------------------------------------------------- Every frame
  function loop() { stop?.(); let last = performance.now(), on = true; const tick = (now) => { if (!on) return; requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; pace(dt); try { frame(dt); } catch (e) { console.error(e); if (++game.faults > 200) throw e; } }; game.faults = 0; stop = () => { on = false; }; requestAnimationFrame(tick); }
  /** Draws fewer pixels on a computer that cannot keep up. */
  function pace(dt) { frames++; slow += (dt - slow) * 0.03; if (frames % 150 || !settings.adapt) return; const s = game.scale; if (slow > 0.026 && s > 0.55) game.scale = s * 0.85; else if (slow < 0.0125 && s < 1) game.scale = Math.min(1, s * 1.08); if (s !== game.scale) resize(); if (slow > 0.024 && game.scale < 0.75 && place && !place.thin) { place.thin = true; place.view.setGrass?.(0.35); } }
  function frame(dt) {
    if (!place) return; const { me, zone, view, effects, foes, people, folk, powers } = place, busy = ui.busy(), roams = ui.roams(); input.open = busy; input.mode = roams ? 'map' : busy ? 'menu' : ''; input.update(dt); ui.input(dt); if (!place) return; if (roams) input.roam(); else if (busy) input.still(); // the world goes on behind every menu
    {
      time += dt; if (input.pressed('use')) use(); if (input.pressed('tree')) ui.open('tree'); if (input.pressed('bag')) ui.open('bag'); if (input.pressed('map')) ui.open('map'); if (input.pressed('codex')) ui.open('codex'); if (input.pressed('pause')) ui.open('pause'); if (!place) return;
      if (near?.kind === 'help' && input.held('use')) { helping += dt * (me.stat('rescue') || 1); ui.help(helping / TUNE.revive); if (helping > TUNE.revive) { helping = 0; place.cast({ k: 'help', at: [near.friend.x, near.friend.z], r: 2.5, el: 'life', wake: 1 }); effects.lift(near.friend, 'life'); } } else if (helping) { helping = 0; ui.help(0); }
      const swung = me.attackTime; me.update(dt, input, cam.yaw); held(me); if (me.attackTime >= 0 && (swung < 0 || me.attackTime < swung)) place.blows = (place.blows + 1) % 100;
      if (me.hp > 0 && zone.haven(me.x, me.z, me.y + 0.6) && me.potions < me.base.potions) { me.potions = me.base.potions; ui.toast('The potions in your belt are filled up.'); } locking(); aiming(dt); foes.update(dt); place.finds.update(dt); tellDeeds(dt); people.update(dt, time); place.pings.update(dt, time); place.veils.update(dt, time); if (frames % 12 === 0) { const way = game.way(); const end = way ? null : game.end(); place.beacon.show(way ? (game.calls(way) ? way.keeper : null) : end?.calls ? end : null); meets(end); } place.beacon.update(me, time); folk.update(dt, time); powers.update(dt); if (!place) return;
      const turned = me.hp > 0 ? me.buffs.find((b) => b.form)?.form ?? null : null; if (turned !== form) { form = turned; wear(); }
      if (figure) { const grown = (me.buffs.find((b) => b.grow)?.grow ?? 1) * (form?.size === undefined ? growthOf(me.base.hp, me.base.bulk) : 1); figure.grown ??= 1; if (!figure.fitted) { figure.fitted = true; figure.root.scale.multiplyScalar(me.big ?? grown); figure.grown = me.big ?? grown; } const g = figure.grown + (grown - figure.grown) * Math.min(1, dt * 5); if (Math.abs(g - figure.grown) > 1e-4 || grown !== figure.grown) { figure.root.scale.multiplyScalar(g / figure.grown); figure.grown = g; } me.big = figure.grown; me.grown = growthOf(me.base.hp, me.base.bulk); const up = riding(me, dt); figure.pose(up ? Object.assign(Object.create(me), { speed: 0, grounded: true, riding: true }) : me, dt, time); figure.root.position.set(me.x, me.y + up, me.z); figure.root.rotation.y = me.yaw; fadeTo(figure.root, me.hidden() ? 0.42 : 1, dt); }
      for (const c of zone.chests) if (!place.opened.has(c.id) && Math.random() < dt * 3 && Math.hypot(c.x - me.x, c.z - me.z) < 40) effects.trail({ x: c.x + (Math.random() - 0.5), y: zone.height(c.x, c.z) + 0.6 + Math.random() * 0.6, z: c.z + (Math.random() - 0.5) }, 'gold', 1);
      if (foes.near(me.x, me.z, 20).some((f) => f.target && (f.mine ? f.target === me : f.shown > 0))) audio.fight?.(); if (frames % 6 === 0) { look(); spread(); } effects.turn.yaw = cam.yaw; effects.update(dt, time);
      place.tell += dt; if (place.tell > TELL) { place.tell = 0; net.send('move', { s: packState(me, foes.pets.list, place.blows, place.pings.mine), hp: Math.round(me.hp), most: Math.round(me.stat('hp')) }); }
      me.wet = zone.wet(me.x, me.y, me.z); const cave = zone.under(me), share = cave ? undefined : zone.biomes(me.x, me.z), top = share && Object.entries(share).sort((a, b) => b[1] - a[1])[0]?.[0];
      audio.update(dt, { x: me.x, y: me.y, z: me.z, look: cam.yaw }, [me, ...people.list(), ...foes.near(me.x, me.z, 22)], { name: cave ? cave.look : zone.haven(me.x, me.z) ? 'village' : top === 'meadow' ? 'village' : top, cave: !!cave, share, under: (f) => (zone.wet(f.x, f.y, f.z) > 0.1 ? 'water' : zone.under(f) || Math.hypot(f.x - zone.town.x, f.z - zone.town.z) < 36 ? 'stone' : 'soft') });
    }
    if (!game.hold) { if (game.backdrop) { game.backdrop.fit(...game.size); game.backdrop.frame(dt); } else draw(dt); } ui.update(dt, time);
  }
  const seen = new THREE.Frustum(), sight = new THREE.Matrix4(), ball = new THREE.Sphere();
  /** What burns round the mark while something is charged: only what the attack is made of. */
  const ringOf = (el) => (['fire', 'rage', 'gold', 'light', 'poison', 'blood'].includes(el) ? 'fire' : ['shadow', 'mind'].includes(el) ? 'both' : ['storm', 'ice', 'water', 'moon', 'time', 'sound'].includes(el) ? 'bolt' : null);
  let aimT = 0; const mark = { pos: new THREE.Vector3(), size: 1 };
  function draw(dt) {
    const { me, zone, view, reticle } = place, to = game.locked, l = to ?? game.soft; cam.update(dt, me, input, zone, to ? { x: to.x, y: to.y + to.tall * 0.55, z: to.z, id: to.id } : null);
    if (l) { mark.pos.set(l.x, l.y + l.tall * 0.55, l.z); mark.size = Math.max(0.34, Math.min(1.3, l.tall * 0.27), 0.013 * camera.position.distanceTo(mark.pos)); const h = me.held, k = h || (me.power1 > 0 && me.attackTime >= 0) ? ringOf(h ? h.m.el : me.base.el) : null; if (k) reticle.show(k, h ? h.power : me.power1); }
    camera.updateMatrixWorld(); seen.setFromProjectionMatrix(sight.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let simpler = 0;
    for (const list of [place.folk.all, place.foes.all(), place.people.list()]) for (const f of list) { const m = f.model; if (!m?.root.visible) continue; const away = Math.hypot(f.x - me.x, f.z - me.z), big = Math.max(1, (f.tall ?? 1.6) / 1.6), on = away < 17;
      if (!on) { ball.center.set(f.x, f.y + big, f.z); ball.radius = 2.5 * big; if (!seen.intersectsSphere(ball)) { m.root.visible = false; continue; } } // behind the camera
      const close = away < (m.close === false ? 20 : 23) * big; if ((m.close ?? true) !== close && (close || simpler++ < 1)) { m.close = close; m.detail?.(close); }
      if (m.shades !== on) { m.shades = on; m.root.traverse((o) => { if (o.isMesh && (o.castShadow || o.shades)) { o.shades = true; o.castShadow = on; } }); } } // far away, shadows of people are not worth drawing
    for (const f of place.folk.all) if (f.model?.root.visible && Math.hypot(f.x - camera.position.x, f.z - camera.position.z) < 1.5) f.model.root.visible = false; // someone right in front of the lens
    reticle.update(dt, time, l ? mark : null, !!l, camera); view.update(time); view.prepare(camera, me, dt, game.size[1], cam.hidden); post.view(0, 0, ...game.size); renderer.clear(); renderer.render(view.scene, camera); post.show();
  }
  addEventListener('resize', resize); resize(); loadBodies(HORSE); return game;
}
