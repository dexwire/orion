// Where the shared worlds are kept. Change these two after publishing the database somewhere else (see README).
const asked = new URLSearchParams(location.search);
export const HOST = asked.get('host') ?? 'https://maincloud.spacetimedb.com';
export const NAME = asked.get('db') ?? 'orion-worlds';
