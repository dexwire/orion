// The shared worlds: the same calls as local.js, answered by the database.
import { HOST, NAME } from './config.js';
import { makeTables } from './local.js';

const KEY = `orion.token.${HOST}/${NAME}`, q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const TIMES = { actors: 'at', casts: 'at', foes: 'dead', pages: 'at' }; // on the server's clock, and turned into this one's as they come
const within = (work, ms, why) => Promise.race([work, new Promise((_, no) => setTimeout(() => no(new Error(why)), ms))]);

export async function createCloud() {
  const { connect } = await import('../../vendor/spacetime.js'), db = makeTables(), Table = db.casts.constructor; db.pages = new Table('pages', ['who']);
  let link, closed = false, home = null, zone = null, watched = '', round = 0;
  const here = (table, row) => { const k = TIMES[table]; return k && row[k] > 0 ? { ...row, [k]: row[k] + cloud.skew } : row; };
  const changed = (table, row, old) => { if (row) db[table].put(here(table, row)); else if (old) db[table].del(old.id); };
  const cloud = {
    alone: false, db, status: 'joining', skew: 0, onLost: null, get who() { return link?.who; },
    act: (kind, data) => { if (cloud.status !== 'ready') return Promise.reject(new Error('Not connected.')); return link.act(kind, JSON.stringify(data ?? {})).catch((e) => { throw new Error(/out of energy|panic|fatal/i.test(e?.message ?? '') ? 'The server had a hiccup. Try again.' : e?.message || 'That did not work.'); }); },
    /** home: the account with its heroes, worlds and friends. zone: everyone and everything in one place. */
    async watch(what, world, place) {
      if (what === 'home') return watchHome();
      const mine = ++round, before = zone; zone = null; if (!place) { before?.(); return; }
      const next = await link.watch([`SELECT * FROM actors WHERE zone = ${q(place)}`, `SELECT * FROM foes WHERE zone = ${q(place)}`, `SELECT * FROM casts WHERE zone = ${q(place)}`, `SELECT * FROM marks WHERE world = ${q(world)}`]);
      before?.(); if (mine !== round) next(); else zone = next;
    },
    listen(table, f) { db[table].ears.push(f); return () => { db[table].ears = db[table].ears.filter((g) => g !== f); }; },
    /** Waits a moment for what an answer changed, if it has not come yet. */
    settle: () => new Promise((r) => setTimeout(r, 120)), save() {}, close() { closed = true; cloud.status = 'closed'; link?.close(); },
  };
  async function watchHome() {
    const me = db.sessions.get(link.who)?.account; if (!me) return; const others = [...db.friends.where('a', me), ...db.friends.where('b', me)].map((f) => (f.a === me ? f.b : f.a)).sort(), key = [me, ...others].join(); if (key === watched) return; watched = key; const before = home;
    const next = await link.watch([`SELECT * FROM heroes WHERE account = ${q(me)}`, `SELECT * FROM friends WHERE a = ${q(me)}`, `SELECT * FROM friends WHERE b = ${q(me)}`, ...[me, ...others].flatMap((id) => [`SELECT * FROM players WHERE id = ${q(id)}`, `SELECT * FROM worlds WHERE owner = ${q(id)}`])]);
    before?.(); if (watched !== key) return next(); home = next; await watchHome(); // the friends are known only now
  }
  const open = (token) => within(connect(HOST, NAME, token, changed, () => { if (!closed && cloud.status === 'ready') { cloud.status = 'lost'; cloud.onLost?.(); } }), 12000, 'The shared worlds did not answer.');
  let token = null; try { token = localStorage.getItem(KEY); } catch { /* private window */ }
  try { link = await open(token).catch((e) => { if (!token) throw e; return open(null); }); } catch (e) { console.warn(e); throw new Error('The shared worlds cannot be reached now. You can still play alone.'); }
  try { localStorage.setItem(KEY, link.token); } catch { /* private window */ }
  await link.watch([`SELECT * FROM sessions WHERE id = ${q(link.who)}`, `SELECT * FROM pages WHERE id = ${q(link.page)}`]); const came = db.pages.get(link.page); if (came) cloud.skew = Date.now() - came.at;
  if (Math.abs(cloud.skew) < 2500) cloud.skew = 0; cloud.status = 'ready'; db.friends.ears.push(() => { queueMicrotask(() => watchHome().catch((e) => console.warn(e))); }); return cloud;
}
