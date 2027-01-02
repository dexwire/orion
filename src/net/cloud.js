// The shared worlds: the same calls as local.js. The database keeps what lasts: accounts, friends, heroes, worlds, and who is in which. All else goes straight between the browsers of those who play together (live.js).
import { HOST, NAME } from './config.js';
import { OPEN } from '../rules/open.js';
import { LATER, LIVE, RULES } from './logic.js';
import { createJournal } from './journal.js';
import { createLines } from './lines.js';
import { createLive } from './live.js';
import { Table, makeTables } from './local.js';

const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const TIMES = { casts: 'at', pages: 'at' }; // on the server's clock, and turned into this one's as they come
const TRIES = [0.3, 1, 2, 3, 5, 5, 8, 8, 10, 10, 15, 15, 20, 20, 30, 30, 30, 30], CALM = 15_000, GONE = 'The connection is coming back. Try again in a moment.'; // seconds until each try to get back to the database
const within = (work, ms, why) => Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error(why)), ms))]);

/**
 * token: from mail.js. An error with stale means that the database did not take it.   renew(): a token for later, when the first one has run out.
 * If the connection to the database drops, the status is 'away' until there is a new one. The game goes on meanwhile: the lines between browsers do not need the database, and what the hero earns is in the journal. Only if it does not come back is onLost called.
 */
export async function createCloud(token, renew = async () => token) {
  const { connect } = await import('../../vendor/spacetime.js'), db = makeTables(), people = new Table('people', []), me = () => db.sessions.get(link?.who)?.account; db.pages = new Table('pages', ['who']);
  let link, closed = false, home = null, zone = null, watched = '', round = 0, spot = null, seen = null, drop = () => {}, wake = () => {}, turns = 0; const ours = new Set(); // ours: every connection this page has had. spot: the place one is in, for going back to it. seen: what the database has sent since the connection came back
  const here = (table, row) => { const k = TIMES[table]; return k && row[k] > 0 ? { ...row, [k]: row[k] + cloud.skew } : row; };
  const lines = createLines((page, letter) => cloud.act('call', { to: page, data: JSON.stringify(letter) }));
  const won = (share) => { cloud.act('slay', { list: [share] }).catch((e) => console.warn(e)); };
  let store = null; try { store = localStorage; } catch { /* private window */ }
  const journal = createJournal({ db, me, store, now: () => Date.now() - cloud.skew, call: (kind, data) => ask(kind, data), told: (row) => db.casts.put({ ...row, id: `${link.page}${telling++}`, at: Date.now() }) }); let telling = 0;
  const ask = (kind, data) => { if (cloud.status === 'away') return Promise.reject(new Error(GONE)); return say(kind, data); };
  const say = (kind, data) => Promise.race([link.act(kind, JSON.stringify(data ?? {})), link.dead]).catch((e) => { throw new Error(/out of energy|panic|fatal/i.test(e?.message ?? '') ? 'The server had a hiccup. Try again.' : e?.message || 'That did not work.'); });
  const live = createLive({ db, me, won, dial: lines.dial, news: (...a) => cloud.news?.(...a) }); lines.serve(live.welcome);
  /** Who came, left or changed clothes. It waits for all that comes at once. */
  let asked = false; const roster = () => { if (asked) return; asked = true; queueMicrotask(() => { asked = false; const own = people.rows.get(me()); if (watching && watching.seen && own?.page !== link.page) { watching = null; journal.flush(); live.leave(); return; } if (!watching) return; if (own) watching.seen = true; live.people([...people.rows.values()]); }); }; let watching = null;
  const changed = (table, row, old) => {
    if (row) seen?.add(`${table}/${row.id}`);
    if (table === 'actors') { if (!row && old.id === me() && cloud.status === 'away') return; // the database has noticed too, and the hero is about to go back
      if (row) people.put(row); else people.del(old.id); return roster(); }
    if (table === 'calls') { if (row && row.page === link?.page) lines.letter({ account: row.from, page: row.back }, row.data, () => live.keeps); return; }
    if (table === 'heroes') return journal.row(row, old);
    if (row) db[table].put(here(table, row)); else if (old) db[table].del(old.id);
  };
  const around = (world, place) => [`SELECT * FROM actors WHERE world = ${q(world)}`, `SELECT * FROM calls WHERE page = ${q(link.page)}`, `SELECT * FROM casts WHERE zone = ${q(place)}`, `SELECT * FROM casts WHERE zone = ${q(`@${me()}`)}`, `SELECT * FROM marks WHERE world = ${q(world)}`];
  const cloud = {
    alone: false, db, status: 'joining', skew: 0, onLost: null, news: null, live, get who() { return link?.who; },
    act: (kind, data) => { if (cloud.status !== 'ready' && cloud.status !== 'away') return Promise.reject(new Error('Not connected.')); if (LIVE.has(kind)) { live.act(kind, data); return Promise.resolve(); }
      const own = LATER.has(kind) && people.rows.get(me()); if (own) { try { journal.add(own.hero, own.world, kind, data ?? {}); return Promise.resolve(); } catch (e) { return Promise.reject(e); } }
      if (kind !== 'call' && kind !== 'hello') journal.flush(); return ask(kind, data); },
    /** home: the account with its heroes, worlds and friends. zone: everyone and everything in one place. */
    async watch(what, world, place) {
      if (what === 'home') return watchHome();
      const mine = ++round, before = zone; zone = null; watching = null; spot = null; live.leave(); if (!place) { before?.(); return; } if (cloud.status === 'away') throw new Error(GONE);
      const next = await link.watch(around(world, place));
      before?.(); if (mine !== round) return next(); zone = next; spot = { world, place }; const known = live.enter(world, place); watching = { seen: false }; roster(); await Promise.race([known, new Promise((r) => setTimeout(r, 7000))]);
    },
    listen(table, f) { db[table].ears.push(f); return () => { db[table].ears = db[table].ears.filter((g) => g !== f); }; },
    /** Waits a moment for what an answer changed, if it has not come yet. */
    settle: () => new Promise((r) => setTimeout(r, 120)), save() { journal.flush(); }, close() { closed = true; if (cloud.status === 'ready' || cloud.status === 'away') journal.close(); drop(new Error('Not connected.')); wake(); removeEventListener('online', hurry); removeEventListener('pagehide', away); document.removeEventListener('visibilitychange', away); live.leave(); lines.close(); cloud.status = 'closed'; link?.close(); },
  };
  async function watchHome() {
    const me = db.sessions.get(link.who)?.account; if (!me) return; const others = [...db.friends.where('a', me), ...db.friends.where('b', me)].map((f) => (f.a === me ? f.b : f.a)).sort(), key = [me, ...others].join(); if (key === watched) return; watched = key; const before = home;
    const next = await link.watch([`SELECT * FROM heroes WHERE account = ${q(me)}`, `SELECT * FROM friends WHERE a = ${q(me)}`, `SELECT * FROM friends WHERE b = ${q(me)}`, ...[me, ...others].flatMap((id) => [`SELECT * FROM players WHERE id = ${q(id)}`, `SELECT * FROM worlds WHERE owner = ${q(id)}`])]);
    before?.(); if (watched !== key) return next(); home = next; journal.recover(); await watchHome(); // the friends are known only now
  }
  const away = (e) => { if (e.type === 'pagehide' || document.hidden) journal.flush(); };
  const open = async (token) => {
    let fall; const dead = new Promise((_, no) => { fall = no; }); dead.catch(() => {}); let it = null;
    const opening = connect(HOST, NAME, token, changed, () => { fall(new Error(GONE)); if (it && it === link && !closed && cloud.status === 'ready') lost(); });
    it = Object.assign(await within(opening, 12000, 'The shared worlds did not answer.').catch((e) => { opening.then((l) => l.close(), () => {}); throw e; }), { dead }); drop = fall; const { watch } = it; it.watch = (q) => Promise.race([watch(q), dead]); return it;
  };
  const hurry = () => wake();
  /** The connection is gone. Tries to get it back, and puts everything where it was. */
  async function lost() {
    cloud.status = 'away'; home = zone = null; watching = null; cloud.news?.('away');
    for (const wait of TRIES) {
      await new Promise((ok) => { const t = setTimeout(ok, wait * 1000); wake = () => { clearTimeout(t); ok(); }; }); if (closed) return;
      try { await within(back(), CALM, 'The shared worlds did not answer.'); if (!closed) cloud.news?.('back'); return; } catch (e) { if (closed) return; turns++; seen = null; const was = link; drop(e); try { was.close(); } catch { /* it is closed already */ } console.warn('Not back yet.', e); if (e?.kicked || /verify token/.test(e?.message)) break; }
    }
    cloud.status = 'lost'; cloud.onLost?.();
  }
  async function back() {
    const go = ++turns, mine = people.rows.get(me()), key = await renew(); if (!key) throw new Error('verify token'); const it = await open(key); if (closed || go !== turns) { it.close(); throw new Error(GONE); }
    ours.add(link.page).add(it.page); link = it; seen = new Set(); watched = ''; await first(); await watchHome(); const gone = ['players', 'heroes', 'friends', 'worlds'];
    if (spot && mine) {
      const at = spot, turn = round, next = await link.watch(around(at.world, at.place)), now = seen.has(`actors/${me()}`) ? people.rows.get(me()) : null;
      if (turn !== round) next(); else {
        if (now && !ours.has(now.page)) throw Object.assign(new Error('The game is open somewhere else.'), { kicked: true });
        const state = JSON.stringify((JSON.parse(db.actors.get(me())?.state || '[0,0,0,0,0]')).slice(0, 5)), zoneName = at.place.slice(at.world.length + 1);
        try { await say('enter', { world: at.world, zone: zoneName, hero: mine.hero, state }); } catch (e) { if (link !== it || e.message === GONE || /hiccup/.test(e.message)) throw e; console.warn(e); spot = null; } // that world is closed to them now
        for (let i = 0; spot && i < 50 && people.rows.get(me())?.page !== link.page; i++) await new Promise((ok) => setTimeout(ok, 40));
        if (turn !== round) next(); else { zone = next; gone.push('actors', 'marks'); }
      }
    }
    await Promise.race([it.dead, null]); if (link !== it) throw new Error(GONE); const fresh = seen; seen = null;
    for (const table of gone) for (const row of [...(table === 'actors' ? people : db[table]).rows.values()]) if (!fresh.has(`${table}/${row.id}`)) changed(table, null, row);
    cloud.status = 'ready'; if (spot) { watching = { seen: false }; live.retry(); roster(); } else live.leave(); journal.flush();
  }
  try { link = await open(token); } catch (e) { console.warn(e); if (/verify token/.test(e?.message)) throw Object.assign(new Error('You have to sign in again.'), { stale: true }); throw new Error('The shared worlds cannot be reached now. You can still play alone.'); }
  /** What is asked of every new connection before anything else. */
  async function first() {
    await link.watch([`SELECT * FROM sessions WHERE id = ${q(link.who)}`, `SELECT * FROM pages WHERE id = ${q(link.page)}`]); const came = db.pages.get(link.page); if (came) cloud.skew = Date.now() - came.at;
    if (Math.abs(cloud.skew) < 2500) cloud.skew = 0; await say('version').catch((e) => { const rules = +(e.message.match(/^Rules (\d+)/)?.[1] ?? 1); OPEN.nodes = rules >= 2; OPEN.arms = rules >= 3; if (rules < RULES) console.warn('The database has to be published again.'); });
  }
  await first(); cloud.status = 'ready'; addEventListener('online', hurry); addEventListener('pagehide', away); document.addEventListener('visibilitychange', away); db.friends.ears.push(() => { queueMicrotask(() => watchHome().catch((e) => console.warn(e))); }); return cloud;
}
