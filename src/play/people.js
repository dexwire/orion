// Everyone who is neither the hero nor a foe: the heroes of other players, and the folk of towns and villages.
import { ACT_NAMES, swingOfArm } from '../art/manner.js';
import { SADDLE, createMount } from '../art/mount.js';
import { ARMS } from '../rules/arms.js';
import { growthOf } from '../rules/hero.js';
import { SPIRIT, fadeTo, veil } from '../art/veil.js';
import { formLook, petLook } from '../rules/moves.js';
import { MASTERS } from '../rules/quests.js';
import { CREATURES, PARTS, COLORS, createCharacter, loadLook, plainLook } from '../art/character.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const still = () => ({ kind: 'player', weapon: 0, combo: 0, x: 0, y: 0, z: 0, yaw: 0, speed: 0, vy: 0, grounded: true, gliding: false, airJumps: 0, attackTime: -1, blockedFlash: 0, charge: 0, domeless: 0, stun: 0, down: 0, stats: { downTime: 3 }, freeze: 0, hearts: 5, dash: 0, dashKind: 'dash', dashX: 0, dashZ: 0, spin: 0, act: null, actTime: 0, actOut: -1, tall: 1.5, r: 0.4 });
const round = (v) => Math.round(v * 100) / 100;

/** What a hero has turned into, for a while: a row like those of helpers. */
const changed = (me, ping) => { const f = me.buffs.find((b) => b.form)?.form, g = me.buffs.find((b) => b.grow)?.grow ?? 1, m = me.buffs.find((b) => b.mount)?.mount ?? 0; return f || g !== 1 || m || ping ? [['@', f ? [f.kind, f.size, f.skin] : 0, g, m, ping ?? 0]] : []; };
/** How a hero is told to others, a few times a second. */
export const packState = (me, pets, blows, ping) => JSON.stringify([round(me.x), round(me.y), round(me.z), round(me.yaw), round(me.speed), (me.grounded ? 1 : 0) | (me.gliding ? 2 : 0) | (me.dash > 0 ? 4 : 0) | (me.blocking ? 8 : 0) | (me.hp <= 0 ? 16 : 0) | (me.dashKind === 'hop' ? 32 : 0) | (me.hidden() ? 64 : 0) | (me.act ? 128 : 0) | ((ACT_NAMES.indexOf(me.act) + 1) << 11) | (me.held ? 512 : 0) | (me.sneak ? 1024 : 0), blows, me.combo, ...changed(me, ping), ...pets.slice(0, 7).map((p) => [p.sort, round(p.x), round(p.y), round(p.z), round(p.yaw)])]);

/** The heroes of friends in this place. rows: what the server says of them. */
export function createOthers(scene, w) {
  const all = new Map();
  const dress = (o) => { const text = o.lookText; loadLook(JSON.parse(text)).then(() => { if (o.lookText !== text || !all.has(o.id)) return; const old = o.model; o.model = createCharacter(JSON.parse(text)); o.tall = o.model.tall; scene.add(o.model.root); if (old) { scene.remove(old.root); old.dispose(); } }).catch((e) => console.error(e)); };
  const drop = (o) => { if (o.horse) { scene.remove(o.horse.root); o.horse.dispose(); o.horse = null; } for (const m of [o, ...(o.pets ?? [])]) if (m.model) { scene.remove(m.model.root); m.model.dispose(); } };
  return {
    list: () => [...all.values()], get: (id) => all.get(id),
    row(r) {
      let o = all.get(r.id); if (!o) { o = Object.assign(still(), { id: r.id, blows: null, pets: [], fresh: true }); all.set(r.id, o); }
      let s; try { s = JSON.parse(r.state); } catch { s = null; } o.name = r.name; o.hp = r.hp; o.most = r.most; o.at = Date.now();
      const now = s?.find((q) => q?.[0] === '@'), { level, bulk, ...base } = JSON.parse(r.look), look = now?.[1] ? JSON.stringify(formLook(base, { kind: now[1][0], size: now[1][1], skin: now[1][2] ?? undefined })) : JSON.stringify(formLook(base, null)); o.grow = (now?.[2] ?? 1) * (now?.[1] && now[1][1] !== undefined && now[1][1] !== null ? 1 : growthOf(r.most, bulk)); o.mount = now?.[3] ?? 0; if (s) o.ping = now?.[4] || null; o.own = base;
      o.level = level ?? 1; if (look !== o.lookText) { o.lookText = look; o.weapon = base.weapon ?? 0; dress(o); }
      if (!s) return; o.to = { x: s[0], y: s[1], z: s[2], yaw: s[3], speed: s[4] }; const b = s[5] ?? 1; o.bits = b; if (o.fresh) { Object.assign(o, o.to); o.fresh = false; } o.vx = -Math.sin(s[3]) * s[4]; o.vz = -Math.cos(s[3]) * s[4];
      if (o.blows !== null && s[6] !== o.blows) { o.attackTime = 0; if (!ARMS[o.weapon]?.far) { const [name, pitch = 1] = swingOfArm(o.weapon); w.sound(name, o, { pitch, gain: 0.7 }); } } o.blows = s[6]; o.combo = s[7] ?? 0; o.petRows = s.slice(8).filter((q) => q[0] !== '@');
    },
    gone(id) { const o = all.get(id); if (o) { all.delete(id); drop(o); } },
    update(dt, time) {
      for (const o of all.values()) {
        if (!o.to) continue; const d = Math.hypot(o.to.x - o.x, o.to.z - o.z), k = d > 8 ? 1 : 1 - Math.exp(-11 * dt), b = o.bits;
        o.x += (o.to.x - o.x) * k; o.y += (o.to.y - o.y) * k; o.z += (o.to.z - o.z) * k; o.yaw = wrap(o.yaw + wrap(o.to.yaw - o.yaw) * (1 - Math.exp(-12 * dt))); o.speed = damp(o.speed, o.to.speed, 10, dt); o.grounded = !!(b & 1); o.gliding = !!(b & 2); o.dash = b & 4 ? 0.2 : 0; o.dashKind = b & 32 ? 'hop' : 'dash'; o.blocking = !!(b & 8); o.sneak = !!(b & 1024); o.down = b & 16 ? 1.6 : Math.max(0, o.down - dt); o.act = b & 128 ? ACT_NAMES[(b >> 11) - 1] ?? 'cast' : null; o.actOut = b & 512 ? -1 : o.act ? Math.max(0, o.actOut) + dt : -1; o.actTime += dt; o.vy = o.grounded ? 0 : (o.to.y - o.y) * 5;
        if (o.attackTime >= 0 && (o.attackTime += dt) > 0.75) o.attackTime = -1;
        if (o.model) { o.model.root.visible = true; fadeTo(o.model.root, b & 64 ? 0.24 : 1, dt); if (o.horse) fadeTo(o.horse.root, b & 64 ? 0.24 : 1, dt); const was = o.model.grown ?? 1, size = was + ((o.grow ?? 1) - was) * Math.min(1, dt * 5); if (Math.abs(size - was) > 1e-4) { o.model.root.scale.multiplyScalar(size / was); o.model.grown = size; o.tall = o.model.tall * size; } const horse = o.hp > 0 && !o.gliding ? o.mount || null : null; if (o.horse && o.horse.color !== horse) { scene.remove(o.horse.root); o.horse.dispose(); o.horse = null; } if (horse && !o.horse) { o.horse = Object.assign(createMount(horse), { color: horse }); scene.add(o.horse.root); }
          let up = 0; if (o.horse) { const size = o.model.grown ?? 1; up = (o.horse.pose(o.speed, dt, o.grounded) + SADDLE) * size; o.horse.root.scale.setScalar(size); o.horse.root.position.set(o.x, o.y, o.z); o.horse.root.rotation.y = o.yaw; o.hooves = o.horse.hooves; } o.model.pose(up ? Object.assign(Object.create(o), { speed: 0, grounded: true, riding: true }) : o, dt, time); o.model.root.position.set(o.x, o.y + up, o.z); o.model.root.rotation.y = o.yaw; }
        const rows = o.petRows ?? []; while (o.pets.length > rows.length) { const p = o.pets.pop(); drop(p); }
        rows.forEach(([sort, x, y, z, yaw], i) => { let p = o.pets[i]; if (!p || p.sort !== sort) { if (p) drop(p); p = o.pets[i] = Object.assign(still(), { sort, x, y, z }); const look = petLook(sort, o.own); if (look) loadLook(look).then(() => { if (o.pets[i] === p) { p.weapon = look.weapon ?? 0; p.model = createCharacter(look); scene.add(p.model.root); } }); } const q = 1 - Math.exp(-9 * dt); p.speed = damp(p.speed, Math.hypot(x - p.x, z - p.z) * 5, 8, dt); p.x += (x - p.x) * q; p.y += (y - p.y) * q; p.z += (z - p.z) * q; p.yaw = wrap(p.yaw + wrap(yaw - p.yaw) * q); if (p.model) { if (sort === 'ghost') veil(p.model.root, SPIRIT[0], SPIRIT[1]); p.model.pose(p, dt, time); p.model.root.position.set(p.x, p.y, p.z); p.model.root.rotation.y = p.yaw; } });
      }
    },
    clear() { for (const o of all.values()) drop(o); all.clear(); },
  };
}

// ---------------------------------------------------------------- Folk

export const ROLES = { tailor: 'Tailor', trader: 'Trader', hatter: 'Hatter', steward: 'Steward', crier: 'Town crier', elder: 'Elder', keeper: 'Quest giver', warden: 'Warden', guide: 'Guide', master: 'Master', folk: '' };
/** What somebody does, in words. */
export const roleOf = (f) => (f.role === 'master' ? `Master of ${MASTERS[f.disc][0]}` : ROLES[f.role] ?? '');
const OUTFIT = { tailor: { outfit: 'coat', cloth: '#3f6a8a' }, trader: { weapon: 3, cloth: '#7a4ab0' }, hatter: { hat: 'tophat', cloth: '#b84a8a' }, steward: { outfit: 'royal', hat: 'crown', cloth: '#a8323a', size: 3 }, crier: { hat: 'pirate', cloth: '#3f7fc4' }, elder: { weapon: 3, cloth: '#3f8a4a' }, keeper: { outfit: 'coat', hat: 'cowboy', weapon: 2, cloth: '#4f7a4a' }, master: { outfit: 'robe', cloth: '#b0342c', size: 3 }, warden: { outfit: 'plate', weapon: 1, cloth: '#4a5f8a', size: 3 } };
const ROBES = { str: '#b0342c', dex: '#c8922c', con: '#4a7a4a', int: '#3f6ab0', wis: '#2f8a7a', cha: '#b84a8a', mag: '#6a45b0', wpn: '#5a5f6a', cra: '#8a5a34' };
const LINES = [
  ['Lovely day for it. Whatever it is.', 'They open one gate at a time. Do enough for the quest giver outside, and the next one is for sale.', 'Nobody is born with a sword. You learn one thing, then the next.'], ['They say the mirror in the castle shows other worlds. Friends step right out of it.', 'If a circle on the ground turns red, do not stand in it. That is all I know about fighting.'],
  ['Two or three foes at once is plenty for a start. Come back when you know more.', 'Whatever you learn about a weapon makes it better. Hold on to one for a while.'], ['Wings? You grow them, if you have done enough. Or so I heard.', 'The big ones made of stone take a while to get up. That is when you hit them.'], ['The steward will build you anything, for gold.', 'The trader sells things that go bang. Good for when you are in over your head.'],
];
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function folkLook(f) {
  const rand = random(f.seed ?? 1), pick = (l) => l[Math.floor(rand() * l.length)], c = f.kin ? CREATURES.find((k) => k.id === f.kin) : pick(CREATURES.filter((k) => k.id !== 'golem')), look = { kind: c.id, skin: pick(c.tones), cloth: pick(COLORS), hairColor: pick(COLORS.slice(0, 15)), size: 1 + Math.floor(rand() * 3), weapon: 0 };
  if (rand() < 0.6) look.hair = pick(PARTS.hair.filter((h) => !/mohawk|spik/.test(h))); if (rand() < 0.3) look.beard = pick(PARTS.beard); return plainLook({ ...look, ...(OUTFIT[f.role] ?? {}), ...(f.disc && { weapon: MASTERS[f.disc][2], cloth: ROBES[f.disc] }) });
}
export function createFolk(scene, zone, w) {
  const all = zone.folk.map((f) => Object.assign(still(), { ...f, y: f.y ?? zone.floor(f.x, f.z, zone.height(f.x, f.z) + 0.8), home: { x: f.x, z: f.z, yaw: f.yaw }, wait: 1 + Math.random() * 4, goal: null, quiet: true, line: 0 })); let busy = false;
  const show = (f) => { busy = true; f.coming = true; const look = folkLook(f); loadLook(look).then(() => { f.model = createCharacter(look); f.tall = f.model.tall; if (f.role === 'folk' || f.role === 'steward' || f.role === 'crier' || f.role === 'hatter') f.model.weapon.visible = false; scene.add(f.model.root); }).catch((e) => console.error(e)).finally(() => { busy = false; }); };
  return {
    all, near(x, z, r) { let best = null, d = r; for (const f of all) { const l = Math.hypot(f.x - x, f.z - z); if (l < d && zone.sections.open(f.section) && Math.abs(f.y - w.me.y) < 2.5) { d = l; best = f; } } return best; },
    says(f) { const rand = random((f.seed ?? 1) + 5), set = LINES[Math.floor(rand() * LINES.length)]; return set[f.line++ % set.length]; },
    update(dt, time) {
      let next = null, close = 1e9;
      for (const f of all) {
        const me = w.me, d = Math.hypot(f.x - me.x, f.z - me.z); if (d > 70) { if (f.model) f.model.root.visible = false; continue; } if (!f.model) { if (!f.coming && d < close && d < 55) { close = d; next = f; } continue; }
        f.model.root.visible = true; f.talking = w.talking === f; let go = null, want = f.stays ? f.home.yaw : null;
        if (d < 3.4 && (f.stays || f.talking || me.speed < 1)) want = Math.atan2(f.x - me.x, f.z - me.z);
        else if (!f.stays) { f.wait -= dt; if (f.wait < 0) { f.wait = 3 + Math.random() * 7; const a = Math.random() * 6.3, o = Math.random() * (f.roam ?? 4); f.goal = Math.random() < 0.7 ? { x: f.home.x + Math.cos(a) * o, z: f.home.z + Math.sin(a) * o } : null; } go = f.goal && Math.hypot(f.goal.x - f.x, f.goal.z - f.z) > 0.4 ? f.goal : null; }
        if (go) { const a = Math.atan2(f.x - go.x, f.z - go.z), ox = f.x, oz = f.z; f.x -= Math.sin(a) * 1.3 * dt; f.z -= Math.cos(a) * 1.3 * dt; zone.push(f, 0.4, 1.4); if (Math.hypot(f.x - ox, f.z - oz) < 0.5 * dt) f.goal = null; want = a; f.speed = damp(f.speed, 1.3, 8, dt); f.y = damp(f.y, zone.floor(f.x, f.z, f.y + 0.4), 14, dt); } else f.speed = damp(f.speed, 0, 8, dt);
        if (want !== null && want !== undefined) f.yaw = wrap(f.yaw + wrap(want - f.yaw) * (1 - Math.exp(-5 * dt))); f.model.pose(f, dt, time); f.model.root.position.set(f.x, f.y, f.z); f.model.root.rotation.y = f.yaw;
      }
      if (next && !busy) show(next);
    },
    clear() { for (const f of all) if (f.model) { scene.remove(f.model.root); f.model.dispose(); } },
  };
}
