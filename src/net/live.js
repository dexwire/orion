// Playing together in one world. Nothing here goes through the database: where everyone is, every blow and every foe go straight from browser to browser.
//
// Whoever has been in the world the longest keeps it: their browser runs the rules in logic.js for everyone there, and tells the others what changed. If they leave, the next one goes on with what it knows.
// Someone who cannot reach the keeper plays in a copy of their own, and tries again every now and then.
import { LIVE, act } from './logic.js';
import { Table } from './local.js';
import { packer, unpacker } from './pack.js';

const TABLES = ['actors', 'foes', 'casts'], BEAT = 50, SLOW = { actors: 1000, foes: 5000 }, FAR = 80, CHUNK = 250, WAIT = 9000, SILENT = 12000, OLD = 5000, FULL = 400_000, VERSION = 2; // VERSION goes up when browsers with the old one would not understand
const AGAIN = [3, 8, 20, 45]; // seconds until the next try
const spotOf = (row) => { try { const s = JSON.parse(row.state); return [s[0], s[2]]; } catch { return [0, 0]; } };

/**
 * db: the tables that the game looks at.   me: () => this player's account.
 * dial(row, got, lost): reaches the browser of a player, and answers with { send(bytes), close(), busy() } once there is a line.
 * won(share): this player had a hand in beating a foe.   news(what, name): for the player, 'alone', 'together' or 'old' if the two have different versions of the game.
 */
export function createLive({ db, me, dial, won, news = () => {}, clock = Date.now }) {
  let world = '', zone = '', all = new Map(), up = null, trying = null, tries = 0, again = null, beat = null, timer = null, last = 0, round = 0, deaf = false, settled = null;
  const down = new Map(); // the lines to everyone this browser keeps the world for, by account
  const counts = new Table('counts', []), none = { get() {}, where: () => [], put() {}, del() {} }, ctxOf = (who) => ({ who, now: clock(), random: Math.random, page: '', db: { ...Object.fromEntries(TABLES.map((t) => [t, db[t]])), counts, heroes: none, marks: db.marks, sessions: { get: (id) => ({ id, account: id }) } }, grant: (to, share) => { if (to === me()) won(share); else down.get(to)?.gifts.push(share); } });
  const keeper = () => [...all.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1))[0], keeps = () => !!world && !up && keeper()?.id === me();
  const run = (who, kind, data) => { if (LIVE.has(kind)) act(ctxOf(who), kind, data); };
  const ready = () => { settled?.(); settled = null; };

  // ---------------------------------------------------------------- Telling the others
  /** Notes what changed, for every line. What comes later is added to what has not been sent yet. */
  function note(table, row, old) {
    if (deaf || !down.size) return; const id = (row ?? old).id, key = `${table}/${id}`; if (table === 'casts' && !row) return; // everyone clears those away on their own
    let cols = null; if (row) { if (!old) cols = row; else { cols = {}; for (const k in row) if (k !== 'at' && row[k] !== old[k]) cols[k] = row[k]; } }
    const moves = cols && old && !Object.keys(cols).some((k) => k !== 'state'), spot = moves ? spotOf(row) : null;
    if (table === 'foes' && moves && cols.state === undefined) return;
    let from = null; if (table === 'casts') { const d = JSON.parse(row.data), a = d.k === 'foe' ? db.foes.rows.get(`${zone}/${d.id}`) : db.actors.rows.get(row.from); if (a && d.k !== 'wave') from = spotOf(a); } // what someone does is seen by those who are near, and what a foe does by those who are near the foe
    for (const line of down.values()) {
      if (from) { const o = db.actors.rows.get(line.id); if (o) { const s = spotOf(o); if (Math.hypot(s[0] - from[0], s[1] - from[1]) > FAR) continue; } }
      if (moves && (table === 'actors' ? id : row.keeper) === line.id) continue; // they know
      const was = line.out.get(key); if (was?.cols && cols) { Object.assign(was.cols, cols); if (moves) was.spot = spot; else was.soon = true; } else { line.out.delete(key); line.out.set(key, { table, id, cols: cols && { ...cols }, spot, soon: !moves }); }
    }
    tick();
  }
  function tick() { const gone = clock() - last; if (gone >= BEAT) flush(); else timer ??= setTimeout(flush, BEAT - gone); }
  function flush() {
    clearTimeout(timer); timer = null; last = clock(); let more = false;
    for (const line of down.values()) {
      if (line.busy() > FULL) { more = true; continue; } const own = db.actors.rows.get(line.id), [x, z] = own ? spotOf(own) : [0, 0], list = [];
      for (const [key, c] of line.out) {
        if (!c.soon) { // Only walks about. Foes that are far from this player matter to those who are near them, and hardly to this one
          const t = line.told.get(key) ?? 0, far = Math.hypot(c.spot[0] - x, c.spot[1] - z) > FAR || c.cols.state === undefined; if (far && last - t < SLOW[c.table]) { more = true; continue; }
        }
        line.told.set(key, last); line.out.delete(key); if (!c.cols) line.told.delete(key); list.push([TABLES.indexOf(c.table), c.id, c.cols]);
      }
      if (list.length || line.gifts.length) { const gifts = line.gifts.splice(0); line.send(line.pack({ t: last, l: list, ...(gifts.length && { g: gifts }) })); line.sent = last; }
    }
    if (more) timer ??= setTimeout(flush, 250);
  }
  /** Someone has reached this browser. Answers with what to do with their messages, or nothing if this is not the keeper. */
  function welcome(id, wire) {
    if (!keeps() || !all.has(id) || id === me()) return null; drop(id);
    const unpack = unpacker(), line = { ...wire, pack: packer(), id, out: new Map(), told: new Map(), gifts: [], sent: clock() }; down.set(id, line);
    const a = all.get(id); db.actors.put({ ...a, at: clock() });
    const rows = TABLES.slice(0, 2).flatMap((t, i) => [...db[t].rows.values()].map((r) => [i, r.id, r])); line.out.clear();
    for (let i = 0; i === 0 || i < rows.length; i += CHUNK) line.send(line.pack({ t: clock(), l: rows.slice(i, i + CHUNK), first: i === 0, last: i + CHUNK >= rows.length, v: VERSION }));
    return { got(bytes) { if (down.get(id) !== line) return; let list; try { list = unpack(bytes); } catch (e) { console.warn('A player sent something that cannot be read.', e); return drop(id); } try { if (Array.isArray(list)) run(id, String(list[0]), list[1]); } catch (e) { console.warn('Something odd came from another player.', e); } tick(); }, lost() { if (down.get(id) === line) drop(id); } };
  }
  function drop(id) { const line = down.get(id); if (!line) return; down.delete(id); line.close(); if (id !== me()) db.actors.del(id); }

  // ---------------------------------------------------------------- Being told
  function told(line, bytes) {
    let m; try { m = line.unpack(bytes); } catch { m = null; } if (!m || (m.first && m.v !== VERSION)) return m === null || m.first ? line.fail(new Error('That is another version of the game.'), true) : undefined; const now = clock(); line.heard = now; line.skew = Math.max(line.skew, m.t - now); // the quickest message says best how their clock differs
    if (m.first) line.left = new Set(['actors', 'foes'].flatMap((t) => [...db[t].rows.keys()].map((id) => `${t}/${id}`)));
    for (const [n, id, cols] of m.l ?? []) {
      const t = TABLES[n], table = db[t]; line.left?.delete(`${t}/${id}`); if (!table) continue; if (!cols) { if (id !== me()) table.del(id); continue; }
      const old = table.rows.get(id); if (!old && cols.id !== id) continue; const row = { ...old, ...cols }; if (t !== 'foes') row.at = now; else if (cols.dead > 0) row.dead = cols.dead - line.skew;
      if (t === 'casts') for (const c of [...table.rows.values()]) if (now - c.at > OLD) table.del(c.id);
      table.put(row);
    }
    if (m.last) { for (const key of line.left ?? []) { const [, t, id] = key.match(/^(\w+)\/(.*)$/); if (id !== me()) db[t].del(id); } line.left = null; if (up !== line) { up = line; tries = 0; news('together', line.name); } ready(); }
    for (const share of m.g ?? []) won(share);
  }
  /** Goes on without the keeper: what is here stays, and everyone else goes until there is a line to them again. */
  function alone() { up = null; for (const a of [...db.actors.rows.values()]) if (a.id !== me()) db.actors.del(a.id); }
  function cut() { clearTimeout(again); again = null; const line = trying ?? up; trying = null; round++; line?.close(); if (up) alone(); }

  /** Finds out who keeps the world, and gets a line to them if that is someone else. */
  function look() {
    if (!world) return; const k = keeper(); if (!k) return;
    for (const id of [...down.keys()]) if (!all.has(id) || k.id !== me()) drop(id);
    if (k.id === me()) { if (trying || up) cut(); ready(); return; }
    const line = trying ?? up; if (line) { if (line.page === k.page) return; cut(); tries = 0; }
    if (again) { if (again.page === k.page) return; clearTimeout(again.id); again = null; tries = 0; }
    const mine = ++round, it = { page: k.page, name: k.name, skew: -Infinity, heard: clock(), pack: packer(), unpack: unpacker(), close() {} }; trying = it;
    const fail = it.fail = (why, old = false) => {
      if (mine !== round) return; round++; it.close(); const was = up === it; trying = null; if (was) alone(); ready(); if (!was && tries === 0) news(old ? 'old' : 'alone', k.name); if (why) console.warn('No line to the keeper of this world.', why);
      const wait = was ? 0.5 : AGAIN[Math.min(tries++, AGAIN.length - 1)]; again = { page: k.page, id: setTimeout(() => { again = null; look(); }, wait * 1000) };
    };
    const late = setTimeout(() => { if (up !== it) fail(new Error('It took too long.')); }, WAIT);
    Promise.resolve().then(() => dial(k, (bytes) => { if (mine === round) { told(it, bytes); if (up === it) trying = null; } }, () => { clearTimeout(late); fail(); })).then((wire) => { if (mine !== round) return wire.close(); Object.assign(it, { send: wire.send, close: wire.close, busy: wire.busy }); }, (e) => { clearTimeout(late); fail(e); });
  }

  const live = {
    /** Whether this browser runs the rules for the others. */
    get keeps() { return keeps(); }, get with() { return up ? up.name : null; }, get lines() { return down.size; }, welcome,
    /** Steps into a world. Answers once it is known who keeps it, and what goes on there. */
    enter(w, z) { live.leave(); world = w; zone = z; counts.put({ id: 'cast', n: clock() }); beat = setInterval(() => { const now = clock(); for (const l of down.values()) if (now - l.sent > 2000) { l.sent = now; l.send(l.pack({ t: now })); } if (up && now - up.heard > SILENT) { const line = up; cut(); tries = 0; console.warn(`${line.name} has gone quiet.`); look(); } }, 1000); return new Promise((done) => { settled = done; }); },
    leave() { ready(); clearInterval(beat); clearTimeout(timer); timer = null; clearTimeout(again?.id); again = null; for (const id of [...down.keys()]) drop(id); const line = trying ?? up; trying = up = null; round++; tries = 0; line?.close(); world = zone = ''; all = new Map(); for (const t of TABLES) for (const r of [...db[t].rows.values()]) if (t !== 'casts' || !r.zone.startsWith('@')) db[t].del(r.id); },
    /** Who is in this world, as the database has it. It only hears who comes and goes, and how they look. */
    people(rows) {
      if (!world) return; all = new Map(rows.filter((r) => r.world === world && r.zone === zone).map((r) => [r.id, r]));
      for (const r of all.values()) { const a = db.actors.rows.get(r.id); if (a ? !up && (a.look !== r.look || a.name !== r.name) : r.id === me()) db.actors.put({ ...r, ...(a && { state: a.state, hp: a.hp, most: a.most, at: a.at }), ...(!a && { at: clock() }) }); }
      look();
    },
    act(kind, data) {
      if (!world) return; const line = up; if (!line) return run(me(), kind, data);
      if ((kind === 'move' || kind === 'steer') && line.busy() > FULL / 4) return; line.send(line.pack([kind, data]));
      if (kind === 'move' || kind === 'steer') run(me(), kind, kind === 'steer' ? { list: data.list.map(([id, s]) => [id, s]) } : data); // no need to wait to know where one is
    },
  };
  for (const t of TABLES) db[t].ears.push((row, old) => note(t, row, old));
  return live;
}
