// The database that keeps the worlds everyone shares. The rules are in ../../src/net/logic.js, which the page uses too when someone plays alone. This file only gives them real tables.
import { schema, table, t, SenderError } from 'spacetimedb/server';
import { Identity } from 'spacetimedb';
import { isOurs } from '../../src/net/mail.js';
import { LIVE, Refusal, TABLES, act as run, gone } from '../../src/net/logic.js';

const text = () => t.string(), id = () => t.string().primaryKey(), key = () => t.string().index('btree');
// The columns must be the same as in TABLES. The check below says so when they are not.
const accounts = table({ name: 'accounts' }, { id: id(), key: key(), name: text(), hash: text(), tries: t.f64(), wait: t.f64(), made: t.f64() });
const counts = table({ name: 'counts' }, { id: id(), n: t.f64() });
const sessions = table({ name: 'sessions', public: true }, { id: id(), account: key() });
const players = table({ name: 'players', public: true }, { id: id(), name: text(), online: t.bool(), hero: text(), place: text(), at: t.f64() });
const heroes = table({ name: 'heroes', public: true }, { id: id(), account: key(), name: text(), data: text(), made: t.f64() });
const friends = table({ name: 'friends', public: true }, { id: id(), a: key(), b: key(), from: text(), ok: t.bool() });
const worlds = table({ name: 'worlds', public: true }, { id: id(), owner: key(), name: text(), seed: text(), made: t.f64() });
const marks = table({ name: 'marks', public: true }, { id: id(), world: key(), name: text(), value: t.f64() });
const actors = table({ name: 'actors', public: true }, { id: id(), world: key(), zone: key(), hero: text(), name: text(), look: text(), state: text(), hp: t.f64(), most: t.f64(), at: t.f64(), page: key(), who: text() });
const casts = table({ name: 'casts', public: true }, { id: id(), zone: key(), from: text(), data: text(), at: t.f64() });
/** Letters between two browsers in the same world. They say how to reach a browser, so only the one they are for can read them. */
const calls = table({ name: 'calls', public: true }, { id: id(), who: t.identity(), page: key(), from: text(), back: text(), data: text(), at: t.f64() });
/** Every open page, and what time it was here when it came. */
const pages = table({ name: 'pages', public: true }, { id: id(), who: key(), at: t.f64() });

const spacetimedb = schema({ accounts, counts, sessions, players, heroes, friends, worlds, marks, actors, casts, calls, pages });
export default spacetimedb;
export const ownCalls = spacetimedb.clientVisibilityFilter.sql('SELECT * FROM calls WHERE who = :sender');

const now = (ctx: any) => Number(ctx.timestamp.microsSinceUnixEpoch / 1000n);
const page = (ctx: any) => ctx.connectionId?.toHexString() ?? '';
/** What logic.js wants to be given. */
function world(ctx: any) {
  const db = Object.fromEntries(Object.entries(TABLES).filter(([, t]) => !('live' in t)).map(([name]) => { const rows = ctx.db[name]; return [name, {
    get: (id: string) => rows.id.find(id) ?? undefined,
    put: (row: any) => { if (name === 'calls') row = { ...row, who: new Identity(row.who) }; if (rows.id.find(row.id)) rows.id.update(row); else rows.insert(row); },
    del: (id: string) => { rows.id.delete(id); },
    where: (column: string, value: unknown) => [...rows[column].filter(value)],
  }]; }));
  return { who: ctx.sender.toHexString(), page: page(ctx), now: now(ctx), random: () => ctx.random(), sure: isOurs(ctx.senderAuth.jwt), db };
}

/** Everyone started anew when signing in by email came. This happens once, with the first browser after that. counts goes on, so that no number is given to a second hero: browsers may still have a journal for the first. */
function clean(ctx: any) {
  if (ctx.db.counts.id.find('clean')) return;
  for (const name of ['accounts', 'sessions', 'players', 'heroes', 'friends', 'worlds', 'marks', 'actors', 'casts', 'calls', 'pages']) for (const row of [...ctx.db[name].iter()]) ctx.db[name].id.delete(row.id);
  ctx.db.counts.insert({ id: 'clean', n: 1 });
}
/** And once more when lands that open one by one, the new tree and the slower levels came: every hero, every world and all that was done in them goes. Accounts, their names and who is friends with whom stay. It works like clean, and never happens again. */
function fresh(ctx: any) {
  if (ctx.db.counts.id.find('fresh')) return;
  for (const name of ['heroes', 'worlds', 'marks', 'actors', 'casts', 'calls']) for (const row of [...ctx.db[name].iter()]) ctx.db[name].id.delete(row.id);
  for (const p of [...ctx.db.players.iter()]) ctx.db.players.id.update({ ...p, hero: '', place: '' });
  ctx.db.counts.insert({ id: 'fresh', n: 1 });
}
export const onConnect = spacetimedb.clientConnected((ctx: any) => { clean(ctx); fresh(ctx); if (page(ctx)) ctx.db.pages.insert({ id: page(ctx), who: ctx.sender.toHexString(), at: now(ctx) }); });
export const onDisconnect = spacetimedb.clientDisconnected((ctx: any) => {
  ctx.db.pages.id.delete(page(ctx));
  const w = world(ctx), account = ctx.db.sessions.id.find(w.who)?.account; if (!account) return;
  // The same person may still be here in another tab or on another device.
  const others = [...ctx.db.sessions.account.filter(account)].some((s: any) => [...ctx.db.pages.who.filter(s.id)].length > 0);
  gone(w, others);
});
export const act = spacetimedb.reducer({ kind: t.string(), data: t.string() }, (ctx: any, { kind, data }) => {
  if (LIVE.has(kind)) return; // between browsers only, see src/net/live.js
  if (data.length > 20_000) throw new SenderError('That is too much at once.');
  try { run(world(ctx), kind, JSON.parse(data)); } catch (error) { if (error instanceof Refusal) throw new SenderError(error.message); throw error; }
});
