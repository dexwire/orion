// Where the shared worlds are kept. Change these two after publishing the database somewhere else (see README).
// The address may name another one on this computer only, for trying things out. Anywhere else, a link could send someone's sign-in to a stranger.
const q = new URLSearchParams(location.search), asked = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(q.get('host') ?? '') ? q : new URLSearchParams();
export const HOST = asked.get('host') ?? 'https://maincloud.spacetimedb.com';
export const NAME = asked.get('db') ?? 'orion-worlds';
