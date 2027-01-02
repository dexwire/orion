// Playing alone, without a connection: the same rules, with the tables kept in this browser.
import { OPEN } from '../rules/open.js';
import { Refusal, TABLES, act, gone } from './logic.js';

const LIVE = new Set(['actors', 'foes', 'casts', 'calls']); // not worth saving
export class Table {
  constructor(name, by) { this.name = name; this.rows = new Map(); this.by = by; this.ears = []; this.dirty = false; }
  get(id) { const row = this.rows.get(id); return row && { ...row }; }
  put(row) { const old = this.rows.get(row.id); this.rows.set(row.id, { ...row }); this.dirty = true; for (const f of this.ears) f(row, old); }
  del(id) { const old = this.rows.get(id); if (!old) return; this.rows.delete(id); this.dirty = true; for (const f of this.ears) f(null, old); }
  where(column, value) { const out = []; for (const row of this.rows.values()) if (row[column] === value) out.push({ ...row }); return out; }
}
export const makeTables = () => Object.fromEntries(Object.entries(TABLES).map(([name, t]) => [name, new Table(name, t.by)]));

/** The same calls as in cloud.js. storage: where it is kept, such as localStorage. */
export function createLocal(storage, key = 'orion.alone.2') {
  const db = makeTables(), who = 'here'; OPEN.nodes = OPEN.arms = true; try { storage?.removeItem?.('orion.alone'); } catch { /* not allowed here */ } // everyone started anew, see fresh in server/src/index.ts
  try { const saved = JSON.parse(storage?.getItem(key) ?? 'null'); for (const [name, rows] of Object.entries(saved ?? {})) for (const row of rows) db[name]?.rows.set(row.id, row); } catch (error) { console.warn('The saved game could not be read.', error); }
  const write = () => { if (!Object.values(db).some((t) => t.dirty && !LIVE.has(t.name))) return; try { storage?.setItem(key, JSON.stringify(Object.fromEntries(Object.values(db).filter((t) => !LIVE.has(t.name)).map((t) => [t.name, [...t.rows.values()]])))); for (const t of Object.values(db)) t.dirty = false; } catch (error) { console.warn('The game could not be saved.', error); } };
  const timer = storage && setInterval(write, 2000);
  globalThis.addEventListener?.('pagehide', write);
  const run = (kind, data) => act({ who, sure: true, now: Date.now(), random: Math.random, db }, kind, data);
  return {
    alone: true, who, db, status: 'ready',
    /** Asks for something. Fails with an Error that says why not. */
    async act(kind, data) { try { run(kind, data); } catch (error) { if (!(error instanceof Refusal)) console.error(error); throw error; } },
    /** Rows to be kept here. All of them are, already. */
    async watch() {}, unwatch() {},
    listen(table, f) { db[table].ears.push(f); return () => { db[table].ears = db[table].ears.filter((g) => g !== f); }; },
    save: write,
    close() { clearInterval(timer); gone({ who, now: Date.now(), db }); write(); },
  };
}
