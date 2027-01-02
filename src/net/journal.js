// What a hero does between two saves. It counts at once on this computer, by the same rules as in the database, and is written down in a journal.
// The journal goes to the database when something is bought or finished, when the hero leaves a world, and every two minutes if there is anything new. The database then does the same things in the same order, with the same luck.
// A copy stays in this browser until the database has it. After a crash it is sent the next time. Each entry has a number and the hero keeps the last one that counted, so nothing counts twice, and nothing another device did is undone.
import { LATER, Refusal, readLog, replay } from './logic.js';

const PAUSE = 120_000, PART = 15_000, KEY = 'orion.journal.', NONE = { get() {}, where: () => [], put() {}, del() {} };

/**
 * db: the tables the game looks at.   me: () => this player's account.   now: the time by the clock of the database.
 * call(kind, data): asks the database.   store: where the copy is kept, such as localStorage.   told(row): something for the player, such as what they earned.
 */
export function createJournal({ db, me, now = Date.now, call, store, told = () => {} }) {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`, bases = new Map(); // bases: heroes as the database has them
  let hero = null, list = [], first = 1, sent = 0, timer = null, over = false; // list: [kind, data, seed, time, world]. first: the number of the first one in it. sent: the last number that is on its way
  const tables = (row, out) => ({ heroes: { get: (k) => (k === row.id ? { ...out.row } : undefined), put: (r) => { out.row = r; out.new = true; }, where: () => [] }, sessions: { get: () => ({ account: me() }) }, worlds: db.worlds, friends: db.friends });
  const play = (row, entry, more) => { const out = { row }; replay({ who: 'here', now: now(), db: { ...tables(row, out), marks: { ...NONE, get: (k) => db.marks.get(k) }, casts: NONE, counts: NONE, ...more } }, me(), row.id, entry, !!more); return out; };
  const keep = () => { if (!hero) return; try { if (list.length) store?.setItem(KEY + id, JSON.stringify({ hero, first, list })); else store?.removeItem(KEY + id); } catch { /* full, or a private window */ } };
  /** Forgets what the database has written down. */
  const drop = (last) => { const n = Math.min(list.length, last - first + 1); if (n > 0) { list.splice(0, n); first += n; keep(); } };
  function show(k) {
    let row = bases.get(k); if (!row) return;
    if (k === hero) { drop(readLog(row).at[id] ?? 0); for (const e of list) try { row = play(row, e).row; } catch (error) { if (!(error instanceof Refusal)) console.warn(error); } }
    if (db.heroes.rows.get(k)?.data !== row.data || db.heroes.rows.get(k)?.name !== row.name) db.heroes.put(row);
  }
  async function post(j, who, n, entries) { // in parts, because one letter may only be so long
    for (let i = 0; i < entries.length;) { const part = []; let size = 0; while (i + part.length < entries.length && part.length < 200) { const e = entries[i + part.length], l = JSON.stringify(e).length + 1; if (part.length && size + l > PART) break; size += l; part.push(e); } await call('play', { hero: who, j, n: n + i, list: part }); i += part.length; }
  }
  const journal = {
    id, get waiting() { return list.length; },
    /** A hero as the database has it now. */
    row(row, old) { if (row) { bases.set(row.id, row); show(row.id); } else if (old) { bases.delete(old.id); db.heroes.del(old.id); } },
    /** Does something at once, and writes it down. Throws a Refusal if it is not allowed. */
    add(k, world, kind, data) {
      if (k !== hero) { journal.flush(); if (list.length) { list = []; } hero = k; first = sent + 1; }
      const row = db.heroes.get(k); if (!row) throw new Refusal('That hero is not here.'); const entry = [kind, data, Math.floor(Math.random() * 2 ** 32), now(), world], casts = [], marks = [];
      const out = play(row, entry, { casts: { ...NONE, put: (r) => casts.push(r) }, marks: { ...NONE, get: (m) => db.marks.get(m), put: (r) => marks.push(r) } });
      if (out.new) {
        const same = kind === 'deed' && list.find((e, i) => first + i > sent && e[0] === 'deed' && e[1].what === data.what && !e[1].of && !data.of && e[4] === world); if (same) same[1] = { ...same[1], n: Math.round(((same[1].n ?? 1) + (data.n ?? 1)) * 10) / 10 }; else list.push(entry);
        keep(); db.heroes.put(out.row); timer ??= setTimeout(() => journal.flush(), PAUSE);
      }
      for (const m of marks) db.marks.put(m); for (const c of casts) told(c); if (marks.length) journal.flush(); // others want to know that a dungeon is cleared
    },
    /** Sends what is new. Whatever is asked of the database next comes after it. */
    flush() {
      clearTimeout(timer); timer = null; const last = first + list.length - 1; if (!hero || last <= sent) return Promise.resolve(); const from = sent + 1, was = sent, who = hero; sent = last;
      return post(id, who, from, list.slice(from - first)).then(() => { setTimeout(() => { if (who === hero && last >= first) { drop(last); show(who); } }, 1500); }, (e) => { console.warn('The journal could not be sent yet.', e); if (sent === last) sent = was; if (who === hero && !over) timer ??= setTimeout(() => journal.flush(), PAUSE / 4); });
    },
    /** Sends what an earlier visit left behind. */
    async recover() {
      const old = []; try { for (let i = 0; i < (store?.length ?? 0); i++) { const k = store.key(i); if (k.startsWith(KEY) && k !== KEY + id) old.push(k); } } catch { return; }
      for (const k of old) { let o; try { o = JSON.parse(store.getItem(k)); } catch { /* broken */ } if (!o?.list) { store.removeItem(k); continue; } if (!bases.has(o.hero)) continue; // somebody else's
        try { await post(k.slice(KEY.length), o.hero, o.first, o.list); store.removeItem(k); } catch (e) { console.warn('An old journal could not be sent yet.', e); } }
    },
    close() { over = true; journal.flush(); clearTimeout(timer); timer = null; },
  };
  return journal;
}
export { LATER };
