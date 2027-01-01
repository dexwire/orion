// The browser's side of the shared worlds. `npm run build` puts this file and the SpacetimeDB library into vendor/spacetime.js. src/net/cloud.js uses it.
import { DbConnection } from './bindings';

/** changed(table, row, old) is called for every row that comes, changes or goes. */
export function connect(host: string, name: string, token: string | null, changed: (table: string, row: any, old: any) => void, lost: () => void) {
  return new Promise<any>((resolve, reject) => {
    const conn = DbConnection.builder().withUri(host).withDatabaseName(name).withToken(token ?? undefined)
      .onConnect((c: any, identity: any, given: string) => {
        for (const table of ['sessions', 'players', 'heroes', 'friends', 'worlds', 'marks', 'actors', 'casts', 'calls', 'pages']) { const rows = c.db[table]; rows.onInsert((_: any, row: any) => changed(table, row, null)); rows.onDelete((_: any, row: any) => changed(table, null, row)); rows.onUpdate((_: any, old: any, row: any) => changed(table, row, old)); }
        resolve({
          token: given, who: identity.toHexString(), page: c.connectionId.toHexString(), act: (kind: string, data: string) => c.reducers.act({ kind, data }), close: () => c.disconnect(),
          /** Keeps rows here until the function it answers with is called. */
          watch: (queries: string[]) => new Promise((ok, fail) => { const s = c.subscriptionBuilder().onApplied(() => ok(() => s.unsubscribe())).onError((e: any) => fail(e?.event ?? new Error('Could not load this.'))).subscribe(queries); }),
        });
      })
      .onConnectError((_: any, error: Error) => reject(error)).onDisconnect(() => { reject(new Error('Disconnected')); lost(); }).build();
    void conn;
  });
}
