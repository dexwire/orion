// A short clip of an ability, played over and over beside the skill tree: the hero does it for real, on a small field with scarecrows. It uses the same rules and effects as the game, so it is always right.
import * as THREE from 'three';
import { createPost } from '../art/post.js';
import { fadeTo } from '../art/veil.js';
import { HORSE, SADDLE, createMount } from '../art/mount.js';
import { loadBodies } from '../art/bodies.js';
import { createCharacter, loadLook } from '../art/character.js';
import { ARMS, dress } from '../rules/arms.js';
import { MOVES, formLook, petLook } from '../rules/moves.js';
import { growthOf, newHero } from '../rules/hero.js';
import { createFrame, createProps } from '../view/frame.js';
import { Zone } from '../world/zone.js';
import { clipOf, knownFor } from './clips.js';
import { createEffects } from './effects.js';
import { createFoes } from './foes.js';
import { createPowers } from './powers.js';
import { createScarecrow } from './scarecrow.js';
import { Me } from './hero.js';

const AHEAD = -Math.PI / 2, pause = () => new Promise((r) => setTimeout(r, 16)), none = () => {};
const SUFFERS = { stun: 'Stunned', sleep: 'Asleep', root: 'Held', slow: 'Slowed', fear: 'Afraid', charm: 'Charmed', blind: 'Blinded', silence: 'Silenced', weak: 'Weakened', soft: 'Hits softer', burn: 'Burning' }, BURNS = { poison: 'Poisoned', blood: 'Bleeding' };
const THROWS = [['shoot', 14, 0.5, 9, 16, { el: 'force' }], ['bite', 14, 0.5, 9, 2.4]];

/** renderer: that of the game. It draws into a corner of the picture, and from there into a canvas of its own. size: how big the picture is. */
export async function createClip(renderer, size) {
  const canvas = document.createElement('canvas'), ink = canvas.getContext('2d'), post = createPost(renderer); await pause();
  const frame = createFrame(renderer, { moodAt: () => ({ share: { meadow: 1 }, snowing: 0, burning: 0, leaves: 0, dust: 0 }) }), { scene, sun } = frame, camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 400); await pause();
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13 }); sun.shadow.camera.updateProjectionMatrix();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8b9a55', roughness: 1 })); ground.receiveShadow = true; scene.add(ground); frame.weather.points.visible = false;
  scene.add(createProps([['oak', -7, -11, 1.1], ['pine', 2, -15, 1.2], ['oak', 11, -12, 1.2], ['pine', 18, -14, 1.3], ['pine', -15, -13, 1.2], ['bush', -3, -7, 0.9], ['bush', 7, -7.5, 1], ['boulder', 12.5, -7, 0.8, 'moss'], ['bush', -9, -7, 1], ['barrel', 3.4, -6.4, 0.9]].map(([kind, x, z, scale, look], i) => ({ kind, x, y: 0, z, yaw: i * 2.1, scale, seed: i % 3, look }))).group); await pause();
  const block = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#8c8375', roughness: 0.95 })), walls = new Map(); block.castShadow = block.receiveShadow = true; block.visible = false; scene.add(block);
  const zone = new Zone({ ground: () => 0, spawn: { x: 0, z: 0, yaw: AHEAD }, caves: [], sections: { open: () => true, at: () => 0, levels: [1] } }), held = new Set(), fresh = new Set(), input = { move: { x: 0, y: 0 }, pressed: (k) => fresh.has(k), held: (k) => held.has(k) || fresh.has(k) };
  const effects = createEffects(scene, zone); await pause(); let time = 0, words = [];
  const w = {
    zone, scene, effects, me: null, talking: null, sound: none, time: () => time, say: none, deny: () => false, shake: none, rumble: none, camYaw: () => AHEAD, camPitch: () => 0.1, cast: none, ask: none, row: none, near: () => false, others: () => [], spend: async () => {}, friend: none, id: () => 'me',
    text(at, text, color, big) { if (/^(Weak|Resists|Missed)$/.test(text) && text !== 'Missed') return; words.push({ text, color, big, age: 0, x: at.x + (Math.random() - 0.5) * 0.3, y: at.y + (at.tall ?? 1.6) + 0.15, z: at.z }); if (words.length > 24) words.shift(); },
    aim: () => null, target: (me, r) => w.foes.closest(me.x, me.z, r), fell: none, deed: none, riding: () => false, fallen: none, barred: none, aura: () => 0, petsNear: () => w.foes.pets.list.length > 0, bodyOf: createScarecrow,
    home() { const { me } = w; effects.lift(me, 'time'); me.cancel(); me.place(0, 0, 0, AHEAD); effects.lift(me, 'time'); },
  };
  effects.spectacle.afflicted = (see) => { for (const f of w.foes.all()) see(f); };
  const foes = (w.foes = createFoes(w)), powers = createPowers(w); w.powers = { ...powers, cast: (m, power) => powers.cast(['blink', 'leap'].includes(m.do) && m.far > 7 ? { ...m, far: 7 } : m, power) }; w.pets = foes.pets;
  let body = { health: 100, bulk: 0 }, plan = null, now = null, hero = null, figure = null, worn = '', form = null, mount = null, t = 0, steps = [], flow = null, drawn = false, turn = 0, view = null, ready = false, wide = [320, 200];

  async function wear() {
    const look = formLook(hero.look, form), text = JSON.stringify(look); if (text === worn && figure) return; const mine = ++turn; await loadLook(look); if (mine !== turn) return;
    if (figure) { scene.remove(figure.root); figure.dispose(); } figure = createCharacter(look); worn = text; w.me.tall = figure.tall; scene.add(figure.root);
  }
  /** Everything from the last time round is gone, and it begins again. */
  function begin() {
    powers.clear(); foes.clear(); for (let i = 0; i < 3; i++) effects.update(4, (time += 4)); words = []; held.clear(); fresh.clear(); input.move.x = input.move.y = 0; t = 0; flow = null;
    const me = (w.me = new Me(w)); me.tall = figure?.tall ?? 1.5; me.become(hero); me.base.mp = me.mp = Math.max(me.base.mp, 160); me.place(0, 0, 0, AHEAD); me.hp = me.stat('hp') * (plan.hurt ?? 1); me.quiet = 0; me.potions = 3; if (hero.owned.includes('dex.wings.fledgling')) me.wind = 100;
    plan.foes.forEach(([x, z], i) => { const r = { id: `s/${i}`, zone: 's', kind: 'raider', level: 1, keeper: 'me', state: JSON.stringify([x, 0, z, -AHEAD, 0]), hp: 1e5, most: 1e5 }; foes.row(r); const f = foes.get(String(i)); Object.assign(f, { plain: true, moves: THROWS, pace: 0, rest: 1e9, look: 1e9, yaw: -AHEAD, tall: 1.75, seed: i * 2, words: {} }); if (plan.low) f.hp = 4e4; });
    for (const c of walls.values()) c.off = true; block.visible = !!plan.block; if (plan.block) { const [x, high] = plan.block; if (!walls.has(x)) walls.set(x, zone.add({ x, z: 0, w: 2.6, d: 4, yaw: 0, top: high, bottom: -1 })); walls.get(x).off = false; block.position.set(x, high / 2, 0); block.scale.set(2.6, high, 4); }
    steps = SHOWS[plan.show](plan).sort((a, b) => a[0] - b[0]);
  }
  const press = (...keys) => () => keys.forEach((k) => fresh.add(k)), go = (x) => () => { input.move.y = x; }, hit = (n = 3, from = 1.4, gap = 0.34) => Array.from({ length: n }, (_, i) => [from + i * gap, press('attack')]);
  const attacks = (i = 0) => () => { const f = foes.all()[i], { me } = w; if (!f || me.hp <= 0) return; const close = Math.hypot(f.x - me.x, f.z - me.z) < 2.6; foes.wind({ id: f.id, i: close ? 1 : 0, at: [f.x, f.z], to: [me.x, me.z], yaw: Math.atan2(f.x - me.x, f.z - me.z) }); };
  const cast = (at = 0.5) => [at, press(now.do ? 's0' : 's1')];
  /** What happens when, by the name of it in clips.js: [seconds, what]. */
  const SHOWS = {
    cast: () => [cast()], again: () => [[0.3, press('s1')], cast(1.7)], chargecast: () => [[0.4, () => { fresh.add('s1'); held.add('s1'); }], [2, () => held.delete('s1')]],
    fight: (p) => [...(now.do ? [cast(0.3)] : []), ...hit(p.time > 4 ? 7 : 5, now.do ? 1.3 : 0.4)], charge: () => [[0.4, () => { fresh.add('attack'); held.add('attack'); }], [2, () => held.delete('attack')]],
    guarded: (p) => [...(now.do ? [cast(0.3)] : []), [now.do ? 1 : 0.4, attacks()], ...(now.last ? [] : [[now.do ? 2.5 : 2, attacks()]]), ...(p.fights ? hit(2, 3.2) : [])],
    heal: (p) => [[0.6, press(p.with ? 's1' : 's0')]], drink: () => [[0.6, () => w.me.useItem('heal')]],
    trap: () => [cast(0.3), [1.5, () => { const f = foes.all()[0], to = now.n > 1 ? powers.traps().sort((a, b) => b.x - a.x)[0] : powers.traps()[0]; if (f && to) flow = (dt) => { if (f.stun > 0 || f.fx.root > 0 || !powers.traps().includes(to)) { flow = null; return; } const dx = to.x - f.x, dz = to.z - f.z, l = Math.hypot(dx, dz); if (l > 0.1) { f.x += (dx / l) * dt * 3.4; f.z += (dz / l) * dt * 3.4; } f.hop = Math.abs(Math.sin(t * 9)) * 0.22; }; }]],
    home: () => [[0.2, go(1)], [1.3, go(0)], cast(1.5)], run: () => [[0.3, go(1)], [0.9, press('jump')], ...(w.me.stat('airjump') ? [[1.25, press('jump')]] : []), [1.8, go(-1)], [2.3, press('jump')], [3.1, go(0)]],
    climb: () => [[0.3, go(1)], [0.7, () => { fresh.add('jump'); held.add('jump'); }], [1, () => { flow = () => { if (w.me.y > plan.block[1] - 0.1 && w.me.x > plan.block[0] - 0.5) { held.delete('jump'); go(0)(); } }; }]],
    fall: () => [[0, () => { const { me } = w; me.y = 6; me.grounded = false; me.vy = 0; me.airTime = 1; if (now.lungs || now.swift || now.wings) me.gliding = true; }], [0.1, go(now.softland && !now.wings ? 0 : 0.6)], [2.2, go(0)]],
    dash: () => [[0.2, go(1)], cast(0.6), [1.3, go(-1)], cast(1.7), [2.4, go(0)]], sneak: () => [cast(0.3), [0.6, go(1)], [1.75, go(0)], ...hit(3, 2.2)],
    glide: () => [[0, () => { const { me } = w; me.y = 6.5; me.grounded = false; me.airTime = 1; }], [0.05, go(1)], cast(0.25), [2.6, go(0)]], fly: () => [cast(0.4), [0.5, () => held.add('jump')], [1.2, go(1)], [1.8, () => held.delete('jump')], [2.4, go(-1)], [3.4, cast()[1]], [3.5, go(0)]],
    dive: () => [[0, () => { const { me } = w; me.y = 7; me.grounded = false; me.airTime = 1; me.gliding = true; }], [0.05, go(0.5)], cast(0.45)], ride: () => [cast(0.3), [1, go(1)], [2, go(-1)], [3, go(1)], [3.8, go(0)]],
    gather: () => [[0.3, () => { const { me } = w; flow = (dt) => { me.bent = t < 1.9; if (me.bent && Math.random() < dt * 14) effects.trail({ x: 0.9, y: 0.3, z: 0 }, 'life', 1.3); }; }], [1.9, () => effects.lift({ x: 0.9, y: 0, z: 0 }, 'life')]],
    pocket: () => [[0.3, () => { const { me } = w; flow = (dt) => { me.bent = t < 1.5; if (me.bent && Math.random() < dt * 10) effects.trail({ x: 1, y: 0.8, z: 0 }, 'gold', 1.2); }; }], [1.5, () => effects.gold({ x: 1, y: 0.3, z: 0 }, 12)]],
    finish: () => [...hit(3, 0.4), [1.35, () => { const f = foes.all()[0], { me } = w; if (!f) return; foes.row({ id: 's/0', zone: 's', dead: 1 }); effects.gold(f, 14); if (me.stat('killheal')) me.heal(me.stat('killheal')); if (me.base.killspeed) me.fast = 3; if (me.base.killburst) powers.burst(f, 3.4, me.base.killburst, 'shadow'); }], ...(now.killspeed ? [[1.8, go(1)], [2.9, go(0)]] : [])],
    glow: () => [[0.5, () => effects.boon(w.me, 'flex', 'gold')], [1.1, () => effects.wide(w.me, 5, 'gold')]],
  };

  function step(dt) {
    const { me } = w; time += dt; t += dt; while (steps.length && steps[0][0] <= t) steps.shift()[1](); flow?.(dt); me.update(dt, input, AHEAD); fresh.clear();
    for (const f of foes.all()) { // what somebody on a pole can do about it
      for (const k in SUFFERS) { const on = f.fx[k] > 0.05; if (on && !f.words[k]) w.text({ x: f.x, y: f.y + 0.5, z: f.z, tall: f.tall }, k === 'burn' ? BURNS[f.burnEl] ?? SUFFERS.burn : SUFFERS[k], '#ffe9a8'); f.words[k] = on; }
      if (f.taunt && !f.words.taunt) { f.words.taunt = true; w.text({ x: f.x, y: f.y + 0.5, z: f.z, tall: f.tall }, 'Taunted', '#ffe9a8'); }
      if (f.fx.fear > 0) { const dx = f.x - me.x, dz = f.z - me.z, l = Math.hypot(dx, dz) || 1; f.x += (dx / l) * dt * 1.6; f.z += (dz / l) * dt * 1.6; f.hop = Math.abs(Math.sin(t * 11)) * 0.2; } else if (!flow && f.hop && !f.attack) f.hop = 0;
      const o = f.fx.charm > 0 && !f.attack && (f.turns = (f.turns ?? 0.5) - dt) < 0 && foes.closest(f.x, f.z, 4, new Set([f])); if (o) { f.turns = 1.6; foes.wind({ id: f.id, i: 1, at: [f.x, f.z], to: [o.x, o.z], yaw: Math.atan2(f.x - o.x, f.z - o.z) }); }
    }
    foes.update(dt); powers.update(dt); effects.turn.yaw = camera.rotation.y; effects.update(dt, time);
    const turned = me.buffs.find((b) => b.form)?.form ?? null; if (turned !== form) { form = turned; wear(); }
    for (const s of words) s.age += dt; words = words.filter((s) => s.age < (s.big ? 1.2 : 1));
    if (figure) {
      const own = form?.size === undefined ? growthOf(body.health + me.base.hp - 100, body.bulk + (me.base.bulk ?? 0)) : 1, grown = (me.buffs.find((b) => b.grow)?.grow ?? 1) * own; if (figure.grown === undefined) { figure.born = figure.root.scale.x; figure.grown = grown; } figure.grown += (grown - figure.grown) * Math.min(1, dt * 5); figure.root.scale.setScalar(figure.born * figure.grown); me.big = figure.grown;
      const color = me.buffs.find((b) => b.mount)?.mount ?? null; if (mount && mount.color !== color) { scene.remove(mount.root); mount.dispose(); mount = null; } if (color && !mount) { mount = Object.assign(createMount(color), { color }); scene.add(mount.root); }
      let up = 0; if (mount) { up = (mount.pose(me.speed, dt, me.grounded) + SADDLE) * me.big; mount.root.scale.setScalar(me.big); mount.root.position.set(me.x, me.y, me.z); mount.root.rotation.y = me.yaw; }
      figure.pose(up ? Object.assign(Object.create(me), { speed: 0, grounded: true, riding: true }) : me, dt, time); figure.root.position.set(me.x, me.y + up, me.z); figure.root.rotation.y = me.yaw; fadeTo(figure.root, me.hidden() ? 0.42 : 1, dt);
    }
  }
  /** Keeps everybody in the picture, without running after every step. */
  function look(dt) {
    const { me } = w, all = [me, ...foes.all(), ...foes.pets.list], low = Math.min(...all.map((f) => f.x)), high = Math.max(...all.map((f) => f.x)), tall = Math.max(2.4, me.y + 2.2 * (me.big ?? 1), plan.block ? plan.block[1] + 1 : 0);
    const want = { x: (low + high) / 2, y: tall * (tall > 4 ? 0.56 : 0.47), span: Math.max(4.4, high - low + 2.3, tall * camera.aspect * (tall > 4 ? 1.35 : 1.2), plan.block ? plan.block[0] + 3 : 0) }; if (plan.block) want.x = plan.block[0] / 2; if (!view) view = want; else { const k = 1 - Math.exp(-(tall > 4 ? 6 : 3.2) * dt); for (const q in want) view[q] += (want[q] - view[q]) * k; }
    const far = view.span / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.aspect + 1.2; camera.position.set(view.x - far * 0.3, view.y + far * 0.3, far * 0.91); camera.lookAt(view.x, view.y, 0);
  }
  const spot = new THREE.Vector3();
  function write() {
    const [x, y] = wide, unit = y / 200; ink.textAlign = 'center'; ink.lineJoin = 'round';
    for (const s of words) { spot.set(s.x, s.y + s.age * 0.6, s.z).project(camera); const big = (s.big ? 21 : /\d/.test(s.text) ? 16 : 12) * unit; ink.globalAlpha = Math.min(1, (1.1 - s.age) * 3); if (ink.globalAlpha <= 0) continue; ink.font = `700 ${big}px 'Alegreya Sans', sans-serif`; ink.lineWidth = big * 0.24; ink.strokeStyle = 'rgba(16,20,16,0.85)'; const at = [(spot.x * 0.5 + 0.5) * x, Math.max(big, (0.5 - spot.y * 0.5) * y)]; ink.strokeText(s.text, ...at); ink.fillStyle = s.color; ink.fillText(s.text, ...at); }
    ink.globalAlpha = 1; const { me } = w; if (plan.hurt < 1 || plan.show === 'guarded') { spot.set(me.x, me.y + (me.tall ?? 1.5) * (me.big ?? 1) + 0.35, me.z).project(camera); const l = 44 * unit, at = [(spot.x * 0.5 + 0.5) * x - l / 2, (0.5 - spot.y * 0.5) * y]; ink.fillStyle = 'rgba(16,20,16,0.75)'; ink.fillRect(at[0] - unit, at[1] - unit, l + 2 * unit, 6 * unit); ink.fillStyle = '#7ad66a'; ink.fillRect(...at, l * Math.max(0, Math.min(1, me.hp / me.most)), 4 * unit); }
  }
  function draw(dt) {
    const sharp = Math.min(devicePixelRatio, 1.75), [mostX, mostY] = size(), css = canvas.clientWidth || 320, k = Math.min(1, mostX / (css * sharp), mostY / (css * 0.625 * sharp)), x = Math.round(css * sharp * k), y = Math.round(x * 0.625);
    if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; post.resize(x, y, 1); wide = [x, y]; camera.aspect = x / y; camera.updateProjectionMatrix(); }
    look(dt); camera.updateMatrixWorld(); frame.prepare(camera, { x: view.x, y: 0, z: 0 }, dt, y); post.view(0, 0, x, y); renderer.clear(); renderer.render(scene, camera); post.show();
    ink.drawImage(renderer.domElement, 0, mostY - y, x, y, 0, 0, x, y); write(); renderer.setRenderTarget(null); renderer.clear();
  }
  let asked = 0;
  return {
    canvas, get id() { return now?.id ?? null; }, get plan() { return plan; }, world: w, time: () => t,
    /** Plays an ability, with this hero: only their look and what they hold count. */
    async play(id, { look: { health = 100, bulk = 0, ...own }, arm = null }) {
      const mine = ++asked, next = clipOf(id); ready = drawn = false; canvas.classList.remove('on'); if (!next) return false;
      const holds = next.arm ?? (ARMS[arm] && next.show !== 'run' ? arm : null), owned = knownFor(id, next, holds), wings = own.wings ?? (owned.some((k) => k.startsWith('dex.wings.')) ? 'usual' : null), m = MOVES.get(id), better = next.with && MOVES.get(next.with);
      if (m.do && ['glide', 'fly', 'dive'].includes(m.move)) owned.push('dex.wings.fledgling');
      const made = dress({ ...newHero('', own), look: { ...own, wings }, owned, nodes: [], arm: holds, slots: [id, next.with ?? null, null, null, null, null] }), pet = [m, better].find((q) => q?.pet), turned = m.form && formLook(made.look, m.form);
      await Promise.all([loadLook(made.look), turned && loadLook(turned), pet && loadLook(petLook(pet.pet, made.look)), m.mount && loadBodies(HORSE)].filter(Boolean)); if (mine !== asked) return false;
      plan = next; now = m; hero = made; body = { health, bulk }; form = null; w.me ??= new Me(w); await wear(); if (mine !== asked) return false; view = null; begin();
      for (let i = 0; i < 4; i++) step(0.016); await pause(); if (mine !== asked) return false; look(1); post.warm(scene, camera); ready = true; return true;
    },
    step, draw, // for looking at many of them quickly
    stop() { asked++; ready = false; now = null; canvas.classList.remove('on'); },
    frame(dt) { if (!ready || dt <= 0) return; if (t > plan.time) { begin(); } dt = Math.min(0.05, dt); const n = dt > 0.022 ? 2 : 1; for (let i = 0; i < n; i++) step(dt / n); draw(dt); if (!drawn) { drawn = true; canvas.classList.add('on'); } },
  };
}
