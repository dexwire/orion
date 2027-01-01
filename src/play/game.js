// A place, and everyone in it: loads it, runs it, draws it.
import * as THREE from 'three';
import { createPost } from '../art/post.js';
import { HORSE, SADDLE, createMount } from '../art/mount.js';
import { loadBodies } from '../art/bodies.js';
import { createCharacter, loadLook } from '../art/character.js';
import { createLand } from '../world/land.js';
import { createDungeon } from '../world/dungeon.js';
import { createLandView } from '../view/land.js';
import { createCaveView } from '../view/cave.js';
import { ELEMENTS, formLook } from '../rules/moves.js';
import { createCamera } from './camera.js';
import { createEffects } from './effects.js';
import { createFoes } from './foes.js';
import { createFolk, createOthers, packState } from './people.js';
import { createPowers } from './powers.js';
import { Reticle } from './reticle.js';
import { Me, TUNE } from './hero.js';
import { growthOf, levelOf } from '../rules/hero.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TELL = 0.1;
const pause = () => new Promise((r) => setTimeout(r, 30));

/** ui: what is shown over the picture (src/ui/hud.js). net: src/net/session.js. */
export function createGame({ canvas, input, audio, net, ui, settings }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true);
  const post = createPost(renderer), cam = createCamera(), { camera } = cam; let ratio = 1, place = null, token = 0, time = 0, frames = 0, slow = 0, stop = null;
  const ready = new Map(); // places that are made already: the land of the world one is in, and the last dungeon. By seed and id: { zone, view }
  const placeKey = (seed, id) => `${seed}/${id}`, landOf = (seed) => ready.get(placeKey(seed, 'land'))?.zone;
  const drop = (key) => { ready.get(key)?.view?.dispose(); ready.delete(key); };
  /** Works out a place. The slow parts come one by one, so that there can be a picture in between. */
  function* making(seed, id) {
    const key = placeKey(seed, id); for (const k of [...ready.keys()]) if (!k.startsWith(`${seed}/`) || (id !== 'land' && k !== key && !k.endsWith('/land') && ready.get(k).zone !== place?.zone)) drop(k);
    if (!landOf(seed)) { ready.set(placeKey(seed, 'land'), { zone: createLand(seed), view: null }); yield; } const land = landOf(seed);
    let it = ready.get(key); if (!it) { const door = land.dungeons.find((d) => d.id === id); if (!door) throw new Error('There is no such place.'); it = { zone: createDungeon(seed, { ...door, out: land.exits.find((e) => e.to === id)?.out ?? {} }), view: null }; ready.set(key, it); yield; }
    if (!it.view) { it.view = id === 'land' ? createLandView(renderer, it.zone) : createCaveView(renderer, it.zone); it.own = new Set(it.view.scene.children); yield; }
    if (it.zone.gate) { it.zone.gate.wall.off = false; } it.view.setGrass?.({ low: 0.35, medium: 0.7 }[settings.detail] ?? 1);
  }
  function resize() { const most = { low: 0.7, medium: 1, high: 1.6 }[settings.detail] ?? 1; ratio = Math.min(devicePixelRatio, most) * (game.scale ?? 1); renderer.setPixelRatio(1); const x = Math.max(2, Math.round(innerWidth * ratio)), y = Math.max(2, Math.round(innerHeight * ratio)); renderer.setSize(x, y, false); post.resize(x, y, 1); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); game.size = [x, y]; }

  const game = {
    me: null, renderer, camera, cam, place: null, world: null, scale: 1, talking: null, locked: null, lockOn: true,
    get hero() { return net.hero; }, id: () => net.account, time: () => time,
    /** Goes into a part of a world. at: { x, z, yaw } to arrive there instead of at its entrance. */
    async enter(world, zoneId, at = null, walked = false) {
      const mine = ++token; if (!walked) ui.loading(zoneId === 'land' ? `Shaping ${world.name}` : 'Going down'); ui.near(null); if (!walked) await pause(); leavePlace(); const seed = world.seed;
      for (const _ of making(seed, zoneId)) { if (!walked) await pause(); if (mine !== token) return; } const { zone, view } = ready.get(placeKey(seed, zoneId));
      const aside = net.alone || at || zoneId !== 'land' ? 0 : (Math.random() - 0.5) * 5, spot = at ?? { ...zone.spawn, x: zone.spawn.x + Math.cos(zone.spawn.yaw ?? 0) * aside, z: zone.spawn.z - Math.sin(zone.spawn.yaw ?? 0) * aside }, y = zone.floor(spot.x, spot.z, zone.height(spot.x, spot.z) + 2, 0.4);
      await net.act('enter', { world: world.id, zone: zoneId, hero: net.heroId, state: JSON.stringify([spot.x, y, spot.z, spot.yaw ?? 0, 0]) }); if (mine !== token) return;
      if (game.world?.id !== world.id) game.goal = null; game.world = world; build(zone, zoneId, view, { ...spot, y }); await net.watchZone(world.id, `${world.id}/${zoneId}`); if (mine !== token) return; for (const r of net.rows('actors')) onActor(r); for (const r of net.rows('foes')) onFoe(r); gates();
      spread(); await wear(); if (!walked) await pause(); cam.snap(walked ? at.look : spot.yaw ?? 0); if (walked) { cam.pitch = at.pitch; game.me.speed = at.speed; } view.update(time); view.prepare(camera, game.me, 1, innerHeight); ui.loading(null); ui.arrive(zone, world, walked && zoneId === 'land'); audio.sound(zone.kind === 'cave' ? 'rumble' : 'open', null, { gain: 0.4 }); loop();
    },
    leave() { token++; leavePlace(); for (const k of [...ready.keys()]) if (!k.endsWith('/land')) drop(k); else { ready.get(k).view?.dispose(); ready.get(k).view = null; } game.world = null; },
    dress: () => wear(), resize, picture: () => { draw(0); return canvas.toDataURL('image/jpeg', 0.8); },
    use, near: () => near, frame: (dt) => frame(dt), place_: () => place, lock(on) { game.lockOn = on; if (!on) game.locked = null; },
  };

  // ---------------------------------------------------------------- A place
  function build(zone, zoneId, view, spot) {
    const { scene } = view, effects = createEffects(scene, zone);
    const w = place = game.place = {
      zone, view, scene, effects, me: null, talking: null, sound: audio.sound, time: () => time, id_: zoneId,
      say: (t) => ui.toast(t), text: (at, t, color, big) => ui.number(at, t, color, big), deny: (what, why) => { ui.deny(what); audio.ui('off'); if (why) ui.toast(why); return false; },

      shake: (v) => { if (settings.shake) cam.shake = Math.min(1.2, Math.max(cam.shake, v)); }, rumble: (...a) => { if (settings.rumble) input.rumble(...a); }, camYaw: () => cam.yaw, paused: () => ui.busy() && net.alone,
      cast: (d) => net.send('cast', { d }), ask: (kind, data) => net.send(kind, data), row: (id) => net.row('foes', `${game.world.id}/${zoneId}/${id}`), near: (keeper) => { const a = net.row('actors', keeper); return !!a && a.zone === `${game.world.id}/${zoneId}` && (keeper === net.account || (others.get(keeper) && Date.now() - others.get(keeper).at < 4500)); },
      others: () => others.list(), spend: (id) => net.act('useItem', { id }), friend: (id) => others.get(id), aim: () => game.locked, target, fell, fallen: (f) => { gates(); if (f.kindOf.boss) { ui.big(`${f.kindOf.name} has fallen`); audio.ui('pay'); w.shake(1); } },
      aura: () => (others.list().some((o) => Math.hypot(o.x - w.me.x, o.z - w.me.z) < 12) ? 0.04 : 0), home, petsNear: () => foes.pets.list.length > 0, pets: null,
    };
    w.id = () => net.account; const me = game.me && !game.me.dead ? game.me : new Me(w); me.world = w; me.reset(); w.me = game.me = me; me.blessing = 0; me.become(net.hero); me.place(spot.x, spot.y, spot.z, spot.yaw ?? 0); if (me.hp <= 0) me.hp = me.stat('hp') * 0.6;
    const others = (w.people = createOthers(scene, w)), foes = (w.foes = createFoes(w)), folk = (w.folk = createFolk(scene, zone, w)); w.pets = foes.pets; w.powers = createPowers(w); w.reticle = new Reticle(scene); game.locked = null; w.blows = 0; w.tell = 0; w.opened = new Set((net.hero.chests[game.world.id] ?? []).filter((k) => k.startsWith(`${zoneId}.`)).map((k) => k.slice(zoneId.length + 1)));
    blessing();
  }
  function blessing() { if (place) { place.me.blessing = 0.08 * (net.row('marks', `${game.world.id}/town:shrine`)?.value ?? 0); } }
  function leavePlace() { stop?.(); stop = null; if (!place) return; place.foes.clear(); place.people.clear(); place.folk.clear(); if (figure) { place.scene.remove(figure.root); figure.dispose(); figure = null; } if (mount) { place.scene.remove(mount.root); mount.dispose(); mount = null; } const { scene } = place, own = [...ready.values()].find((r) => r.view === place.view)?.own; for (const o of [...scene.children]) if (own && !own.has(o)) { scene.remove(o); o.traverse((q) => { if (q.userData.own) { q.geometry?.dispose(); q.material?.dispose?.(); } }); } place = game.place = null; near = null; ui.clear(); }
  let figure = null, worn = '', form = null, dressing = 0;
  async function wear() { if (!place) return; const look = formLook(net.hero.look, form), text = JSON.stringify(look), at = place, mine = ++dressing; if (figure && text === worn) return; await loadLook(look); if (at !== place || mine !== dressing) return; if (figure) { place.scene.remove(figure.root); figure.dispose(); } figure = createCharacter(look); worn = text; place.me.tall = figure.tall; place.scene.add(figure.root); }
  let mount = null;
  /** The horse under the hero, and how far up that puts them. */
  function riding(me, dt) {
    const color = me.hp > 0 && !me.gliding ? me.buffs.find((b) => b.mount)?.mount : null; if (mount && mount.color !== color) { place.scene.remove(mount.root); mount.dispose(); mount = null; } if (!color) return 0;
    if (!mount) { mount = Object.assign(createMount(color), { color }); place.scene.add(mount.root); } const size = me.big ?? 1, up = (mount.pose(me.speed, dt, me.grounded) + SADDLE) * size; mount.root.scale.setScalar(size); mount.root.position.set(me.x, me.y, me.z); mount.root.rotation.y = me.yaw; mount.root.visible = !me.hidden(); return up;
  }
  /** The levels of everyone in here. The foes go by them. */
  function spread() { const all = [levelOf(net.hero), ...place.people.list().map((o) => o.level ?? 1)]; place.zone.span = [Math.min(...all), Math.max(...all)]; }
  /** Makes the dungeon whose mouth is near, a bit at a time, so that one can simply walk in. */
  let maker = null;
  function foresee() {
    const { me, zone } = place, { seed } = game.world; if (maker) { const m = maker; maker = { ...m, rest: m.rest - 1 }; if (maker.rest > 0) return; maker.rest = 2; if (m.seed !== seed || m.work.next().done) maker = null; return; }
    const door = zone.exits.filter((e) => Math.hypot(e.x - me.x, e.z - me.z) < 34).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; if (door && !ready.get(placeKey(seed, door.to))?.view) maker = { seed, rest: 2, work: making(seed, door.to) };
  }
  /** Walking through a mouth: on the other side one goes on the same way. */
  function thresholds() {
    const { me, zone } = place; if (me.hp <= 0 || net.moving || me.ride) return; const way = (e) => [Math.sin(e.yaw), Math.cos(e.yaw)];
    for (const e of zone.exits) {
      const [ix, iz] = way(e), dx = me.x - e.x, dz = me.z - e.z, deep = dx * ix + dz * iz; if (deep < -0.85 || deep > 3 || Math.abs(dx * iz - dz * ix) > 3 || Math.abs(me.y - e.y) > 4) continue;
      const world = game.world, from = place.id_, side = Math.max(-1, Math.min(1, dx * iz - dz * ix)), { yaw, speed } = me, look = cam.yaw, { pitch } = cam; net.moving = true; ui.shade(true); audio.sound('whoosh', null, { gain: 0.3 });
      setTimeout(async () => {
        try {
          for (const _ of making(world.seed, e.to)); const { zone: next } = ready.get(placeKey(world.seed, e.to)), o = next.exits.find((q) => q.to === from) ?? next.exits[0], [ox, oz] = way(o), turn = o.yaw - e.yaw - Math.PI;
          await game.enter(world, e.to, { x: o.x - ox * 3 - oz * side, z: o.z - oz * 3 + ox * side, yaw: wrap(yaw + turn), look: wrap(look + turn), pitch, speed }, true);
        } catch (x) { console.error(x); ui.toast(x.message || 'That did not work.'); game.onKicked?.(); } finally { net.moving = false; ui.shade(false); }
      }, 190);
      return;
    }
  }
  /** The seal of a lair is gone once its guards have fallen. */
  function gates() { const z = place?.zone; if (!z?.gate || z.gate.wall.off) return; const now = Date.now(), all = place.foes.packs.filter((p) => z.seals.includes(p.id)).flatMap((p) => p.members); if (all.length && all.every((m) => { const r = place.row(m.id); return r && r.dead > now; })) { z.gate.wall.off = true; if (time - (place.since ??= time) > 0.5) { ui.big('The way to the lair is open'); audio.ui('rise'); place.shake(0.8); } } }

  // ---------------------------------------------------------------- From the server
  function onActor(r) { if (!place || r.zone !== `${game.world.id}/${place.id_}` || r.id === net.account) return; const fresh = !place.people.get(r.id); place.people.row(r); if (fresh) { ui.toast(`${r.name} is here.`); audio.ui('accept'); } }
  function onFoe(r) { if (place && r.zone === `${game.world.id}/${place.id_}`) { place.foes.row(r); if (r.dead) gates(); } }
  const zoneId = () => (place ? `${game.world.id}/${place.id_}` : '');
  net.on('actors', (row, old) => {
    if (!place) return; const id = (row ?? old).id, stays = row?.zone === zoneId();
    if (id === net.account) { if (!stays && !net.moving) game.onKicked?.(); return; }
    if (stays) onActor(row); else if (place.people.get(id)) { ui.toast(`${place.people.get(id).name} has left.`); place.people.gone(id); }
  });
  net.on('foes', (row, old) => { if (row) onFoe(row); else if (old && place && old.zone === zoneId()) place.foes.lost(old.id.slice(old.zone.length + 1)); });
  net.on('marks', () => blessing());
  net.on('casts', (row) => {
    if (!row || !place || row.zone !== `${game.world.id}/${place.id_}` || Date.now() - row.at > 6000) return; const d = JSON.parse(row.data);
    if (d.k === 'gain') { if (d.to === net.account) gain(d); return; } if (d.k === 'fx') return place.foes.shake(d.list, row.from); if (d.k === 'built') return ui.big(`${d.by} had something built in town`);
    if (row.from === net.account) return; if (d.k === 'foe') place.foes.wind(d); else if (d.k === 'wave') ui.toast(`${place.people.get(row.from)?.name ?? 'Someone'} waves.`); else place.powers.see(d, row.from);
  });
  net.on('heroes', (row) => { if (row && row.id === net.heroId && game.me && place) { game.me.become(net.hero); wear(); ui.hero(); } });
  function gain(d) { const me = game.me; if (d.at) place.effects.gold({ x: d.at[0], z: d.at[1], y: place.zone.height(d.at[0], d.at[1]) }, Math.min(12, 2 + Math.round(d.gold / 6))); if (me.stat('killheal') && d.at) me.heal(me.stat('killheal'), true); if (me.has('killspeed') && d.at) me.fast = me.base.killspeed;
    if (d.at && me.base.killcool) for (const id in me.cool) me.cool[id] = Math.max(0, me.cool[id] - me.base.killcool); if (d.at && me.base.killburst && place) place.powers.burst({ x: d.at[0], z: d.at[1], y: place.zone.floor(d.at[0], d.at[1], me.y + 2) }, 3.4, me.base.killburst * me.base.scale, 'shadow'); ui.gain(d); audio.sound('pickup', null, { gain: 0.5 }); if (d.finds) audio.ui('pay'); }

  // ---------------------------------------------------------------- Aiming
  /** Who a blow or a shot goes for: the one locked on, or whoever is about where the hero looks. */
  function target(me, r) {
    const l = game.locked; if (l && l.hp > 0 && Math.hypot(l.x - me.x, l.z - me.z) < r + 6) return l; let best = null, much = 1e9; const near = r <= 7, wide = near ? 1.1 : 0.3; // a mild help, no more
    for (const f of place.foes.near(me.x, me.z, r)) { const dx = f.x - me.x, dz = f.z - me.z, d = Math.hypot(dx, dz) - f.r; if (d > r) continue; const a = Math.abs(wrap(Math.atan2(-dx, -dz) - (near ? me.yaw : cam.yaw))), side = near ? a : Math.max(0, a - Math.atan2(f.r, d + 0.5)); if (side > wide && !(near && d < 1)) continue; const v = d * (near ? 1 : 0.25) + side * (near ? 1.5 : 24); if (v < much) { much = v; best = f; } }
    return best;
  }
  function locking() {
    const me = place.me; if (!me.has('lock') || me.hp <= 0) { game.locked = null; return; } if (input.pressed('lock')) { game.lockOn = !game.lockOn || !game.locked ? !(game.locked && game.lockOn) : false; if (!game.lockOn) game.locked = null; else game.manual = 0; }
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
    if (friend) near = { kind: 'help', friend, text: `Hold to help ${friend.name} up` }; else if (chest) near = { kind: 'chest', chest, text: 'Open the chest' }; else if (glass) near = { kind: 'glass', text: 'Look into the Worldglass', more: 'Travel between worlds' }; else if (who) near = { kind: 'folk', who, text: `Talk to ${who.name}`, more: ui.role(who.role) };
    if (near?.text !== was?.text) ui.near(near);
  }
  let helping = 0;
  function use() {
    if (!near || ui.busy()) return; const n = near;
    if (n.kind === 'chest') { const c = n.chest; if (place.foes.near(c.x, c.z, 9).some((f) => f.target)) return ui.toast('Not while something is after you.'); place.opened.add(c.id); net.act('chest', { id: c.id, level: c.level, boss: !!c.boss }).then(() => { audio.sound('open', c); }).catch((e) => ui.toast(e.message)); place.effects.gold({ x: c.x, y: c.y ?? place.zone.height(c.x, c.z), z: c.z }, 16); place.effects.lift({ x: c.x, y: c.y ?? place.zone.height(c.x, c.z), z: c.z }, 'gold'); }
    if (n.kind === 'glass') ui.open('worlds'); if (n.kind === 'folk') { place.talking = n.who; audio.sound('talk', n.who, { pitch: 0.9 + ((n.who.seed ?? 0) % 7) * 0.07 }); ui.talk(n.who, place.folk.says(n.who)); }
  }
  function travel(world, zone, at) { net.moving = true; return game.enter(world, zone, at).catch((e) => { console.error(e); ui.loading(null); ui.toast(e.message || 'That did not work.'); game.onKicked?.(); }).finally(() => { net.moving = false; }); }
  game.travel = travel;
  function fell() { ui.fallen(true); }
  /** Back to where one comes in. */
  function home() { const { me, zone } = place, s = zone.spawn; place.effects.lift(me, 'time'); me.cancel(); me.place(s.x, zone.floor(s.x, s.z, zone.height(s.x, s.z) + 1), s.z, s.yaw ?? 0); me.heal(me.stat('hp')); me.cure(); cam.snap(s.yaw ?? 0); place.effects.lift(me, 'time'); }
  /** Wakes up again after a fall. */
  game.wake = () => { const { me, zone } = place; if (!me.fallen) return; ui.fallen(false); net.act('fell', {}).catch(() => {}); const s = zone.spawn; me.place(s.x, zone.floor(s.x, s.z, zone.height(s.x, s.z) + 1), s.z, s.yaw ?? 0); me.rise(1); place.foes.pets.clear(); cam.snap(s.yaw ?? 0); };

  // ---------------------------------------------------------------- Every frame
  function loop() { stop?.(); let last = performance.now(), on = true; const tick = (now) => { if (!on) return; requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; pace(dt); try { frame(dt); } catch (e) { console.error(e); if (++game.faults > 200) throw e; } }; game.faults = 0; stop = () => { on = false; }; requestAnimationFrame(tick); }
  /** Draws fewer pixels on a computer that cannot keep up. */
  function pace(dt) { frames++; slow += (dt - slow) * 0.03; if (frames % 150 || !settings.adapt) return; const s = game.scale; if (slow > 0.026 && s > 0.55) game.scale = s * 0.85; else if (slow < 0.0125 && s < 1) game.scale = Math.min(1, s * 1.08); if (s !== game.scale) resize(); if (slow > 0.024 && game.scale < 0.75 && place && !place.thin) { place.thin = true; place.view.setGrass?.(0.35); } }
  function frame(dt) {
    if (!place) return; const { me, zone, view, effects, foes, people, folk, powers } = place, busy = ui.busy(), halt = busy && net.alone; input.open = busy; input.update(dt); ui.input(dt); if (!place) return; if (busy) input.still();
    if (!halt) {
      time += dt; if (input.pressed('use')) use(); if (input.pressed('tree')) ui.open('tree'); if (input.pressed('bag')) ui.open('bag'); if (input.pressed('map')) ui.open('map'); if (input.pressed('codex')) ui.open('codex'); if (input.pressed('pause')) ui.open('pause'); if (!place) return;
      if (near?.kind === 'help' && input.held('use')) { helping += dt * (me.stat('rescue') || 1); ui.help(helping / TUNE.revive); if (helping > TUNE.revive) { helping = 0; place.cast({ k: 'help', at: [near.friend.x, near.friend.z], r: 2.5, el: 'life', wake: 1 }); effects.lift(near.friend, 'life'); } } else if (helping) { helping = 0; ui.help(0); }
      const swung = me.attackTime; me.update(dt, input, cam.yaw); if (me.attackTime >= 0 && (swung < 0 || me.attackTime < swung)) place.blows = (place.blows + 1) % 100;
      if (me.hp > 0 && zone.haven(me.x, me.z) && me.potions < me.base.potions) { me.potions = me.base.potions; ui.toast('The potions in your belt are filled up.'); } locking(); foes.update(dt); people.update(dt, time); folk.update(dt, time); powers.update(dt); if (!place) return;
      const turned = me.hp > 0 ? me.buffs.find((b) => b.form)?.form ?? null : null; if (turned !== form) { form = turned; wear(); }
      if (figure) { const grown = (me.buffs.find((b) => b.grow)?.grow ?? 1) * (form?.size === undefined ? growthOf(me.base.hp) : 1); figure.grown ??= 1; if (!figure.fitted) { figure.fitted = true; figure.root.scale.multiplyScalar(me.big ?? grown); figure.grown = me.big ?? grown; } const g = figure.grown + (grown - figure.grown) * Math.min(1, dt * 5); if (Math.abs(g - figure.grown) > 1e-4 || grown !== figure.grown) { figure.root.scale.multiplyScalar(g / figure.grown); figure.grown = g; } me.big = figure.grown; const up = riding(me, dt); figure.pose(up ? Object.assign(Object.create(me), { speed: 0, grounded: true, riding: true }) : me, dt, time); figure.root.position.set(me.x, me.y + up, me.z); figure.root.rotation.y = me.yaw; figure.root.visible = !me.hidden() || Math.sin(time * 9) > 0; }
      for (const c of zone.chests) if (!place.opened.has(c.id) && Math.random() < dt * 3 && Math.hypot(c.x - me.x, c.z - me.z) < 40) effects.trail({ x: c.x + (Math.random() - 0.5), y: zone.height(c.x, c.z) + 0.6 + Math.random() * 0.6, z: c.z + (Math.random() - 0.5) }, 'gold', 1);
      if (foes.near(me.x, me.z, 20).some((f) => f.target && (f.mine ? f.target === me : f.shown > 0))) audio.fight?.(); if (frames % 6 === 0) { look(); spread(); foresee(); } thresholds(); effects.update(dt, time);
      place.tell += dt; if (place.tell > TELL) { place.tell = 0; net.send('move', { s: packState(me, foes.pets.list, place.blows), hp: Math.round(me.hp), most: Math.round(me.stat('hp')) }); }
      me.wet = zone.wet(me.x, me.y, me.z); me.paved = zone.kind !== 'cave' && zone.town && Math.hypot(me.x - zone.town.x, me.z - zone.town.z) < 36; const share = zone.biomes?.(me.x, me.z), top = share && Object.entries(share).sort((a, b) => b[1] - a[1])[0]?.[0];
      audio.update(dt, { x: me.x, y: me.y, z: me.z, look: cam.yaw }, [me, ...people.list(), ...foes.near(me.x, me.z, 22)], { name: zone.kind === 'cave' ? zone.look : zone.haven(me.x, me.z) ? 'village' : top === 'meadow' ? 'village' : top, cave: zone.kind === 'cave', share });
    }
    if (!game.hold) { if (game.backdrop) { game.backdrop.fit(...game.size); game.backdrop.frame(dt); } else draw(dt); } ui.update(dt, time);
  }
  const mark = { pos: new THREE.Vector3(), size: 1 };
  function draw(dt) {
    const { me, zone, view, reticle } = place, l = game.locked; if (!ui.busy() || !net.alone) cam.update(dt, me, input, zone, l ? { x: l.x, y: l.y + l.tall * 0.55, z: l.z, id: l.id } : null);
    if (l) { mark.pos.set(l.x, l.y + l.tall * 0.55, l.z); mark.size = Math.min(2.2, 0.55 + l.tall * 0.3); const h = me.held, k = h ? (h.power >= 1 ? 'both' : ELEMENTS[h.m.el] && ['fire', 'rage', 'gold', 'poison'].includes(h.m.el) ? 'fire' : h.m.el === 'shadow' ? 'both' : 'bolt') : me.power1 > 0 && me.attackTime >= 0 ? (me.power1 >= 1 ? 'both' : 'bolt') : null; if (k) reticle.show(k, h ? h.power : me.power1); }
    for (const list of [place.folk.all, place.foes.all(), place.people.list()]) for (const f of list) { const m = f.model; if (!m?.root.visible) continue; const on = Math.hypot(f.x - me.x, f.z - me.z) < 17; if (m.shades !== on) { m.shades = on; m.root.traverse((o) => { if (o.isMesh && (o.castShadow || o.shades)) { o.shades = true; o.castShadow = on; } }); } } // far away, shadows of people are not worth drawing
    for (const f of place.folk.all) if (f.model?.root.visible && Math.hypot(f.x - camera.position.x, f.z - camera.position.z) < 1.5) f.model.root.visible = false; // someone right in front of the lens
    reticle.update(dt, time, l ? mark : null, !!l, camera); view.update(time); view.prepare(camera, me, dt, game.size[1]); post.view(0, 0, ...game.size); renderer.clear(); renderer.render(view.scene, camera); post.show();
  }
  addEventListener('resize', resize); resize(); loadBodies(HORSE); return game;
}
