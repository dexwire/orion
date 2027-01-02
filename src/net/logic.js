// The rules of the shared worlds: who may go where, what a blow does to a foe, and what a hero earns. What lasts is done in the database (server/). What happens many times a second (LIVE) never goes there: the browser of whoever keeps a world does it for everyone in it (live.js). Someone who plays alone has all of it in the page (local.js).
//
// act(ctx, kind, data) does one thing that a player asked for. It throws a Refusal with words for the player if it is not allowed.
//   ctx.who     who asks (everyone who signs in has one for all browsers)       ctx.sure    whether they signed in by email
//   ctx.now     the time in milliseconds       ctx.random()    a number from 0 to 1
//   ctx.db      the tables listed in TABLES. Each has get(id), put(row), del(id) and where(column, value).
import { ABILITIES, PATHS } from '../rules/traits.js';
import { MOVES } from '../rules/moves.js';
import { BAG, JOBS, SLOTS, jobsOf, canLearn, derive, fitting, learn, levelOf, newHero, ownsLook, priceOf, putOn, readHero, sells, unlearn } from '../rules/hero.js';
import { LOOKS, STACK, findOf, give, itemById } from '../rules/goods.js';
import { NODES } from '../rules/tree.js';
import { OPEN } from '../rules/open.js';
import { ARMS, dress, skillWith } from '../rules/arms.js';
import { TOP, denOf, foeById, livesIn } from '../rules/foes.js';
import { EARLY, worthOf, backOf, counts, needOf } from '../rules/hunts.js';
import { healthOf, learnsFrom, paceOf, teaches, xpOf } from '../rules/loadout.js';
import { AGAIN, CARRY, NEED, POINTS, findById, isBack } from '../rules/finds.js';
import { trialOf } from '../rules/quests.js';
import { COUNTED, PRIZE, WON, resized } from '../rules/worldboss.js';
import { LANDS, OPENED, QUESTS, bossMark, joined, landLevel, levelMark, questMark, split, wayOn } from '../rules/sections.js';

/** Every table, its columns and the ones to look things up by. n: a number, b: yes or no, anything else is text. */
export const TABLES = {
  /** hash, tries and wait are left over from the recovery codes. Columns cannot go without clearing the database. */
  accounts: { hidden: true, columns: { id: 's', key: 's', name: 's', hash: 's', tries: 'n', wait: 'n', made: 'n' }, by: ['key'] },
  sessions: { columns: { id: 's', account: 's' }, by: ['account'] },
  players: { columns: { id: 's', name: 's', online: 'b', hero: 's', place: 's', at: 'n' }, by: [] },
  heroes: { columns: { id: 's', account: 's', name: 's', data: 's', made: 'n' }, by: ['account'] },
  friends: { columns: { id: 's', a: 's', b: 's', from: 's', ok: 'b' }, by: ['a', 'b'] },
  worlds: { columns: { id: 's', owner: 's', name: 's', seed: 's', made: 'n' }, by: ['owner'] },
  marks: { columns: { id: 's', world: 's', name: 's', value: 'n' }, by: ['world'] },
  actors: { columns: { id: 's', world: 's', zone: 's', hero: 's', name: 's', look: 's', state: 's', hp: 'n', most: 'n', at: 'n', page: 's', who: 's' }, by: ['world', 'zone', 'page'] },
  foes: { live: true, columns: { id: 's', zone: 's', kind: 's', level: 'n', hp: 'n', most: 'n', keeper: 's', state: 's', dead: 'n', hitters: 's' }, by: ['zone'] },
  casts: { columns: { id: 's', zone: 's', from: 's', data: 's', at: 'n' }, by: ['zone'] },
  /** Letters with which two browsers find each other. Only the one they are for can read them. */
  calls: { columns: { id: 's', who: 's', page: 's', from: 's', back: 's', data: 's', at: 'n' }, by: ['page'] },
  counts: { hidden: true, columns: { id: 's', n: 'n' }, by: [] },
};
/** What is done many times a second, without the database. */
export const LIVE = new Set(['move', 'cast', 'claim', 'steer', 'hit']);
/** How far someone can go from a foe and still be the one who thinks for it, if somebody else is close. */
export { LEND };
/** What only changes one's own hero while playing. It can wait for the next save, see journal.js. */
export const LATER = new Set(['slay', 'deed', 'gather', 'loot', 'pocket', 'useItem', 'fell']);
export class Refusal extends Error {}
const no = (why) => { throw new Refusal(why); };

const HEROES = 6, WORLDS = 4, STALE = 4500, KEEP = 5000, REACH = 75, LEND = 72, MINUTE = 60e3;
/** What a town can build, and what it costs each time. */
export const PROJECTS = {
  forge: { name: 'A bigger market', most: 3, cost: [120, 320, 800], text: 'Everything in the shops costs 10% less.' },
  shrine: { name: 'A healing shrine', most: 3, cost: [100, 280, 700], text: 'Everyone in this world has 8% more health.' },
  watch: { name: 'A watchtower', most: 3, cost: [100, 280, 700], text: 'Bounties here pay 30% more.' },
};

const next = (ctx, name) => { const row = ctx.db.counts.get(name) ?? { id: name, n: 0 }; row.n++; ctx.db.counts.put({ ...row }); return `${name[0]}${row.n}`; };
const text = (v, most) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, most) : '');
const num = (v, low, high) => (Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : low);
const me = (ctx) => ctx.db.sessions.get(ctx.who)?.account || no('Sign in first.');
const pair = (a, b) => (a < b ? `${a}/${b}` : `${b}/${a}`);
export const friendly = (db, a, b) => a === b || !!db.friends.get(pair(a, b))?.ok;

function mine(ctx, id) {
  const account = me(ctx), row = ctx.db.heroes.get(id ?? ctx.db.actors.get(account)?.hero ?? '');
  if (!row || row.account !== account) no('That hero is not yours.');
  return { row, hero: readHero(row.data) };
}
const save = (ctx, row, hero) => ctx.db.heroes.put({ ...row, name: hero.name, data: JSON.stringify(hero) });
const tell = (ctx, zone, from, data) => {
  const id = next(ctx, 'cast').padStart(14, '0');
  ctx.db.casts.put({ id, zone, from, data: JSON.stringify(data), at: ctx.now });
};
const sweep = (ctx, zone) => { for (const c of ctx.db.casts.where('zone', zone)) if (ctx.now - c.at > KEEP) ctx.db.casts.del(c.id); };
const markOf = (ctx, world, name) => ctx.db.marks.get(`${world}/${name}`)?.value ?? 0;
const here = (ctx, zone) => ctx.db.actors.where('zone', zone).filter((a) => ctx.now - a.at < STALE);
const nearBy = (list, at, r) => list.filter((o) => { const s = spotOf(o); return Math.hypot(s.x - at.x, s.z - at.z) < r; }).length;
const spotOf = (row) => { try { const s = JSON.parse(row.state); return { x: s[0], z: s[2] }; } catch { return { x: 0, z: 0 }; } };

function goHome(ctx, account) {
  const was = ctx.db.actors.get(account);
  if (!was) return;
  ctx.db.actors.del(account); for (const c of ctx.db.casts.where('zone', `@${account}`)) ctx.db.casts.del(c.id);
  if (!ctx.db.actors.where('zone', was.zone).length) for (const c of ctx.db.casts.where('zone', was.zone)) ctx.db.casts.del(c.id);
}
const cleanLook = (look) => {
  const out = {};
  for (const [k, v] of Object.entries(look && typeof look === 'object' ? look : {}).slice(0, 24)) if (/^[a-zA-Z]{1,12}$/.test(k)) { if (typeof v === 'string' && v.length < 24 && /^[\w# -]*$/.test(v)) out[k] = v; else if (Number.isInteger(v) && v >= 0 && v < 10) out[k] = v; else if (v === null) out[k] = null; }
  return out;
};
/** Counts a deed for every job in this world that asks for it. n: how often. of: with whom or where, for deeds that count only once each. */
function tally(hero, world, what, n = 1, of = '') {
  let any = false;
  for (const j of jobsOf(hero)) if (j.deed === what && j.have < j.need && j.world === world && !(of && j.seen?.includes(of))) { j.have = Math.min(j.need, Math.round((j.have + n) * 10) / 10); if (of) j.seen = [...(j.seen ?? []), of]; any = true; }
  return any;
}
/** What a hero took in a world, without what is back again. */
function takenBy(ctx, hero, world) {
  const all = (hero.picked ??= {}), mine = (all[world] ??= {}), now = Math.round(ctx.now / MINUTE); for (const id in mine) if (mine[id] < now - Math.max(...Object.values(AGAIN))) delete mine[id];
  if (Object.keys(mine).length > 400) no('Leave something for the others.'); return { mine, now };
}
/** Lets things grow back at once, so that a job can be done: as many of these spots as it takes until `need` of them are there, the one picked longest ago first. */
function regrow(ctx, hero, world, spots, need) {
  if (!Array.isArray(spots) || need <= 0) return; const { mine } = takenBy(ctx, hero, world), soon = derive(hero).regrow, ids = [...new Set(spots.slice(0, 200).map((id) => text(id, 12)))].filter((id) => /^(d\d+)?[gl]\d+$/.test(id));
  const gone = ids.filter((id) => !isBack(mine, id, ctx.now, soon)).sort((a, b) => mine[a] - mine[b]); for (const id of gone.slice(0, Math.max(0, need - (ids.length - gone.length)))) delete mine[id];
}
function reward(ctx, account, gain) {
  const actor = ctx.db.actors.get(account), row = actor && ctx.db.heroes.get(actor.hero);
  if (!row) return;
  const hero = readHero(row.data), s = derive(hero), gold = Math.round((gain.gold ?? 0) * (1 + (s.gold ?? 0)));
  if (gain.xp) { const part = (hero.part ?? 0.5) + gain.xp * paceOf(hero) * (gain.foe || gain.part ? 1 + (s.study ?? 0) : 1); gain.xp = Math.floor(part + 1e-6); hero.part = Math.max(0, Math.round((part - gain.xp) * 100) / 100); } // what is less than one is kept for the next
  hero.xp += gain.xp ?? 0; hero.earned += gain.xp ?? 0; hero.gold += gold;
  for (const id of gain.finds ?? []) give(hero, id);
  if (gain.prize && hero.wear.includes(gain.prize)) gain.prize = undefined; else if (gain.prize) hero.wear.push(gain.prize);
  if (gain.foe) {
    hero.kills++; (hero.slain ??= {})[gain.foe] = (hero.slain[gain.foe] ?? 0) + 1; hero.best = Math.max(hero.best, gain.level);
    for (const j of jobsOf(hero)) if (!j.deed && j.have < j.need && j.world === actor.world && counts(j, gain)) j.have++;
  }
  save(ctx, row, hero);
  sweep(ctx, `@${account}`); tell(ctx, `@${account}`, account, { k: 'gain', to: account, xp: gain.xp, gold, finds: gain.finds, at: gain.at, got: gain.got, prize: gain.prize });
}

/** A foe has fallen, and this player had a hand in it. share: { id, kind, level, at, first }. first: the last blow was theirs. */
function slain(ctx, account, { id, kind, level, at, first }) {
  const a = ctx.db.actors.get(account), foe = foeById(kind), den = denOf(id), own = a && ctx.db.heroes.get(a.hero); if (!own || !foe) return;
  if (first && foe.boss && den) { const name = `cleared:${den}`; ctx.db.marks.put({ id: `${a.world}/${name}`, world: a.world, name, value: markOf(ctx, a.world, name) + 1 }); }
  if (first && foe.world) ctx.db.marks.put({ id: `${a.world}/${WON}`, world: a.world, name: WON, value: markOf(ctx, a.world, WON) + 1 });
  const mind = readHero(own.data), worth = id.includes('+') ? 0 : xpOf(kind, level), lucky = ctx.random() < (foe.boss ? 1 : foe.big ? 0.8 : 0.1) * (1 + (derive(mind).loot ?? 0)); // those who were called to help teach nothing
  reward(ctx, account, { xp: worth * learnsFrom(levelOf(mind), level, TOP), gold: Math.round((2 + level * 1.6) * (0.6 + ctx.random() * 0.8) * (foe.world ? 40 : foe.boss ? 12 : foe.big ? 5 : 1)), finds: foe.world ? ['feather', 'great', 'great', ...Array.from({ length: 4 }, () => findOf(ctx.random()))] : lucky ? [...(foe.boss ? [ctx.random() < 0.35 ? 'feather' : 'great', findOf(ctx.random())] : []), findOf(ctx.random())] : undefined, foe: kind, den, boss: foe.boss, level, at, ...(foe.world && { prize: PRIZE }) });
}

/** The jobs that can be done without a fight, and whether what they name can exist. */
const QUIET = { gather: (z) => !!findById(z), steal: (z) => /^(d\d+)?l\d+$/.test(z), spy: (z) => /^(p\d+|d\d+r\d+)$/.test(z), trial: (z) => !!PATHS.get(z) };

/** Goes up when the page has to know whether the database has been published again. */
export const RULES = 4;
const ACTS = {
  version() { no(`Rules ${RULES}`); },
  // ---------------------------------------------------------------- Who you are
  /** Picks a name for someone who signed in by email. ctx.who is the same for them in every browser. */
  signup(ctx, { name }) {
    if (!ctx.sure) no('You sign in with your email now. Load the page again.');
    if (ctx.db.sessions.get(ctx.who)) no('You have a name already.');
    name = text(name, 16);
    if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]{1,15}$/u.test(name)) no('Pick a name with 2 to 16 letters or numbers.');
    const key = name.toLowerCase();
    if (ctx.db.accounts.where('key', key).length) no('Somebody has that name already.');
    const id = next(ctx, 'player');
    ctx.db.accounts.put({ id, key, name, hash: '', tries: 0, wait: 0, made: ctx.now });
    ctx.db.players.put({ id, name, online: true, hero: '', place: '', at: ctx.now });
    ctx.db.sessions.put({ id: ctx.who, account: id });
  },
  hello(ctx) { const p = ctx.db.players.get(me(ctx)); ctx.db.players.put({ ...p, online: true, at: ctx.now }); },

  // ---------------------------------------------------------------- Friends
  friend(ctx, { name }) {
    const account = me(ctx), other = ctx.db.accounts.where('key', text(name, 16).toLowerCase())[0];
    if (!other) no('There is nobody with that name.');
    if (other.id === account) no('That is you.');
    const id = pair(account, other.id), was = ctx.db.friends.get(id), [a, b] = id.split('/');
    if (was?.ok) no('You are friends already.');
    if (!was && ctx.db.friends.where('a', account).length + ctx.db.friends.where('b', account).length > 100) no('That is a lot of friends. Remove one first.');
    ctx.db.friends.put(was ? { ...was, ok: was.from !== account } : { id, a, b, from: account, ok: false }); // asking back says yes
  },
  accept(ctx, { id }) { const account = me(ctx), f = ctx.db.friends.get(String(id)); if (!f || f.from === account || (f.a !== account && f.b !== account)) no('That request is gone.'); ctx.db.friends.put({ ...f, ok: true }); },
  unfriend(ctx, { id }) {
    const account = me(ctx), f = ctx.db.friends.get(String(id));
    if (!f || (f.a !== account && f.b !== account)) return;
    ctx.db.friends.del(f.id);
    for (const [guest, host] of [[f.a, f.b], [f.b, f.a]]) { const at = ctx.db.actors.get(guest); if (at && ctx.db.worlds.get(at.world)?.owner === host) goHome(ctx, guest); }
  },

  // ---------------------------------------------------------------- Heroes and worlds
  newHero(ctx, { name, look }) {
    const account = me(ctx); name = text(name, 18);
    if (name.length < 2) no('Give your hero a name.');
    if (ctx.db.heroes.where('account', account).length >= HEROES) no(`You can have ${HEROES} heroes.`);
    const clean = cleanLook(look); clean.wings = null; for (const k of ['hat', 'face', 'neck']) clean[k] = null;
    ctx.db.heroes.put({ id: next(ctx, 'hero'), account, name, data: JSON.stringify(newHero(name, clean)), made: ctx.now });
  },
  dropHero(ctx, { id }) { const { row } = mine(ctx, String(id)); if (ctx.db.actors.get(row.account)?.hero === row.id) goHome(ctx, row.account); ctx.db.heroes.del(row.id); },
  newWorld(ctx, { name, seed }) {
    const account = me(ctx); name = text(name, 24);
    if (name.length < 2) no('Give your world a name.');
    if (ctx.db.worlds.where('owner', account).length >= WORLDS) no(`You can have ${WORLDS} worlds.`);
    ctx.db.worlds.put({ id: next(ctx, 'world'), owner: account, name, seed: text(seed, 24) || String(Math.floor(ctx.random() * 1e9)), made: ctx.now });
  },
  dropWorld(ctx, { id }) {
    const account = me(ctx), w = ctx.db.worlds.get(String(id));
    if (!w || w.owner !== account) no('That world is not yours.');
    for (const a of ctx.db.actors.where('world', w.id)) goHome(ctx, a.id);
    for (const m of ctx.db.marks.where('world', w.id)) ctx.db.marks.del(m.id);
    if (ctx.db.foes) for (const zone of ['land', ...Array.from({ length: 24 }, (_, i) => `d${i}`)]) for (const f of ctx.db.foes.where('zone', `${w.id}/${zone}`)) ctx.db.foes.del(f.id);
    ctx.db.worlds.del(w.id);
  },
  /** Steps into a world. */
  enter(ctx, { world, zone, hero: id, state }) {
    const account = me(ctx), w = ctx.db.worlds.get(String(world)), { row, hero } = mine(ctx, String(id));
    if (!w) no('That world is gone.');
    if (!friendly(ctx.db, account, w.owner)) no('Only friends can come into this world.');
    if (zone !== 'land') no('There is no such place.');
    goHome(ctx, account); const change = joined(ctx.db.marks.where('world', w.id)); if (change) { for (const name of change.old) ctx.db.marks.del(`${w.id}/${name}`); for (const m of change.marks) ctx.db.marks.put({ id: `${w.id}/${m.name}`, world: w.id, ...m }); }
    const s = derive(hero);
    ctx.db.actors.put({ id: account, world: w.id, zone: `${w.id}/${zone}`, hero: row.id, name: hero.name, look: shown(hero), state: text(state, 400) || '[0,0,0,0]', hp: s.hp, most: s.hp, at: ctx.now, page: ctx.page ?? '', who: ctx.who });
    ctx.db.players.put({ ...ctx.db.players.get(account), online: true, hero: hero.name, place: w.id, at: ctx.now });
    sweep(ctx, `${w.id}/${zone}`);
  },
  leave(ctx) { const account = me(ctx); goHome(ctx, account); ctx.db.players.put({ ...ctx.db.players.get(account), place: '', at: ctx.now }); },

  // ---------------------------------------------------------------- Many times a second
  move(ctx, { s, hp, most }) {
    const a = ctx.db.actors.get(me(ctx));
    if (!a || typeof s !== 'string' || s.length > 700) return;
    ctx.db.actors.put({ ...a, state: s, hp: num(hp, 0, 9999), most: num(most, 1, 9999), at: ctx.now });
  },
  cast(ctx, { d }) {
    const a = ctx.db.actors.get(me(ctx));
    if (!a || !d || typeof d !== 'object') return;
    const data = JSON.stringify(d);
    if (data.length > 2500 || d.k === 'gain') return;
    sweep(ctx, a.zone);
    ctx.db.casts.put({ id: next(ctx, 'cast').padStart(14, '0'), zone: a.zone, from: a.id, data, at: ctx.now });
  },
  /** Asks to be the one whose computer thinks for these foes. */
  claim(ctx, { list }) {
    const a = ctx.db.actors.get(me(ctx));
    if (!a || !Array.isArray(list)) return;
    const around = here(ctx, a.zone), own = spotOf(a), much = nearBy(around, own, REACH); // those far away fight foes of their own
    for (const w of list.slice(0, 40)) {
      const kind = foeById(w?.kind), id = `${a.zone}/${text(w?.id, 24)}`, was = ctx.db.foes.get(id);
      if (!kind) continue;
      if (was) {
        if (was.dead > ctx.now && !(w.early === true && was.dead - backOf(was.kind, text(w.id, 24)) <= ctx.now - EARLY)) continue; // early: a job needs it
        const at = spotOf(was), keeper = was.keeper !== a.id && around.some((o) => { const s = spotOf(o); return o.id === was.keeper && Math.hypot(s.x - at.x, s.z - at.z) < LEND; });
        if (keeper && !was.dead) continue;
      }
      const wanted = num(Math.round(w.level), 1, TOP), fresh = !was || was.dead > 0 || (was.hp >= was.most && (was.level !== wanted || was.kind !== w.kind)), level = fresh ? wanted : was.level, most = healthOf(w.kind, level, Math.min(5, much || 1), text(w.id, 24));
      ctx.db.foes.put({ id, zone: a.zone, kind: w.kind, level, hp: fresh ? most : was.hp, most: fresh ? most : was.most, keeper: a.id, state: fresh ? text(w.state, 200) : was.state, dead: 0, hitters: fresh ? '' : was.hitters });
    }
  },
  steer(ctx, { list }) {
    const a = ctx.db.actors.get(me(ctx));
    if (!a || !Array.isArray(list)) return;
    for (const [id, state, hp] of list.slice(0, 60)) {
      const f = ctx.db.foes.get(`${a.zone}/${id}`);
      if (f && f.keeper === a.id && !f.dead && typeof state === 'string' && state.length < 200) ctx.db.foes.put({ ...f, state, hp: hp === 'full' ? f.most : Math.min(f.most, f.hp + Math.round(num(hp ?? 0, 0, f.most * 0.3))), hitters: hp === 'full' ? '' : f.hitters });
    }
  },
  /** Blows that landed: [foe, damage, what else it does to it, from where]. */
  hit(ctx, { list }) {
    const a = ctx.db.actors.get(me(ctx));
    if (!a || !Array.isArray(list)) return;
    const fx = [];
    for (const [id, damage, more, x, z] of list.slice(0, 60)) {
      let f = ctx.db.foes.get(`${a.zone}/${id}`);
      if (!f || f.dead) continue;
      if (foeById(f.kind).world) { const [now, most] = resized(f.hp, f.most, healthOf(f.kind, f.level, Math.max(1, nearBy(here(ctx, a.zone), spotOf(f), COUNTED)), text(id, 24))); f = { ...f, hp: now, most }; } // it goes by how many stand around it at any time
      const hp = Math.max(0, f.hp - num(damage, 0, 4000)), hitters = f.hitters.split(',').includes(a.id) ? f.hitters : [...f.hitters.split(',').filter(Boolean), a.id].join(',');
      if (more || damage > 0) fx.push([id, more ?? 0, Math.round(num(x, -999, 999) * 10) / 10, Math.round(num(z, -999, 999) * 10) / 10]);
      if (hp > 0) { ctx.db.foes.put({ ...f, hp, hitters }); continue; }
      const spot = spotOf(f);
      ctx.db.foes.put({ ...f, hp: 0, hitters: '', dead: ctx.now + backOf(f.kind, text(id, 24)) });
      for (const o of here(ctx, a.zone)) {
        const at = spotOf(o); if (!hitters.split(',').includes(o.id) && Math.hypot(at.x - spot.x, at.z - spot.z) > REACH) continue;
        const share = { id: text(id, 24), kind: f.kind, level: f.level, at: [Math.round(spot.x * 10) / 10, Math.round(spot.z * 10) / 10], first: o.id === a.id }; if (ctx.grant) ctx.grant(o.id, share); else slain(ctx, o.id, share);
      }
    }
    if (fx.length) { sweep(ctx, a.zone); tell(ctx, a.zone, a.id, { k: 'fx', list: fx }); }
  },
  /** Foes that fell in a world that someone's browser keeps. Each player has their own share written down. */
  slay(ctx, { list }) {
    const a = ctx.db.actors.get(me(ctx)); if (!a || !Array.isArray(list)) return;
    for (const s of list.slice(0, 20)) if (foeById(s?.kind)) slain(ctx, a.id, { id: text(s.id, 24), kind: s.kind, level: num(Math.round(s.level), 1, TOP), at: [num(s.at?.[0], -999, 999), num(s.at?.[1], -999, 999)], first: s.first === true });
  },
  /** Writes down what a hero did since the last save. j: which journal. n: the number of the first entry. */
  play(ctx, { hero: id, j, n, list }) {
    const { row } = mine(ctx, String(id)); if (!/^[0-9a-z]{7,10}-[0-9a-z]{4,10}$/.test(j) || !Number.isSafeInteger(n) || n < 1 || !Array.isArray(list)) no('That is no journal.');
    const born = parseInt(j, 36), log = readLog(row), done = log.at[j] ?? (born <= log.since ? Infinity : 0), last = n + Math.min(list.length, 200) - 1; if (last <= done) return;
    for (let k = Math.max(n, done + 1); k <= last; k++) try { replay(ctx, row.account, row.id, list[k - n]); } catch (error) { if (!(error instanceof Refusal)) throw error; }
    const now = ctx.db.heroes.get(row.id), hero = readHero(now.data); delete log.at[j]; log.at[j] = last; const all = Object.keys(log.at); if (all.length > 12) { log.since = Math.max(log.since, parseInt(all[0], 36)); delete log.at[all[0]]; } // what is older than that is never taken again
    hero.log = log; save(ctx, now, hero);
  },
  /** Passes a letter on to the browser of someone in the same world. */
  call(ctx, { to, data }) {
    const a = ctx.db.actors.get(me(ctx)), b = a && ctx.db.actors.where('world', a.world).find((o) => o.page === to && o.id !== a.id); if (!b || a.page !== ctx.page) no('They are not here any more.');
    if (typeof data !== 'string' || data.length > 12_000) no('That is too much at once.');
    for (const c of ctx.db.calls.where('page', to)) if (ctx.now - c.at > MINUTE || c.from === a.id) ctx.db.calls.del(c.id);
    ctx.db.calls.put({ id: next(ctx, 'call'), who: b.who, page: to, from: a.id, back: a.page, data, at: ctx.now });
  },
  /** Knocked out, and woken up in town. */
  fell(ctx) { const { row, hero } = mine(ctx); hero.gold = Math.floor(hero.gold * 0.92); save(ctx, row, hero); },

  // ---------------------------------------------------------------- Growing
  learn(ctx, { id }) { const { row, hero } = mine(ctx), a = ABILITIES.get(id) ?? NODES.get(id); if (!learn(hero, a)) no(a && canLearn(hero, a) ? 'You need more XP.' : 'You cannot learn that yet.'); save(ctx, row, hero); face(ctx, hero); },
  unlearn(ctx, { id }) { const { row, hero } = mine(ctx); if (!unlearn(hero, ABILITIES.get(id) ?? NODES.get(id))) no('Something else you know builds on that.'); save(ctx, row, hero); face(ctx, hero); },
  slot(ctx, { n, id }) {
    const { row, hero } = mine(ctx);
    if (!(n >= 0 && n < SLOTS) || (id !== null && (!hero.owned.includes(id) || !MOVES.get(id)?.do))) no('That does not go there.');
    const was = id === null ? -1 : hero.slots.indexOf(id);
    if (was >= 0) hero.slots[was] = hero.slots[n];
    hero.slots[n] = id; save(ctx, row, hero);
  },
  look(ctx, { look }) {
    const { row, hero } = mine(ctx), clean = cleanLook(look);
    hero.look = fitting(hero, clean); dress(hero);
    save(ctx, row, hero); face(ctx, hero);
  },

  /** Takes another weapon that one has learned to use. */
  arm(ctx, { weapon }) { const { row, hero } = mine(ctx); weapon = num(weapon, 0, ARMS.length - 1); if (!skillWith(hero, weapon)) no('You have not learned to use that.'); hero.arm = weapon; dress(hero); save(ctx, row, hero); face(ctx, hero); },

  // ---------------------------------------------------------------- Things
  equip(ctx, { uid }) {
    const { row, hero } = mine(ctx), item = hero.bag.find((i) => i.uid === uid);
    if (!item) no('You do not have that.');
    hero.bag = hero.bag.filter((i) => i !== item);
    if (hero.gear[item.kind]) hero.bag.push(hero.gear[item.kind]);
    hero.gear[item.kind] = item;
    if (item.kind === 'weapon') hero.arm = item.type; dress(hero);
    save(ctx, row, hero); face(ctx, hero);
  },
  sell(ctx, { uid }) { const { row, hero } = mine(ctx), item = hero.bag.find((i) => i.uid === uid); if (!item) no('You do not have that.'); hero.bag = hero.bag.filter((i) => i !== item); hero.gold += sells(item, hero); save(ctx, row, hero); },
  /** Something that is used up. */
  buy(ctx, { id, n }) {
    if (!OPEN.shops) no('The shops are closed.');
    const { row, hero } = mine(ctx), item = itemById(id), price = item && priceOf(item, hero, market(ctx, row)); n = num(Math.round(n ?? 1), 1, STACK);
    if (!item) no('Nobody sells that.');
    if ((hero.items[id] ?? 0) + n > STACK) no(`You cannot carry more than ${STACK} of those.`);
    if (hero.gold < price * n) no('You need more gold.');
    hero.gold -= price * n; hero.items[id] = (hero.items[id] ?? 0) + n; save(ctx, row, hero);
  },
  useItem(ctx, { id }) { const { row, hero } = mine(ctx); if (!(itemById(id) && hero.items[id] > 0)) no('You have none left.'); hero.items[id]--; save(ctx, row, hero); },
  /** An outfit, a dye, a hat and the like. They are only for looks, and put on at once. */
  wear(ctx, { id }) {
    if (!OPEN.shops) no('The shops are closed.');
    const { row, hero } = mine(ctx), good = LOOKS.get(id), price = good && priceOf(good, hero, market(ctx, row));
    if (!good || (good.prize && !ownsLook(hero, id))) no('Nobody sells that.');
    if (ownsLook(hero, id)) no('You have that already.');
    if (hero.gold < price) no('You need more gold.');
    hero.gold -= price; hero.wear.push(id); hero.look = fitting(hero, putOn(hero, id)); dress(hero); save(ctx, row, hero); face(ctx, hero);
  },
  chest(ctx, { id, level, boss }) {
    if (!OPEN.chests) no('It is empty.');
    const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account), key = `${actor.zone.split('/')[1]}.${text(id, 16)}`, had = hero.chests[actor.world] ??= [];
    if (had.includes(key)) no('You have opened this one already.');
    if (had.length > 200) no('It is empty.');
    had.push(key); level = num(level, 1, 12); save(ctx, row, hero);
    const s = derive(hero);
    reward(ctx, row.account, { gold: Math.round((14 + level * 9) * (0.8 + ctx.random() * 0.5) * (boss ? 3 : 1) * (s.chests ? 1.33 : 1)), xp: boss ? 5 : 1, finds: Array.from({ length: boss ? 3 : 1 }, () => findOf(ctx.random())) });
  },
  /** Picks up something that grows or lies around. id: which one, as in world/finds.js. Everybody finds their own. */
  gather(ctx, { id, kind }) {
    const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account), f = findById(kind); id = text(id, 12);
    if (!f || !/^(d\d+)?g\d+$/.test(id)) no('There is nothing here.'); const own = derive(hero);
    const { mine: had, now } = takenBy(ctx, hero, actor.world); if (!isBack(had, id, ctx.now, own.regrow)) no('It has to grow back first.');
    if (ctx.now - (hero.pickedAt ?? 0) < 600) no('One at a time.');
    hero.spare = Math.round(((hero.spare ?? 0) + (own.harvest ?? 0)) * 100) / 100; const many = 1 + Math.floor(hero.spare); hero.spare -= many - 1; // what makes up a whole one comes on top
    had[id] = now; hero.pickedAt = ctx.now; hero.stock = { ...hero.stock, [kind]: Math.min(CARRY, (hero.stock?.[kind] ?? 0) + many) }; hero.gathered = (hero.gathered ?? 0) + 1;
    for (const j of jobsOf(hero)) if (j.kind === 'gather' && j.zone === kind && j.world === actor.world) j.have = Math.min(j.need, j.have + many);
    for (const what of ['find', f.sort]) tally(hero, actor.world, what);
    hero.points = Math.round(((hero.points ?? 0) + f.tier * (1 + (own.reap ?? 0))) * 100) / 100; const xp = Math.floor(hero.points / POINTS); hero.points -= xp * POINTS; save(ctx, row, hero);
    reward(ctx, row.account, { xp, got: kind });
  },
  /** Takes back something that was stolen. */
  loot(ctx, { id, level }) {
    const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account); id = text(id, 12); if (!/^(d\d+)?l\d+$/.test(id)) no('There is nothing here.');
    const { mine: had, now } = takenBy(ctx, hero, actor.world); if (!isBack(had, id, ctx.now)) no('Somebody has been here already. It was you.');
    had[id] = now; hero.stolen = (hero.stolen ?? 0) + 1; for (const j of jobsOf(hero)) if (j.kind === 'steal' && j.zone === id && j.world === actor.world) j.have = j.need;
    save(ctx, row, hero); reward(ctx, row.account, { xp: 3 * Math.min(1, learnsFrom(levelOf(hero), num(level, 1, TOP), TOP)), gold: Math.round((14 + num(level, 1, TOP) * 5) * (0.8 + ctx.random() * 0.4)), finds: ctx.random() < 0.4 ? [findOf(ctx.random())] : undefined });
  },
  /** Gold out of the pocket of a foe that has not noticed, or, with asked, from one that was charmed and gives it away. Half the XP of beating it. */
  pocket(ctx, { id, level, kind, asked }) {
    const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account), f = ctx.db.foes ? ctx.db.foes.get(`${actor.zone}/${text(id, 24)}`) : { level: num(level, 1, TOP), kind }, key = `f${text(id, 24)}`;
    if (!f || f.dead) no('There is nobody there.'); const own = derive(hero), who = foeById(f.kind) ?? foeById('raider'); if (!(asked ? own.begs : own.pockets)) no('You have not learned to do that.'); const { mine: had, now } = takenBy(ctx, hero, actor.world);
    if (had[key] > now - AGAIN.pocket) no('There is nothing left in that pocket.');
    if (who.boss) no('Not that one.');
    had[key] = now; if (!asked) tally(hero, actor.world, 'pocket'); save(ctx, row, hero);
    reward(ctx, row.account, { part: true, xp: xpOf(who.id, f.level) * learnsFrom(levelOf(hero), f.level, TOP) * 0.5 * (1 + ((asked ? own.tithe : own.sly) ?? 0)), gold: Math.round((2 + f.level * 1.6) * (0.7 + ctx.random() * 0.6) * (1 + ((asked ? own.alms : own.purse) ?? 0))), finds: ctx.random() < 0.15 * (1 + (own.loot ?? 0)) ? [findOf(ctx.random())] : undefined });
  },
  /** Something that a job asks for happened in the game, which counts it. */
  deed(ctx, { what, n, of }) { const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account); if (tally(hero, actor.world, text(what, 40), num(n ?? 1, 0, 1000), text(of, 40))) save(ctx, row, hero); },
  /** Sells what was gathered: all of one kind, or everything. */
  trade(ctx, { kind }) {
    const { row, hero } = mine(ctx), list = Object.entries(hero.stock ?? {}).filter(([id, n]) => n > 0 && findById(id) && (!kind || id === kind)); if (!list.length) no('You have nothing like that.');
    const gold = list.reduce((m, [id, n]) => m + n * findById(id).price, 0); for (const [id] of list) delete hero.stock[id]; hero.gold += Math.round(gold * (1 + Math.min(0.5, derive(hero).haggle ?? 0))); save(ctx, row, hero);
  },
  /** Takes on a job. kind: see counts above, or gather, steal, spy or trial. zone: the dungeon, the biome, or what to gather, to take, to watch or to train, if it matters. */
  bounty(ctx, { kind, name, zone, level, hint, section, spots, left }) {
    const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account), foe = foeById(kind); zone = text(zone, 32); name = text(name, 48); hint = text(hint, 160);
    if (jobsOf(hero).length >= JOBS) no(`You have ${JOBS} jobs already. Finish one first.`);
    if (!foe && !(['boss', 'any'].includes(kind) && /^d\d+$/.test(zone)) && !(kind === 'wild' && livesIn(zone).length) && !QUIET[kind]?.(zone)) no('Nobody asked for that.');
    section = kind !== 'trial' && Number.isInteger(section) && section >= 0 && section < LANDS ? section : undefined; // the land that asked for it. Trials belong to none
    if (jobsOf(hero).some((j) => j.kind === kind && j.zone === zone && j.world === actor.world && j.section === section)) no('You are on that already.');
    level = num(level, 1, TOP); const pays = 1 + 0.3 * markOf(ctx, actor.world, 'town:watch'), take = (job) => { hero.jobs = [...jobsOf(hero), { id: next(ctx, 'job'), kind, name, zone, hint, have: 0, world: actor.world, section, level, ...job, gold: Math.round(job.gold * pays) }]; save(ctx, row, hero); };
    if (kind === 'trial') { const t = trialOf(zone, hero); if (!t) no('You have passed every trial of this.'); return take({ name: t.name, hint: t.text, need: t.need, deed: t.deed, xp: t.xp, gold: 20 * (t.rank + 1) }); }
    if (kind === 'gather') { const { tier } = findById(zone), need = NEED[tier], have = Math.max(0, Math.min(need, (hero.stock?.[zone] ?? 0) - jobsOf(hero).reduce((n, j) => n + (j.kind === 'gather' && j.zone === zone ? j.have : 0), 0))); regrow(ctx, hero, actor.world, spots, need - have); return take({ need, have, xp: worthOf('gather', level) + tier, gold: 20 + tier * 10 }); }
    if (kind === 'steal') regrow(ctx, hero, actor.world, [zone], 1); // stolen once more
    if (kind === 'steal' || kind === 'spy') return take({ need: 1, xp: worthOf('quiet', level), gold: 30 + level * 12, ...(kind === 'spy' && { deed: `spy.${zone}` }) });
    const all = needOf(kind), one = all === 1, need = left > 0 ? Math.min(all, Math.ceil(num(left, 1, all))) : all; // left: how many there are just now
    take({ need, xp: worthOf(kind === 'boss' ? 'boss' : 'hunt', level), gold: kind === 'boss' ? 90 + level * 30 : one ? 50 + level * 20 : 25 + level * 12 });
  },
  payday(ctx, { id }) {
    const { row, hero } = mine(ctx), j = jobsOf(hero).find((q) => q.id === id);
    if (!j || j.have < j.need) no('It is not done yet.');
    hero.jobs = jobsOf(hero).filter((q) => q !== j);
    if (j.kind === 'gather') { const left = (hero.stock?.[j.zone] ?? 0) - j.need; hero.stock = { ...hero.stock, [j.zone]: Math.max(0, left) }; if (!hero.stock[j.zone]) delete hero.stock[j.zone]; } // they are handed over
    if (j.kind === 'trial') hero.trials = { ...hero.trials, [j.zone]: (hero.trials?.[j.zone] ?? 0) + 1 };
    save(ctx, row, hero); counted(ctx, j);
    reward(ctx, row.account, { gold: j.gold, xp: teaches(j, levelOf(hero)) });
    if (j.section !== undefined) for (const a of ctx.db.actors.where('world', j.world)) { const friend = a.id !== row.account && ctx.db.heroes.get(a.hero); if (friend) reward(ctx, a.id, { xp: teaches(j, levelOf(readHero(friend.data))) }); } // friends who split up learn from each other's work, so that nobody falls behind
  },
  /** A hunt asks for no more than are left, so that nobody has to wait for others to come. */
  ease(ctx, { id, left }) { const { row, hero } = mine(ctx), j = jobsOf(hero).find((q) => q.id === id); if (!j || j.deed || ['gather', 'steal', 'spy', 'trial'].includes(j.kind)) no('That is no hunt.'); j.need = Math.max(1, Math.min(j.need, j.have + Math.floor(num(left, 0, 99)))); save(ctx, row, hero); },
  dropBounty(ctx, { id }) { const { row, hero } = mine(ctx); hero.jobs = jobsOf(hero).filter((q) => q.id !== id); save(ctx, row, hero); },
  /** Buys the way into the next land, for everyone in this world. Those who are there pay the same each, and whoever has less gives what they have. land: the newest one that is open, so that nobody buys two by accident. */
  unlock(ctx, { land }) {
    const { row } = mine(ctx), { world, zone } = ctx.db.actors.get(row.account), way = landsOf(ctx, world);
    if (way.land === null) no('Every land is open already.'); if (way.land !== land) no('Somebody has opened that already.'); if (!way.ready) no(way.done.length < QUESTS ? `Finish ${QUESTS} different quests here first.` : 'The boss of this land still stands.');
    const all = ctx.db.actors.where('world', world).map((a) => ({ account: a.id, row: ctx.db.heroes.get(a.hero) })).filter((a) => a.row).map((a) => ({ ...a, hero: readHero(a.row.data) })), parts = split(way.price, all.map((a) => a.hero.gold));
    if (!parts) no(all.length > 1 ? `That costs ${way.price} gold. All of you together do not have that much.` : `That costs ${way.price} gold. You do not have that much.`);
    const paid = {}; all.forEach((a, i) => { paid[a.account] = parts[i]; if (parts[i]) { a.hero.gold -= parts[i]; save(ctx, a.row, a.hero); } });
    ctx.db.marks.put({ id: `${world}/${OPENED}`, world, name: OPENED, value: land + 1 }); for (const name of [...way.done, bossMark(land)]) ctx.db.marks.del(`${world}/${name}`);
    tell(ctx, zone, row.account, { k: 'opened', land: land + 1, by: row.name, paid });
  },
  /** A boss of the newest land has fallen, whoever did it. Lasts until the way on is bought. */
  felled(ctx, { land }) {
    const { row } = mine(ctx), { world } = ctx.db.actors.get(row.account), way = landsOf(ctx, world); if (way.land === null || way.land !== land || way.boss) return;
    const name = bossMark(land); ctx.db.marks.put({ id: `${world}/${name}`, world, name, value: 1 });
  },
  /** Somebody comes into a land. The first time, that gives it its level for good. */
  settle(ctx, { land }) {
    const { row } = mine(ctx), { world } = ctx.db.actors.get(row.account); if (!Number.isInteger(land) || land < 0 || land > Math.min(LANDS - 1, markOf(ctx, world, OPENED))) no('That land is closed.');
    const name = levelMark(land), fixed = (i) => markOf(ctx, world, levelMark(i)); if (fixed(land)) return;
    ctx.db.marks.put({ id: `${world}/${name}`, world, name, value: landLevel(land, fixed, ctx.db.actors.where('world', world).map((a) => ctx.db.heroes.get(a.hero)).filter(Boolean).map((h) => levelOf(readHero(h.data)))) });
  },
  build(ctx, { id }) {
    const { row, hero } = mine(ctx), actor = ctx.db.actors.get(row.account), p = PROJECTS[id], done = markOf(ctx, actor.world, `town:${id}`);
    if (!p || done >= p.most) no('That is finished.');
    if (hero.gold < p.cost[done]) no('You need more gold.');
    hero.gold -= p.cost[done]; save(ctx, row, hero);
    ctx.db.marks.put({ id: `${actor.world}/town:${id}`, world: actor.world, name: `town:${id}`, value: done + 1 });
    tell(ctx, actor.zone, row.account, { k: 'built', id, by: hero.name });
  },
};
const landsOf = (ctx, world) => wayOn(markOf(ctx, world, OPENED), ctx.db.marks.where('world', world));
/** Writes down that a quest of the newest open land is done. The first ones count, each once, no matter who in this world did them. */
function counted(ctx, j) {
  const way = landsOf(ctx, j.world), name = questMark(j.section, j); if (way.land === null || j.section !== way.land || way.done.length >= QUESTS || way.done.includes(name)) return;
  ctx.db.marks.put({ id: `${j.world}/${name}`, world: j.world, name, value: j.gold });
}
const market = (ctx, row) => markOf(ctx, ctx.db.actors.get(row.account)?.world, 'town:forge');
/** What others get to see of a hero. The level is for the foes, which are as strong as those who come. */
function shown(hero) { return JSON.stringify({ ...hero.look, level: levelOf(hero), bulk: derive(hero).bulk }); }
/** Shows others how a hero looks now. */
function face(ctx, hero) { const a = ctx.db.actors.get(me(ctx)); if (a) ctx.db.actors.put({ ...a, look: shown(hero) }); }
function offline(ctx, account) { const p = ctx.db.players.get(account); if (p) ctx.db.players.put({ ...p, online: false, place: '', at: ctx.now }); }

/** Which journals a hero has in it, and how far. */
export const readLog = (row) => { const l = JSON.parse(row.data).log; return { since: l?.since ?? 0, at: { ...l?.at } }; };
const luck = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const NOTHING = { get() {}, where: () => [], put() {}, del() {} };
/** Does one thing from a journal, as if the hero were in that world at that time. It comes out the same wherever it is done. aloud: whether the player is to be told. */
export function replay(ctx, account, id, entry, aloud = false) {
  const [kind, data, seed, at, world] = Array.isArray(entry) ? entry : []; if (!LATER.has(kind)) no('That is not for a journal.');
  const w = ctx.db.worlds.get(String(world)), may = w && friendly(ctx.db, account, w.owner), here = { id: account, hero: id, world: String(world), zone: `${world}/land`, page: '' };
  ACTS[kind]({ ...ctx, now: num(at, ctx.now - 30 * 24 * 60 * MINUTE, ctx.now + 5000), random: luck(num(seed, 0, 2 ** 32)), grant: null, db: { ...ctx.db, foes: undefined, sessions: { get: () => ({ account }) }, actors: { ...NOTHING, get: (k) => (k === account ? here : undefined) }, casts: aloud ? ctx.db.casts : NOTHING, counts: aloud ? ctx.db.counts : NOTHING, marks: may ? ctx.db.marks : { ...NOTHING, get: (k) => ctx.db.marks.get(k) } } }, data ?? {});
}
export function act(ctx, kind, data) {
  if (!Object.hasOwn(ACTS, kind)) no('Your game is out of date. Load the page again.');
  ACTS[kind](ctx, data ?? {});
}
/** The browser is gone. The account keeps its hero and world for next time. others: the same player is still here in another tab. */
export function gone(ctx, others = false) {
  if (ctx.page) for (const c of ctx.db.calls.where('page', ctx.page)) ctx.db.calls.del(c.id);
  const account = ctx.db.sessions.get(ctx.who)?.account; if (!account) return;
  if (!others || (ctx.page && ctx.db.actors.get(account)?.page === ctx.page)) goHome(ctx, account);
  if (!others) offline(ctx, account);
}
export { levelOf };
