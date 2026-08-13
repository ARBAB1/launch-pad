/* Launch Pad — the session, the store and the two cross-site checks, for the
 * Cloudflare Pages Functions.
 *
 * Every endpoint under functions/api/ asks the same questions in the same order,
 * and the order is the contract: env before cookie, cookie before store, store
 * before work. One copy of it here, so a single endpoint cannot quietly answer
 * 401 where the others answer 503.
 *
 * It lives beside the endpoints rather than in functions/_lib/ because those are
 * the three-host libraries: predeploy.sh copies them to firebase/functions/_lib/
 * and aborts on any difference. Nothing in this file is portable — KV bindings
 * and `env` are Cloudflare's shape — so a copy on the Firebase side would be a
 * copy that has to differ, which is the drift that check exists to catch.
 *
 * The leading underscore and the .mjs extension follow the convention _lib/
 * already proves: the whole functions/ tree is excluded from the static asset
 * upload, and a module exporting no onRequest handler is imported rather than
 * routed.
 */

import { COOKIE_NAME, checkOrigin, headerOf, json, readCookie, requireApp } from '../_lib/http.mjs';
import { DEFAULT_TTL, nowSeconds, readEpoch, verifyToken } from '../_lib/token.mjs';
import { parseUsers, sessionFor } from '../_lib/users.mjs';
import { EMPTY_POLICY, normalisePolicy, resolveCaps } from '../_lib/policy.mjs';

/* §3.3: the record and the matrix are two keys, never one document. If the
   matrix lived in the document clients write, one bug in the write path would
   be a privilege escalation rather than a data bug. */
export const STATE_KEY = 'shared';
export const POLICY_KEY = 'policy';

/* Where GET /api/auth/session re-mints (§1.3). Computed from the library's own
   lifetime so the two cannot drift; nothing else on this host re-mints, which
   is what stops a forgotten tab long-polling a session alive all night. */
export const HALF_LIFE = DEFAULT_TTL / 2;

const encoder = new TextEncoder();

/* ------------------------------------------------------------------ refusals */

/** One refusal, in the two shapes a caller might need it.
 *
 *  `response` is the flat body §4 names and most endpoints return verbatim.
 *  `reason` is the same string on its own, because the AI routes answer in
 *  {error:{code}} and have to re-shape rather than forward it. */
const refuse = (status, error) => ({ response: json(status, { error }), status, reason: error });

export const notConfigured = () => json(503, { error: 'auth-not-configured' });
export const noStore = () => json(503, { error: 'store-not-configured' });
export const noSession = () => json(401, { error: 'no-session' });
export const badOrigin = () => json(403, { error: 'bad-origin' });

/** A store that is bound and still would not answer. Distinct from
 *  store-not-configured, which names a binding an operator has to add: this one
 *  is a KV read or write that failed, most often the one-write-per-second-per-key
 *  limit under two people saving at the same instant. Telling them to check
 *  their binding would send them after the wrong thing. */
export const storeUnavailable = () => json(503, { error: 'store-unavailable' });

export const methodNotAllowed = (allow) =>
  json(405, { error: 'method-not-allowed' }, { Allow: allow });

/* ---------------------------------------------------------------- the config */

/** The three environment variables, or null.
 *
 *  Null is 503 auth-not-configured at every caller. Failing to start is the
 *  right outcome for all four failures folded in here — no secret, no user list,
 *  a list that does not parse, an epoch that is not an integer — because each of
 *  them would otherwise present as a working site that refuses everybody, and an
 *  epoch misread on one host invalidates only that host's cookies. */
export function readAuthEnv(env) {
  try {
    const secret = String((env && env.LAUNCHPAD_AUTH_SECRET) || '');
    const usersText = (env && env.LAUNCHPAD_USERS) || '';
    if (!secret || !usersText) return null;

    const users = parseUsers(usersText);
    if (!users.byUid.size) return null;

    return { secret, users, epoch: readEpoch(env.LAUNCHPAD_AUTH_EPOCH) };
  } catch (e) {
    return null;
  }
}

/** The roster GET /api/policy returns and applyPolicyEdit weighs the last-admin
    invariant against: uid, name and role. No emails, no password hashes (§4). */
export function principalsOf(users) {
  const list = [];
  for (const record of users.byUid.values()) {
    list.push({ uid: record.u, name: record.name || '', role: record.role || '' });
  }
  return list;
}

/* ----------------------------------------------------------------- the store */

/** The stored matrix, or null when the store cannot answer for it.
 *
 *  A key that was never written is the seed matrix at rev 0 — that is a fresh
 *  deployment, not a fault. A key that will not parse is null, because overrides
 *  are how a capability gets taken away and falling back to the seeds would hand
 *  it back: a parse error must never be a promotion. */
export async function readPolicy(env) {
  let raw;
  try {
    raw = await env.LAUNCHPAD.get(POLICY_KEY);
  } catch (e) {
    return null;
  }
  if (raw === null || raw === undefined) return { ...EMPTY_POLICY };

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return normalisePolicy(parsed);
  } catch (e) {
    return null;
  }
}

/** True when the write landed. KV has no compare-and-swap, so a caller that
    checked a revision before this call has checked it, not held it. */
export async function writePolicy(env, policy) {
  try {
    await env.LAUNCHPAD.put(POLICY_KEY, JSON.stringify(policy));
    return true;
  } catch (e) {
    return false;
  }
}

/* -------------------------------------------------------------- the identity */

/** Who is asking, or the refusal to answer them.
 *
 *  Returns { response, status, reason } when the caller should refuse, and
 *  { config, claims, user } — plus { policy, caps, session } when capabilities
 *  were asked for — when it should not.
 *
 *  `caps` is opt-in because resolving them costs a KV read. GET /api/state and
 *  GET /api/state/watch answer the same for every signed-in person (§4: no
 *  redaction, no capability), and the watch is polled by every open tab for as
 *  long as it stays open, so the matrix is read on the paths that consult it and
 *  nowhere else. */
export async function authenticate(request, env, options = {}) {
  const config = readAuthEnv(env);
  if (!config) return refuse(503, 'auth-not-configured');

  const claims = await verifyToken(
    config.secret,
    readCookie(request, COOKIE_NAME),
    config.users.byUid,
    config.epoch,
    nowSeconds()
  );
  /* Every rejection inside verifyToken returns the same null — expired, wrong
     epoch, changed password, forged — and so does this. The caller learns
     nothing from which check failed, and neither does anyone watching. */
  if (!claims) return refuse(401, 'no-session');

  const user = config.users.byUid.get(claims.u);
  if (!user) return refuse(401, 'no-session');

  if (!options.caps) return { config, claims, user };

  /* Fail closed from here (§3.3). The old shape — an unbound store answering
     501 so the client could fall back to localStorage — is how a rejected user
     ends up with a private working copy of the CRM.

     The unbound namespace and the unreadable one are told apart because the
     first names something an operator has to go and add, and sending them after
     a binding that is already there is sending them after the wrong thing. */
  if (!env.LAUNCHPAD) return refuse(503, 'store-not-configured');

  const policy = await readPolicy(env);
  if (!policy) return refuse(503, 'store-unavailable');

  /* Role and capabilities are read fresh on every request and never travel in
     the token, so a demotion lands on the next request rather than in twelve
     hours (§1.2). */
  const caps = resolveCaps(user.role || '', policy.overrides);

  return { config, claims, user, policy, caps, session: sessionFor(user, caps, claims.exp, policy.rev) };
}

/* -------------------------------------------------------------------- CSRF */

/** §1.5, layers two and three: an Origin (or Referer) naming this host, and a
 *  header no cross-origin form can set without a preflight neither host answers.
 *  With SameSite=Lax that is the whole CSRF story — there is no token.
 *
 *  One boolean for both because they are one event: the client is fetch-only, so
 *  a request missing either did not come from our own page, and §4 names exactly
 *  one 403 for it. */
export function sameOriginWrite(request) {
  return checkOrigin(request) && requireApp(request);
}

/* --------------------------------------------------------------------- body */

/** The parsed body, or { tooLarge } / { badJson }.
 *
 *  The cap is measured on the bytes that arrived as well as on Content-Length,
 *  which is a claim the caller makes about itself. Both are checked: the header
 *  refuses the obvious case before anything is buffered. */
export async function readJson(request, limitBytes) {
  const stated = Number(headerOf(request, 'Content-Length'));
  if (Number.isFinite(stated) && stated > limitBytes) return { tooLarge: true };

  let text;
  try {
    text = await request.text();
  } catch (e) {
    return { badJson: true };
  }
  if (encoder.encode(text).length > limitBytes) return { tooLarge: true };

  try {
    return { value: JSON.parse(text) };
  } catch (e) {
    return { badJson: true };
  }
}
