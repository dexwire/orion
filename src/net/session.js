// What the game knows of the worlds, whoever keeps them: the online database (cloud.js) or this browser (local.js).
import { readHero } from '../rules/hero.js';
export function createSession(backend = null) {
  let db = backend?.db, parsed = '', hero = null; const ears = [];
  const s = {
    moving: false, heroId: null, now: () => Date.now() - (backend?.skew ?? 0), // the server's clock
    get backend() { return backend; }, get alone() { return !backend || !!backend.alone; },
    /** Changes who keeps the worlds: this browser or the online database. */
    use(other) { if (other === backend) return; backend?.close(); backend = other; db = other?.db; s.heroId = null; parsed = ''; hero = null; if (other) for (const [table, f] of ears) other.listen(table, f); },
    get account() { return db?.sessions.get(backend.who)?.account ?? null; }, get name() { return db?.players.get(s.account)?.name ?? ''; },
    get hero() { const row = db?.heroes.get(s.heroId); if (!row) return null; if (row.data !== parsed) { parsed = row.data; hero = JSON.parse(parsed); } return hero; },
    heroes: () => db.heroes.where('account', s.account).sort((a, b) => a.made - b.made).map((r) => ({ ...r, hero: readHero(r.data) })),
    friends() { const me = s.account, all = [...db.friends.where('a', me), ...db.friends.where('b', me)]; return all.map((f) => { const p = db.players.get(f.a === me ? f.b : f.a); return { id: f.id, account: f.a === me ? f.b : f.a, name: p?.name ?? '…', online: !!p?.online, hero: p?.hero ?? '', place: p?.place ?? '', ok: f.ok, asked: !f.ok && f.from !== me }; }).sort((a, b) => b.asked - a.asked || b.online - a.online || a.name.localeCompare(b.name)); },
    worlds: () => db.worlds.where('owner', s.account).sort((a, b) => a.made - b.made), worldsOf: (account) => db.worlds.where('owner', account).sort((a, b) => a.made - b.made),
    rows: (table) => [...db[table].rows.values()], row: (table, id) => db[table].rows.get(id),
    on(table, f) { ears.push([table, f]); backend?.listen(table, f); },
    act: (kind, data) => backend.act(kind, data),
    /** For what comes many times a second: nobody waits for an answer. */
    send(kind, data) { backend.act(kind, data).catch(() => {}); },
    watchHome: () => backend.watch('home'), watchZone: (world, zone) => backend.watch('zone', world, zone),
    close: () => backend?.close(),
  };
  return s;
}
