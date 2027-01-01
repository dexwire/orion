// The shared worlds: the same calls as local.js. The database keeps what lasts: accounts, friends, heroes, worlds, and who is in which. All else goes straight between the browsers of those who play together (live.js).
import { HOST, NAME } from './config.js';
import { OPEN } from '../rules/open.js';
import { LATER, LIVE, RULES } from './logic.js';
import { createJournal } from './journal.js';
import { createLines } from './lines.js';
import { createLive } from './live.js';
import { Table, makeTables } from './local.js';

const KEY = `orion.token.${HOST}/${NAME}`, q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const TIMES = { casts: 'at', pages: 'at' }; // on the server's clock, and turned into this one's as they come
const within = (work, ms, why) => Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error(why)), ms))]);

export async function createCloud() {
  const { connect } = await import('../../vendor/spacetime.js'), db = makeTables(), people = new Table('people', []), me = () => db.sessions.get(link?.who)?.account; db.pages = new Table('pages', ['who']);
  let link, closed = false, home = null, zone = null, watched = '', round = 0;
  const here = (table, row) => { const k = TIMES[table]; return k && row[k] > 0 ? { ...row, [k]: row[k] + cloud.skew } : row; };
  const lines = createLines((page, letter) => cloud.act('call', { to: page, data: JSON.stringify(letter) }));
  const won = (share) => { cloud.act('slay', { list: [share] }).catch((e) => console.warn(e)); };
  let store = null; try { store = localStorage; } catch { /* private window */ }
  const journal = createJournal({ db, me, store, now: () => Date.now() - cloud.skew, call: (kind, data) => ask(kind, data), told: (row) => db.casts.put({ ...row, id: `${link.page}${telling++}`, at: Date.now() }) }); let telling = 0;
  const ask = (kind, data) => link.act(kind, JSON.stringify(data ?? {})).catch((e) => { throw new Error(/out of energy|panic|fatal/i.test(e?.message ?? '') ? 'The server had a hiccup. Try again.' : e?.message || 'That did not work.'); });
  const live = createLive({ db, me, won, dial: lines.dial, news: (...a) => cloud.news?.(...a) }); lines.serve(live.welcome);
  /** Who came, left or changed clothes. It waits for all that comes at once. */
  let asked = false; const roster = () => { if (asked) return; asked = true; queueMicrotask(() => { asked = false; const own = people.rows.get(me()); if (watching && watching.seen && own?.page !== link.page) { watching = null; journal.flush(); live.leave(); return; } if (!watching) return; if (own) watching.seen = true; live.people([...people.rows.values()]); }); }; let watching = null;
  const changed = (table, row, old) => {
    if (table === 'actors') { if (row) people.put(row); else people.del(old.id); return roster(); }
    if (table === 'calls') { if (row && row.page === link?.page) lines.letter({ account: row.from, page: row.back }, row.data, () => live.keeps); return; }
    if (table === 'heroes') return journal.row(row, old);
    if (row) db[table].put(here(table, row)); else if (old) db[table].del(old.id);
  };
  const cloud = {
    alone: false, db, status: 'joining', skew: 0, onLost: null, news: null, live, get who() { return link?.who; },
    act: (kind, data) => { if (cloud.status !== 'ready') return Promise.reject(new Error('Not connected.')); if (LIVE.has(kind)) { live.act(kind, data); return Promise.resolve(); }
      const own = LATER.has(kind) && people.rows.get(me()); if (own) { try { journal.add(own.hero, own.world, kind, data ?? {}); return Promise.resolve(); } catch (e) { return Promise.reject(e); } }
      if (kind !== 'call' && kind !== 'hello') journal.flush(); return ask(kind, data); },
    /** home: the account with its heroes, worlds and friends. zone: everyone and everything in one place. */
    async watch(what, world, place) {
      if (what === 'home') return watchHome();
      const mine = ++round, before = zone; zone = null; watching = null; live.leave(); if (!place) { before?.(); return; }
      const next = await link.watch([`SELECT * FROM actors WHERE world = ${q(world)}`, `SELECT * FROM calls WHERE page = ${q(link.page)}`, `SELECT * FROM casts WHERE zone = ${q(place)}`, `SELECT * FROM casts WHERE zone = ${q(`@${me()}`)}`, `SELECT * FROM marks WHERE world = ${q(world)}`]);
      before?.(); if (mine !== round) return next(); zone = next; const known = live.enter(world, place); watching = { seen: false }; roster(); await Promise.race([known, new Promise((r) => setTimeout(r, 7000))]);
    },
    listen(table, f) { db[table].ears.push(f); return () => { db[table].ears = db[table].ears.filter((g) => g !== f); }; },
    /** Waits a moment for what an answer changed, if it has not come yet. */
    settle: () => new Promise((r) => setTimeout(r, 120)), save() { journal.flush(); }, close() { closed = true; if (cloud.status === 'ready') journal.close(); removeEventListener('pagehide', away); document.removeEventListener('visibilitychange', away); live.leave(); lines.close(); cloud.status = 'closed'; link?.close(); },
  };
  async function watchHome() {
    const me = db.sessions.get(link.who)?.account; if (!me) return; const others = [...db.friends.where('a', me), ...db.friends.where('b', me)].map((f) => (f.a === me ? f.b : f.a)).sort(), key = [me, ...others].join(); if (key === watched) return; watched = key; const before = home;
    const next = await link.watch([`SELECT * FROM heroes WHERE account = ${q(me)}`, `SELECT * FROM friends WHERE a = ${q(me)}`, `SELECT * FROM friends WHERE b = ${q(me)}`, ...[me, ...others].flatMap((id) => [`SELECT * FROM players WHERE id = ${q(id)}`, `SELECT * FROM worlds WHERE owner = ${q(id)}`])]);
    before?.(); if (watched !== key) return next(); home = next; journal.recover(); await watchHome(); // the friends are known only now
  }
  const away = (e) => { if (e.type === 'pagehide' || document.hidden) journal.flush(); };
  const open = (token) => within(connect(HOST, NAME, token, changed, () => { if (!closed && cloud.status === 'ready') { cloud.status = 'lost'; cloud.onLost?.(); } }), 12000, 'The shared worlds did not answer.');
  let token = null; try { token = localStorage.getItem(KEY); } catch { /* private window */ }
  try { link = await open(token).catch((e) => { if (!token) throw e; return open(null); }); } catch (e) { console.warn(e); throw new Error('The shared worlds cannot be reached now. You can still play alone.'); }
  try { localStorage.setItem(KEY, link.token); } catch { /* private window */ }
  await link.watch([`SELECT * FROM sessions WHERE id = ${q(link.who)}`, `SELECT * FROM pages WHERE id = ${q(link.page)}`]); const came = db.pages.get(link.page); if (came) cloud.skew = Date.now() - came.at;
  if (Math.abs(cloud.skew) < 2500) cloud.skew = 0; await ask('version').catch((e) => { const rules = +(e.message.match(/^Rules (\d+)/)?.[1] ?? 1); OPEN.nodes = rules >= 2; OPEN.arms = rules >= 3; if (rules < RULES) console.warn('The database has to be published again.'); }); cloud.status = 'ready'; addEventListener('pagehide', away); document.addEventListener('visibilitychange', away); db.friends.ears.push(() => { queueMicrotask(() => watchHome().catch((e) => console.warn(e))); }); return cloud;
}
