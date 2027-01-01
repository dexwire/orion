// Signing in to the shared worlds by email. SpacetimeAuth asks for the address, sends a link and answers with a token that says who someone is (OpenID Connect with PKCE). The address itself stays there: the game never asks for it, so neither the page nor the database knows it.
/** Who gives out the tokens, and the game's number there. Neither is a secret. The database takes nobody else's, see server/src/index.ts. */
export const ISSUER = 'https://auth.spacetimedb.com/oidc', CLIENT = 'CLIENT_ID_HERE';
/** Whether a token is from there and for this game. */
export const isOurs = (claims) => claims?.issuer === ISSUER && !!claims.audience?.includes(CLIENT);

const TOKENS = 'orion.signed', ASKED = 'orion.asking', HOUR = 3600e3, SCOPE = 'openid';
const keep = { get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }, set(key, value) { try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key); return true; } catch { return false; } } };
const bits = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dice = () => bits(crypto.getRandomValues(new Uint8Array(32)));
const back = () => location.origin + location.pathname.replace(/index\.html$/, '');
const inside = (token) => { try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };
const fresh = (token) => inside(token).exp * 1000 > Date.now() + 60e3;
let places = null;
/** Where the sign-in service wants its questions. */
async function service() {
  try { const r = await fetch(`${ISSUER}/.well-known/openid-configuration`); if (!r.ok) throw new Error(r.status); return (places ??= await r.json()); } catch (e) { console.warn(e); throw new Error('The sign-in service cannot be reached now. You can still play alone.'); }
}
async function trade(fields) {
  const r = await fetch((await service()).token_endpoint, { method: 'POST', body: new URLSearchParams({ client_id: CLIENT, ...fields }) }), got = await r.json().catch(() => ({}));
  if (!r.ok || !got.id_token) throw Object.assign(new Error(got.error_description || got.error || `${r.status}`), { refused: r.status >= 400 && r.status < 500 }); return got;
}

/** Whether somebody signed in here before. */
export const known = () => !!keep.get(TOKENS);
/** Goes to the page that asks for the email. It comes back here with a code in the address. */
export async function ask() {
  const at = await service(), state = dice(), nonce = dice(), proof = dice(), hash = bits(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof))));
  // The link from the letter opens a tab of its own, so this is not for one tab only. Someone may also ask twice.
  const asked = Object.fromEntries(Object.entries(keep.get(ASKED) ?? {}).filter(([, a]) => a.at > Date.now() - HOUR).slice(-4)); asked[state] = { proof, nonce, at: Date.now() };
  if (!keep.set(ASKED, asked)) throw new Error('This browser does not let the game keep anything, so you cannot sign in here. A private window may be why.');
  location.assign(`${at.authorization_endpoint}?${new URLSearchParams({ client_id: CLIENT, redirect_uri: back(), response_type: 'code', scope: SCOPE, state, nonce, code_challenge: hash, code_challenge_method: 'S256' })}`); await new Promise(() => {});
}
/** Whether this page was opened by the sign-in service. */
export const returning = () => { const q = new URLSearchParams(location.search); return q.has('state') && (q.has('code') || q.has('error')); };
/** Takes the code out of the address and trades it for a token. */
export async function finish() {
  const q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state'), asked = keep.get(ASKED) ?? {}, mine = Object.hasOwn(asked, state) ? asked[state] : null;
  for (const k of ['code', 'state', 'error', 'error_description', 'iss', 'session_state', 'scope']) q.delete(k); history.replaceState(null, '', back() + (`${q}` ? `?${q}` : ''));
  if (!mine) throw new Error('Open the link in the same browser you started in, and use the newest one.');
  delete asked[state]; keep.set(ASKED, asked); if (!code) throw new Error('You were not signed in. Try again.');
  let got; try { got = await trade({ grant_type: 'authorization_code', code, redirect_uri: back(), code_verifier: mine.proof }); } catch (e) { console.warn(e); throw new Error('That link did not work any more. Ask for a new one.'); }
  if (inside(got.id_token).nonce !== mine.nonce) throw new Error('That link did not work any more. Ask for a new one.');
  keep.set(TOKENS, { id: got.id_token, more: got.refresh_token });
}
/** A token for the database, or null if the email has to be asked for again. */
export async function token() {
  const has = keep.get(TOKENS); if (!has) return null; if (!has.old && fresh(has.id)) return has.id; if (!has.more) return null;
  try { const got = await trade({ grant_type: 'refresh_token', refresh_token: has.more }); keep.set(TOKENS, { id: got.id_token, more: got.refresh_token ?? has.more }); return got.id_token; } catch (e) { if (!e.refused) throw e; console.warn(e); return null; }
}
/** The database did not take the token. */
export const stale = () => { const has = keep.get(TOKENS); if (has) keep.set(TOKENS, { ...has, old: true }); };
/** Signs out here, and at the service, so that the next one is asked for an email again. */
export async function forget() {
  const has = keep.get(TOKENS); keep.set(TOKENS, null); if (!has) return; const end = (await service().catch(() => null))?.end_session_endpoint; if (!end) return;
  location.assign(`${end}?${new URLSearchParams({ id_token_hint: has.id, client_id: CLIENT, post_logout_redirect_uri: back() })}`); await new Promise(() => {});
}
