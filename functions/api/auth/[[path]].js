/* Cloudflare Pages Function — sign in, sign out, and who am I.
 *
 *   POST /api/auth/login    {user, password}  -> the session body + Set-Cookie
 *   POST /api/auth/logout                     -> 204 + an expired cookie
 *   GET  /api/auth/session                    -> the session body, re-minted
 *                                                past half-life
 *
 * A catch-all so all three share one router and one set of refusals. Everything
 * that decides anything lives in functions/_lib/, which authlib.py is checked
 * byte-for-byte against: a cookie minted here has to verify there, and the two
 * only stay that way if neither host does its own arithmetic.
 *
 * There is no session store. Revocation is a redeploy — a changed password moves
 * that person's `k`, a bumped epoch moves everybody's — which is the honest cost
 * of a signature verify being the same operation in Workers, Node and Python
 * (§1.2).
 */

import {
  clearCookie, headerOf, isSecureRequest, json, noContent, sessionCookie
} from '../../_lib/http.mjs';
import { DEFAULT_TTL, mintToken, nowSeconds } from '../../_lib/token.mjs';
import {
  LOGIN_FLOOR_MS, decoyVerify, findUser, padTo, sessionFor, verifyPassword
} from '../../_lib/users.mjs';
import { resolveCaps } from '../../_lib/policy.mjs';
import {
  HALF_LIFE, authenticate, badOrigin, methodNotAllowed, noStore, notConfigured,
  readAuthEnv, readJson, readPolicy, sameOriginWrite, storeUnavailable
} from '../_session.mjs';

/* Two short fields. A login body larger than this is not a login. */
const MAX_LOGIN_BYTES = 4096;

/* ------------------------------------------------------------------- login */

/** The credential half, held behind the timing floor.
 *
 *  Separated from the checks above it so the floor covers exactly what it needs
 *  to: everything from here on can differ depending on whether an account
 *  exists, and nothing before it can. */
async function attempt(request, env, config, body) {
  const user = findUser(config.users, body.user);

  /* An unknown user costs what a wrong password costs. Without the decoy, "no
     such account" answers in a millisecond and a wrong password in five, and the
     difference is a list of who works here. */
  const ok = user
    ? await verifyPassword(user, body.password)
    : await decoyVerify(body.password);

  if (!ok) return json(401, { error: 'bad-credentials' });

  /* The matrix has to be readable before a session can be handed out: `caps` is
     resolved in the answer, and there is no seed-only fallback because falling
     back to the seeds would hand back a capability somebody deliberately took
     away. Once auth is on, no store is a dead site rather than a degraded one,
     by design (§3.3). */
  if (!env.LAUNCHPAD) return noStore();
  const policy = await readPolicy(env);
  if (!policy) return storeUnavailable();

  const now = nowSeconds();

  /* user.pw rather than storedPassword(user): verifyToken derives `k` from the
     record it looks up, so minting from anything else — even a String() of the
     same value — is a cookie that verifies nowhere. */
  const token = await mintToken(config.secret, {
    uid: user.u,
    pwString: user.pw,
    epoch: config.epoch,
    now
  });

  const caps = resolveCaps(user.role || '', policy.overrides);

  return json(200, sessionFor(user, caps, now + DEFAULT_TTL, policy.rev), {
    'Set-Cookie': sessionCookie(token, isSecureRequest(request))
  });
}

async function login(request, env) {
  if (!sameOriginWrite(request)) return badOrigin();

  /* A cross-site form POST cannot set this content type, so the check is a CSRF
     layer as much as a content negotiation (§4). */
  const type = headerOf(request, 'Content-Type').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return json(415, { error: 'expected application/json' });

  const config = readAuthEnv(env);
  if (!config) return notConfigured();

  const parsed = await readJson(request, MAX_LOGIN_BYTES);
  const body = parsed.value;

  /* A body with no credentials in it is a client bug, and saying so costs
     nothing: no account has been named, so there is nothing to leak. An empty
     string is a credential — it goes through the decoy below and answers 401
     like any other wrong one. Oversized lands here too rather than at a 413 the
     login table does not have; four kilobytes of login is malformed by any
     reading. */
  if (parsed.tooLarge || parsed.badJson || !body || typeof body !== 'object' ||
      typeof body.user !== 'string' || typeof body.password !== 'string') {
    return json(400, { error: 'bad-request' });
  }

  /* Both answers land at the same time, success included. The floor is wall
     time, not CPU, so it costs nothing against the Workers CPU allowance that
     decided the iteration count in the first place (§2.2). */
  return padTo(attempt(request, env, config, body), LOGIN_FLOOR_MS);
}

/* ------------------------------------------------------------------ logout */

function logout(request) {
  if (!sameOriginWrite(request)) return badOrigin();

  /* No session required, and none checked: retiring a cookie the server would
     have refused anyway is not a privileged act, and a signed-out person
     clicking Sign out must not see an error. */
  return noContent({ 'Set-Cookie': clearCookie() });
}

/* ----------------------------------------------------------------- session */

async function session(request, env) {
  const found = await authenticate(request, env, { caps: true });
  if (found.response) return found.response;

  const { claims, config, user, policy, caps } = found;
  const now = nowSeconds();

  /* The only place on this host that re-mints. The watch deliberately does not:
     a background tab polling all night must not keep a session alive past its
     twelve hours (§1.3). */
  if (now - claims.iat > HALF_LIFE) {
    const token = await mintToken(config.secret, {
      uid: user.u,
      pwString: user.pw,
      epoch: config.epoch,
      now
    });

    /* The new expiry, not the old one — the client runs its own countdown off
       this field and would otherwise sign itself out while holding a fresh
       cookie. */
    return json(200, sessionFor(user, caps, now + DEFAULT_TTL, policy.rev), {
      'Set-Cookie': sessionCookie(token, isSecureRequest(request))
    });
  }

  return json(200, sessionFor(user, caps, claims.exp, policy.rev));
}

/* ------------------------------------------------------------------ router */

export async function onRequest({ request, env, params }) {
  const path = (params.path || []).join('/');
  const method = request.method;

  if (path === 'login') {
    return method === 'POST' ? login(request, env) : methodNotAllowed('POST');
  }
  if (path === 'logout') {
    return method === 'POST' ? logout(request) : methodNotAllowed('POST');
  }
  if (path === 'session') {
    return method === 'GET' ? session(request, env) : methodNotAllowed('GET');
  }

  /* JSON, like every other answer here. A 404 that returns the host's HTML page
     is what src/office/ai.js reads as "no proxy", and the boot gate reads as a
     misconfigured deployment. */
  return json(404, { error: 'no such endpoint' });
}
