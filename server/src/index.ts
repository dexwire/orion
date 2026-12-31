// The database that keeps the worlds everyone shares. The rules are in ../../src/net/logic.js, which the page uses too when someone plays alone. This file only gives them real tables.
import { schema, table, t, SenderError } from 'spacetimedb/server';
import { Refusal, TABLES, act as run, gone } from '../../src/net/logic.js';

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
const actors = table({ name: 'actors', public: true }, { id: id(), world: key(), zone: key(), hero: text(), name: text(), look: text(), state: text(), hp: t.f64(), most: t.f64(), at: t.f64() });
const foes = table({ name: 'foes', public: true }, { id: id(), zone: key(), kind: text(), level: t.f64(), hp: t.f64(), most: t.f64(), keeper: text(), state: text(), dead: t.f64(), hitters: text() });
const casts = table({ name: 'casts', public: true }, { id: id(), zone: key(), from: text(), data: text(), at: t.f64() });
/** Every open page, and what time it was here when it came. */
const pages = table({ name: 'pages', public: true }, { id: id(), who: key(), at: t.f64() });

const spacetimedb = schema({ accounts, counts, sessions, players, heroes, friends, worlds, marks, actors, foes, casts, pages });
export default spacetimedb;

const now = (ctx: any) => Number(ctx.timestamp.microsSinceUnixEpoch / 1000n);
const page = (ctx: any) => ctx.connectionId?.toHexString() ?? '';
/** What logic.js wants to be given. */
function world(ctx: any) {
  const db = Object.fromEntries(Object.keys(TABLES).map((name) => { const rows = ctx.db[name]; return [name, {
    get: (id: string) => rows.id.find(id) ?? undefined,
    put: (row: any) => { if (rows.id.find(row.id)) rows.id.update(row); else rows.insert(row); },
    del: (id: string) => { rows.id.delete(id); },
    where: (column: string, value: unknown) => [...rows[column].filter(value)],
  }]; }));
  return { who: ctx.sender.toHexString(), now: now(ctx), random: () => ctx.random(), db };
}

export const onConnect = spacetimedb.clientConnected((ctx: any) => { if (page(ctx)) ctx.db.pages.insert({ id: page(ctx), who: ctx.sender.toHexString(), at: now(ctx) }); });
export const onDisconnect = spacetimedb.clientDisconnected((ctx: any) => {
  ctx.db.pages.id.delete(page(ctx));
  const w = world(ctx), account = ctx.db.sessions.id.find(w.who)?.account; if (!account) return;
  // The same person may still be here in another tab or on another device.
  const others = [...ctx.db.sessions.account.filter(account)].some((s: any) => [...ctx.db.pages.who.filter(s.id)].length > 0);
  gone(w, others);
});
export const act = spacetimedb.reducer({ kind: t.string(), data: t.string() }, (ctx: any, { kind, data }) => {
  if (data.length > 20_000) throw new SenderError('That is too much at once.');
  try { run(world(ctx), kind, JSON.parse(data)); } catch (error) { if (error instanceof Refusal) throw new SenderError(error.message); throw error; }
});
