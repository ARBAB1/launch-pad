/* Firebase Cloud Functions — the same API as the Cloudflare version and
 * server.py, so the client cannot tell which host it is on.
 *
 *   POST /api/auth/login          -> the session cookie
 *   POST /api/auth/logout         -> 204, cookie retired
 *   GET  /api/auth/session        -> who you are; re-minted past half-life
 *   GET  /api/state               -> {rev, state}
 *   GET  /api/state/watch?rev=n   -> the record, or 204
 *   POST /api/state/ops           <- {ops:[…]}, the only write path there is
 *   PUT  /api/state               -> 410, removed
 *   GET  /api/policy              -> the matrix, the overrides and the roster
 *   PUT  /api/policy              <- {rev, overrides}
 *   GET  /api/ai                  -> the probe banner, public on purpose
 *   POST /api/ai/chat/completions -> proxied to OpenRouter with the server key
 *
 * Setup:
 *   cd firebase/functions && npm install
 *   firebase functions:secrets:set OPENROUTER_API_KEY
 *   firebase functions:secrets:set LAUNCHPAD_AUTH_SECRET
 *   firebase functions:secrets:set LAUNCHPAD_USERS
 *   firebase deploy --only functions,hosting,firestore
 *
 * Nothing about the session scheme is decided here. The token, the password
 * hash, the capability matrix and the write path are functions/_lib/*.mjs,
 * copied into ./_lib by scripts/predeploy.sh and cmp-verified there, because
 * Firebase uploads only its own source directory and a stale copy is an auth
 * bug that exists on one host and is invisible on the other two.
 *
 * Two things fail on Firebase and nowhere else, so both are called out again
 * where they are relied on:
 *
 *   - Hosting strips every inbound cookie except __session before the request
 *     reaches a function. The name is http.mjs's COOKIE_NAME throughout; it is
 *     never spelled out in this file, and readCookie is the only reader.
 *   - Hosting forwards Set-Cookie only on an uncacheable response. Every reply
 *     below carries Cache-Control: no-store, which is what makes signing in
 *     work at all rather than merely being tidy.
 */

const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

const OPENROUTER_API_KEY = defineSecret('OPENROUTER_API_KEY');

/* A function can only read a secret it declares, so every export below lists
   these two. Both are required once auth is on: without them every endpoint
   answers 503 rather than opening. */
const LAUNCHPAD_AUTH_SECRET = defineSecret('LAUNCHPAD_AUTH_SECRET');
const LAUNCHPAD_USERS = defineSecret('LAUNCHPAD_USERS');
const AUTH_SECRETS = [LAUNCHPAD_AUTH_SECRET, LAUNCHPAD_USERS];

const UPSTREAM = 'https://openrouter.ai/api/v1';
const ALLOWED = ['chat/completions', 'models'];

const COLLECTION = db.collection('launchpad');
const DOC = COLLECTION.doc('shared');

/* The matrix has its own document and never rides in the shared record: if it
   lived in the document clients write, one bug in the write path would be a
   privilege escalation rather than a data bug. */
const POLICY_DOC = COLLECTION.doc('policy');

/* §4's caps on a completion request, and §4's cap on an ops body. */
const MAX_MESSAGES = 40;
const MAX_PROMPT_CHARS = 60000;
const MAX_COMPLETION_TOKENS = 1500;
const MAX_OPS_BYTES = 65536;

/* The only thing here that costs money, per person per hour. */
const AI_PER_HOUR = 60;

const noStore = (res) => res.set('Cache-Control', 'no-store');

/* ------------------------------------------------------------- the shared lib */

let libraries = null;

/** The shared modules, loaded once per instance.
 *
 *  firebase/functions/package.json has no "type" field, so this file is
 *  CommonJS and require() cannot read an ES module. A dynamic import can. The
 *  promise is cached because awaiting an uncached import on every invocation
 *  re-resolves five specifiers per request for no gain, and because a rejection
 *  here is not transient — it means ./\_lib is empty, which is a deploy that
 *  skipped scripts/predeploy.sh rather than a blip. */
function lib() {
  if (!libraries) {
    libraries = Promise.all([
      import('./_lib/http.mjs'),
      import('./_lib/token.mjs'),
      import('./_lib/users.mjs'),
      import('./_lib/policy.mjs'),
      import('./_lib/ops.mjs')
    ]).then(([http, token, users, policy, ops]) => ({ http, token, users, policy, ops }));
  }
  return libraries;
}

/* -------------------------------------------------------------- replying */

/** Hand a fetch Response to Express.
 *
 *  Every reply is built by http.mjs so that the four §4 headers and the cookie
 *  are written once for all three hosts rather than restated here, where they
 *  could drift — and on this host a drifted Cache-Control also means Hosting
 *  drops the Set-Cookie. */
async function send(res, response) {
  const body = await response.text();

  response.headers.forEach((value, name) => {
    if (name.toLowerCase() !== 'set-cookie') res.set(name, value);
  });

  /* Undici keeps Set-Cookie as a list of its own, which forEach above skips
     because it would hand back one joined string — a single malformed header
     rather than two. The fallback matters more than it looks: without it, a
     runtime with no getSetCookie would drop the cookie silently and sign-in
     would fail on this host alone, with a 200 and a correct body. */
  const cookies = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [response.headers.get('set-cookie')].filter(Boolean);
  if (cookies.length) res.set('Set-Cookie', cookies);

  /* A 204 must not carry a body, and Express strips one anyway — being explicit
     keeps the Content-Type off it too. */
  if (response.status === 204) {
    res.status(204).end();
    return;
  }
  res.status(response.status).send(body);
}

/** The reply of last resort, and the only hand-written header set in the file.
 *
 *  If http.mjs itself failed to load there is nothing to build a response with,
 *  and the alternative is the platform's HTML 500 — which src/office/ai.js and
 *  the client's boot gate both read as "there is no API here", the first by
 *  caching "no proxy" for the session and then asking people to paste their own
 *  OpenRouter key into a deployed page. Every refusal on this host is JSON. */
function fallback(res, status, body) {
  res.status(status)
    .set({
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin'
    })
    .send(JSON.stringify(body));
}

let sharedHeaders = null;

/** The §4 headers, read off an http.mjs reply rather than written out again.
 *
 *  The AI passthrough has to build its own response — the body is OpenRouter's
 *  — and a second hand-kept copy of this list is precisely how one host ends up
 *  without no-store. */
async function apiHeaders() {
  if (!sharedHeaders) {
    const L = await lib();
    const probe = L.http.json(200, null);
    sharedHeaders = {};
    probe.headers.forEach((value, name) => { sharedHeaders[name] = value; });
  }
  return sharedHeaders;
}

/* -------------------------------------------------------------- the request */

/** The path under a mount point. Hosting rewrites the whole tree to one
    function, so the mount is still on req.path when it arrives. */
function under(req, mount) {
  const path = String(req.path || '').replace(/^\/+/, '');
  const prefix = 'api/' + mount;
  if (path === prefix) return '';
  if (path.startsWith(prefix + '/')) return path.slice(prefix.length + 1);
  return path;
}

const BAD_BODY = Symbol('bad body');

/** The body as JSON, or BAD_BODY.
 *
 *  req.rawBody is what actually arrived; req.body is what the platform's parser
 *  made of it, and that parser also happily reads a form POST into an object —
 *  which must not reach a handler that answers 415 to one. Parsing the raw
 *  bytes keeps both the 400 and the 415 ours to decide. */
function readJson(req) {
  const raw = req.rawBody;
  if (raw !== undefined && raw !== null) {
    try {
      return JSON.parse(Buffer.from(raw).toString('utf8'));
    } catch (e) {
      return BAD_BODY;
    }
  }
  return req.body && typeof req.body === 'object' ? req.body : BAD_BODY;
}

function bodyBytes(req) {
  const raw = req.rawBody;
  if (raw !== undefined && raw !== null) return Buffer.byteLength(raw);
  return Number(req.headers['content-length']) || 0;
}

function isJsonRequest(L, req) {
  const type = String(L.http.headerOf(req, 'Content-Type')).split(';')[0].trim().toLowerCase();
  return type === 'application/json';
}

/** Origin equality, against the host the browser actually addressed.
 *
 *  http.mjs compares Origin with the Host header, which is the right question
 *  on Cloudflare and on server.py. Firebase Hosting rewrites into a second-gen
 *  function through Cloud Run, and what the function sees can carry the
 *  run.app Host with the site the browser typed in X-Forwarded-Host. Comparing
 *  the raw Host alone would then refuse every write on this host and on no
 *  other — the failure shape this whole file exists to avoid. Accepting either
 *  spelling costs nothing: an attacker who can forge X-Forwarded-Host is
 *  talking to the run.app origin directly, where SameSite=Lax means the browser
 *  never sends the cookie in the first place. */
function sameOrigin(L, req) {
  if (L.http.checkOrigin(req)) return true;

  /* A proxy chain appends rather than replaces, so the first hop is ours. */
  const forwarded = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  if (!forwarded) return false;

  return L.http.checkOrigin({
    method: req.method,
    url: req.url,
    headers: { ...req.headers, host: forwarded }
  });
}

/** The CSRF story on every non-GET, and there is no token in it: SameSite=Lax
 *  blocks the cross-site write outright, Origin must name this host, and
 *  X-LP-App cannot be set cross-origin without a preflight neither host
 *  answers. Returns the refusal to send, or null. */
function guard(L, req) {
  if (!sameOrigin(L, req)) return L.http.json(403, { error: 'bad-origin' });
  if (!L.http.requireApp(req)) return L.http.json(403, { error: 'bad-app' });
  return null;
}

/* ---------------------------------------------------------------- the store */

/** The shared record.
 *
 *  A document that does not exist yet is the empty record, not a broken store:
 *  Firestore creates it on the first write, and refusing to read it would mean
 *  a fresh project could never accept one. What is fail-closed is the store
 *  being unusable — never provisioned, API disabled, credentials wrong — which
 *  arrives as a thrown error and becomes 503 store-not-configured at the call
 *  site. It must never become "the client keeps its own copy": that is how a
 *  rejected user ends up with a private working copy of the CRM. */
function sharedFrom(L, snap) {
  if (!snap || !snap.exists) return { rev: 0, state: { ...L.ops.EMPTY_STATE } };
  const held = snap.data() || {};
  return {
    rev: Number.isInteger(held.rev) ? held.rev : 0,
    state: held.state && typeof held.state === 'object' ? held.state : { ...L.ops.EMPTY_STATE }
  };
}

async function readShared(L) {
  return sharedFrom(L, await DOC.get());
}

async function readPolicy(L) {
  const snap = await POLICY_DOC.get();
  return L.policy.normalisePolicy(snap.exists ? snap.data() : null);
}

/** The roster GET /api/policy returns, and the roster the last-admin invariant
    is answered against. No emails and no password hashes leave here. */
function principalsOf(users) {
  const out = [];
  for (const user of users.byUid.values()) {
    out.push({ uid: user.u, name: user.name || '', role: user.role || '' });
  }
  return out;
}

/* -------------------------------------------------------------- the session */

/** Everything an endpoint needs to know about who is calling.
 *
 *  `unconfigured` means the environment is missing or unparseable — 503, not an
 *  open door. `storeError` means the policy could not be read; that is also a
 *  503 rather than a session resolved against seed defaults, which would
 *  quietly hand back a capability somebody had deliberately taken away.
 *
 *  Role and capabilities are recomputed here on every request rather than
 *  carried in the token, which is the whole point of the scheme: a demotion
 *  lands on the next request instead of in twelve hours. */
async function context(req) {
  const L = await lib();
  const ctx = { L };

  const secret = LAUNCHPAD_AUTH_SECRET.value();
  let users;
  let epoch;
  try {
    if (!secret) throw new Error('LAUNCHPAD_AUTH_SECRET is not set');
    users = L.users.parseUsers(LAUNCHPAD_USERS.value());
    /* readEpoch refuses anything that is not an integer rather than guessing: a
       silently-wrong epoch invalidates every cookie on this host and none of
       the others, which reads as "auth is broken for some people" rather than
       as a typo in one variable. */
    epoch = L.token.readEpoch(process.env.LAUNCHPAD_AUTH_EPOCH);
  } catch (e) {
    ctx.unconfigured = true;
    return ctx;
  }

  ctx.secret = secret;
  ctx.users = users;
  ctx.epoch = epoch;

  const claims = await L.token.verifyToken(
    secret,
    L.http.readCookie(req, L.http.COOKIE_NAME),
    users.byUid,
    epoch,
    L.token.nowSeconds()
  );
  if (!claims) return ctx;

  ctx.claims = claims;
  ctx.user = users.byUid.get(claims.u);

  try {
    ctx.policy = await readPolicy(L);
  } catch (e) {
    ctx.storeError = true;
    return ctx;
  }

  ctx.caps = L.policy.resolveCaps(ctx.user.role, ctx.policy.overrides);
  ctx.session = L.users.sessionFor(ctx.user, ctx.caps, claims.exp, ctx.policy.rev);
  return ctx;
}

/** The refusal a session-required endpoint owes this caller, or null. */
function refuseSession(ctx) {
  const L = ctx.L;
  if (ctx.unconfigured) return L.http.json(503, { error: 'auth-not-configured' });
  if (ctx.storeError) return L.http.json(503, { error: 'store-not-configured' });
  if (!ctx.session) return L.http.json(401, { error: 'no-session' });
  return null;
}

/* ------------------------------------------------------------------ the auth */

async function login(ctx, req) {
  const L = ctx.L;

  /* The second layer under the Origin check the caller has already passed, and
     it is read off the header rather than off req.body: the platform's parser
     turns a form POST into an object just as happily as JSON, so without this
     the two shapes would be indistinguishable by the time they arrive here. */
  if (!isJsonRequest(L, req)) return L.http.json(415, { error: 'expected application/json' });
  if (ctx.unconfigured) return L.http.json(503, { error: 'auth-not-configured' });

  const body = readJson(req);
  if (body === BAD_BODY || !body || typeof body !== 'object' || Array.isArray(body)) {
    return L.http.json(400, { error: 'bad-request' });
  }

  const typed = typeof body.user === 'string' ? body.user : '';
  const password = typeof body.password === 'string' ? body.password : '';

  /* Both halves of a refusal cost the same. An unknown user burns a decoy
     PBKDF2 and every answer waits out the same floor, so neither the body nor a
     stopwatch says whether the account exists. */
  const found = await L.users.padTo((async () => {
    const user = L.users.findUser(ctx.users, typed);
    if (!user) {
      await L.users.decoyVerify(password);
      return null;
    }
    return (await L.users.verifyPassword(user, password)) ? user : null;
  })());

  if (!found) return L.http.json(401, { error: 'bad-credentials' });

  let policy;
  try {
    policy = await readPolicy(L);
  } catch (e) {
    return L.http.json(503, { error: 'store-not-configured' });
  }

  const now = L.token.nowSeconds();
  const token = await L.token.mintToken(ctx.secret, {
    uid: found.u,
    pwString: found.pw,
    epoch: process.env.LAUNCHPAD_AUTH_EPOCH,
    now
  });

  const caps = L.policy.resolveCaps(found.role, policy.overrides);
  const session = L.users.sessionFor(found, caps, now + L.token.DEFAULT_TTL, policy.rev);

  return L.http.json(200, session, {
    'Set-Cookie': L.http.sessionCookie(token, L.http.isSecureRequest(req))
  });
}

async function currentSession(ctx, req) {
  const refused = refuseSession(ctx);
  if (refused) return refused;

  const L = ctx.L;
  const now = L.token.nowSeconds();
  const issued = Number.isInteger(ctx.claims.iat) ? ctx.claims.iat : 0;

  /* Past half-life and nowhere else. This is the only endpoint that re-mints —
     the watch deliberately does not, so a tab long-polling all night cannot
     keep a session alive. A token with no readable iat re-mints, which costs
     one HMAC and cannot extend anything beyond the absolute twelve hours. */
  if (now - issued <= L.token.DEFAULT_TTL / 2) return L.http.json(200, ctx.session);

  const token = await L.token.mintToken(ctx.secret, {
    uid: ctx.user.u,
    pwString: ctx.user.pw,
    epoch: process.env.LAUNCHPAD_AUTH_EPOCH,
    now
  });

  const session = L.users.sessionFor(
    ctx.user, ctx.caps, now + L.token.DEFAULT_TTL, ctx.policy.rev);

  return L.http.json(200, session, {
    'Set-Cookie': L.http.sessionCookie(token, L.http.isSecureRequest(req))
  });
}

exports.auth = onRequest({ secrets: AUTH_SECRETS, cors: false }, async (req, res) => {
  noStore(res);

  try {
    const L = await lib();
    const path = under(req, 'auth');

    if (req.method !== 'GET') {
      const blocked = guard(L, req);
      if (blocked) return send(res, blocked);
    }

    if (path === 'logout' && req.method === 'POST') {
      /* Unconditional, and before the environment is even looked at: retiring
         the cookie has to work on a misconfigured deploy, or it is one nobody
         can leave. */
      return send(res, L.http.noContent({ 'Set-Cookie': L.http.clearCookie() }));
    }

    const ctx = await context(req);

    if (path === 'login' && req.method === 'POST') return send(res, await login(ctx, req));
    if (path === 'session' && req.method === 'GET') return send(res, await currentSession(ctx, req));

    return send(res, L.http.json(404, { error: 'not-found' }));
  } catch (e) {
    fallback(res, 503, { error: 'auth-not-configured' });
  }
});

/* -------------------------------------------------------- the shared record */

async function stateOps(ctx, req) {
  const L = ctx.L;

  if (bodyBytes(req) > MAX_OPS_BYTES) return L.http.json(413, { error: 'too-large' });

  const body = readJson(req);
  if (body === BAD_BODY || !body || typeof body !== 'object') {
    return L.http.json(400, { error: 'bad-op', index: 0, detail: 'body was not JSON' });
  }

  /* One transaction, so two people writing in the same instant cannot lose each
     other's change and neither needs a rev to send. The ops layer decides
     everything else — capability, shape, budget, attribution — and this returns
     exactly what it returns. */
  const outcome = await db.runTransaction(async (tx) => {
    const current = sharedFrom(L, await tx.get(DOC));
    const applied = L.ops.applyOps(current, body.ops, ctx.session, ctx.caps);

    /* applyOps hands back the record untouched when nothing changed, and every
       watching browser wakes on a revision change — so writing here would wake
       six tabs to refetch an identical document. */
    if (!applied.error && applied.record.rev !== current.rev) tx.set(DOC, applied.record);
    return applied;
  });

  if (outcome.error) return L.http.json(outcome.error.status, outcome.error.body);
  return L.http.json(200, outcome.record);
}

exports.state = onRequest({ secrets: AUTH_SECRETS, cors: false }, async (req, res) => {
  noStore(res);

  let L;
  try {
    L = await lib();
    const path = under(req, 'state');

    /* Removed, not session-gated, and answered before anything else. Bolting a
       session onto a whole-document write still leaves an authenticated person
       able to rewrite the trail, forge somebody else's completions and delete
       every move request, so there is no version of it a session makes safe.
       A stale tab gets told what to call instead. */
    if (req.method === 'PUT' && path === '') {
      return send(res, L.http.json(410, { error: 'gone', use: 'POST /api/state/ops' }));
    }

    if (req.method !== 'GET') {
      const blocked = guard(L, req);
      if (blocked) return send(res, blocked);
    }

    const ctx = await context(req);
    const refused = refuseSession(ctx);
    if (refused) return send(res, refused);

    if (path === 'ops') {
      if (req.method !== 'POST') return send(res, L.http.json(405, { error: 'POST only' }));
      return send(res, await stateOps(ctx, req));
    }

    if (path === 'watch') {
      if (req.method !== 'GET') return send(res, L.http.json(405, { error: 'GET only' }));

      /* The session is checked above, before the record is read — on server.py
         that is "before the wait", and it is also why this endpoint never
         re-mints: a forgotten background tab must not keep a session alive.
         Firebase has nothing to wait on, so it answers immediately. */
      const since = Number(req.query.rev);
      const current = await readShared(L);
      if (current.rev === since) return send(res, L.http.noContent());
      return send(res, L.http.json(200, current));
    }

    if (path === '') {
      if (req.method !== 'GET') {
        return send(res, L.http.json(405, { error: 'GET, or POST /api/state/ops' }));
      }
      /* No redaction: any signed-in roster member reads the whole record. The
         boundary is employee versus not, plus role gating on mutations. */
      return send(res, L.http.json(200, await readShared(L)));
    }

    return send(res, L.http.json(404, { error: 'not-found' }));
  } catch (e) {
    /* Fail closed. A store that cannot be read used to be a 501 the client
       answered by falling back to localStorage, which hands a rejected user a
       private working copy of the CRM. */
    if (L) return send(res, L.http.json(503, { error: 'store-not-configured' }));
    fallback(res, 503, { error: 'store-not-configured' });
  }
});

/* ---------------------------------------------------------------- the policy */

async function policyEdit(ctx, req) {
  const L = ctx.L;

  const body = readJson(req);
  if (body === BAD_BODY || !body || typeof body !== 'object') {
    return L.http.json(400, { error: 'shape' });
  }

  const principals = principalsOf(ctx.users);

  /* Read and write inside one transaction so the rev check is a real lock
     rather than a hopeful one: applyPolicyEdit answers 409 with the stored
     overrides, and the Settings matrix redraws from those. */
  const outcome = await db.runTransaction(async (tx) => {
    const snap = await tx.get(POLICY_DOC);
    const current = L.policy.normalisePolicy(snap.exists ? snap.data() : null);
    const applied = L.policy.applyPolicyEdit(current, body, ctx.session, principals);

    if (!applied.error) tx.set(POLICY_DOC, applied.policy);
    return applied;
  });

  if (outcome.error) return L.http.json(outcome.error.status, outcome.error.body);
  return L.http.json(200, { rev: outcome.policy.rev });
}

exports.policy = onRequest({ secrets: AUTH_SECRETS, cors: false }, async (req, res) => {
  noStore(res);

  let L;
  try {
    L = await lib();

    /* Hosting sends /api/policy/** here too, and there is nothing under it. */
    if (under(req, 'policy') !== '') return send(res, L.http.json(404, { error: 'not-found' }));

    if (req.method !== 'GET') {
      const blocked = guard(L, req);
      if (blocked) return send(res, blocked);
    }

    const ctx = await context(req);
    const refused = refuseSession(ctx);
    if (refused) return send(res, refused);

    if (req.method === 'GET') {
      const tables = L.policy.loadCapabilities();
      return send(res, L.http.json(200, {
        rev: ctx.policy.rev,
        roles: tables.roles,
        capabilities: tables.capabilities,
        overrides: ctx.policy.overrides,
        principals: principalsOf(ctx.users)
      }));
    }

    if (req.method === 'PUT') return send(res, await policyEdit(ctx, req));

    return send(res, L.http.json(405, { error: 'GET or PUT' }));
  } catch (e) {
    if (L) return send(res, L.http.json(503, { error: 'store-not-configured' }));
    fallback(res, 503, { error: 'store-not-configured' });
  }
});

/* ----------------------------------------------------------------- the AI */

const chosenModel = () => process.env.OPENROUTER_MODEL || 'openrouter/free';

/** The hour a budget document covers, in UTC. Cloud Functions run in UTC and
    the client's timezone is not the server's business, so the boundary is one
    both hosts agree on rather than one that moves. */
function hourKey(millis) {
  return new Date(millis).toISOString().replace(/[-:T]/g, '').slice(0, 10);
}

/** Take one completion out of this person's hourly budget.
 *
 *  Charged before the call rather than after, so a request that fails upstream
 *  still costs its slot — this is a spend guardrail, not a fairness scheme. The
 *  real cost ceiling is the forced model and the max_tokens cap below. */
async function charge(uid) {
  const now = Date.now();
  const ref = COLLECTION.doc('rate-' + uid + '-' + hourKey(now));

  const allowed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const used = snap.exists ? Number(snap.data().count) || 0 : 0;
    if (used >= AI_PER_HOUR) return false;

    /* Cloudflare gets an expirationTtl on the KV key; Firestore has no
       per-write equivalent, so a TTL policy on this field is what collects
       these. Without one they accumulate one tiny document per person per hour
       — a storage cost, never a wrong answer, because nothing reads a stale
       one. */
    tx.set(ref, { count: used + 1, expireAt: new Date(now + 7200000) });
    return true;
  });

  if (allowed) return { ok: true };
  return { ok: false, retryAfter: 3600 - Math.floor((now / 1000) % 3600) };
}

/** §4's body caps, which are what stop one signed-in person spending the whole
    account in a single request. */
function oversize(body) {
  const messages = Array.isArray(body && body.messages) ? body.messages : [];
  if (messages.length > MAX_MESSAGES) return true;

  let chars = 0;
  for (const message of messages) {
    const content = message && message.content;
    if (typeof content === 'string') chars += content.length;
    else if (Array.isArray(content)) {
      for (const part of content) {
        if (part && typeof part.text === 'string') chars += part.text.length;
      }
    }
  }
  if (chars > MAX_PROMPT_CHARS) return true;

  return Number(body && body.max_tokens) > MAX_COMPLETION_TOKENS;
}

/** The probe, and it stays public and stays 200.
 *
 *  src/office/ai.js caches "no proxy here" for the whole session on any non-200
 *  or non-JSON answer, and the office then starts asking each person to paste a
 *  personal OpenRouter key into a deployed page — the exact failure DEPLOY.md
 *  exists to prevent. A 401 on this banner would convert an auth rollout into a
 *  key-leak rollout. It carries no data; the completion endpoint is what gets
 *  the cookie. */
async function banner(req, res) {
  /* Every field starts at its safe value and the try only ever improves them,
     so there is no line above the catch that can cost this endpoint its 200. */
  const body = {
    launchpadProxy: true,
    configured: false,
    model: chosenModel(),
    authRequired: true,
    authenticated: false,
    allowed: false
  };

  try {
    body.configured = !!OPENROUTER_API_KEY.value();
    const ctx = await context(req);
    body.authenticated = !!ctx.user;
    body.allowed = !!(ctx.caps && ctx.caps.assistant);
    return send(res, ctx.L.http.json(200, body));
  } catch (e) {
    /* Still 200, still JSON, for the reason above. */
    return fallback(res, 200, body);
  }
}

exports.ai = onRequest(
  { secrets: [OPENROUTER_API_KEY, ...AUTH_SECRETS], cors: false },
  async (req, res) => {
    noStore(res);

    const path = under(req, 'ai');
    if (!path) return banner(req, res);

    let L;
    try {
      L = await lib();

      if (ALLOWED.indexOf(path) === -1) {
        return send(res, L.http.json(404, { error: { message: 'Not proxied: ' + path } }));
      }
      if (req.method !== 'POST') {
        return send(res, L.http.json(405, { error: { message: 'POST only' } }));
      }

      /* The same two cross-site checks as everywhere else, in the nested
         envelope rather than the flat one the rest of the API uses: this is the
         shape src/office/ai.js reads an error out of, and a flat body surfaces
         to the person as nothing at all. */
      if (!sameOrigin(L, req)) {
        return send(res, L.http.json(403, { error: { code: 'bad-origin' } }));
      }
      if (!L.http.requireApp(req)) {
        return send(res, L.http.json(403, { error: { code: 'bad-app' } }));
      }

      const ctx = await context(req);
      if (ctx.unconfigured) {
        return send(res, L.http.json(503, { error: { code: 'auth-not-configured' } }));
      }
      if (ctx.storeError) {
        return send(res, L.http.json(503, { error: { code: 'store-not-configured' } }));
      }
      if (!ctx.session) return send(res, L.http.json(401, { error: { code: 'no-session' } }));

      if (!ctx.caps.assistant) {
        return send(res, L.http.json(403, {
          error: {
            code: 'capability',
            message: 'Your role (' + (ctx.session.role || 'none') +
              ') cannot use the AI assistant.'
          }
        }));
      }

      if (!OPENROUTER_API_KEY.value()) {
        return send(res, L.http.json(503, {
          error: {
            message: 'The server has no OPENROUTER_API_KEY. Run: ' +
              'firebase functions:secrets:set OPENROUTER_API_KEY'
          }
        }));
      }

      const body = readJson(req);
      if (body === BAD_BODY || !body || typeof body !== 'object') {
        return send(res, L.http.json(400, { error: { message: 'Body was not JSON' } }));
      }
      if (oversize(body)) return send(res, L.http.json(413, { error: { code: 'too-large' } }));

      const budget = await charge(ctx.session.uid);
      if (!budget.ok) {
        return send(res, L.http.json(
          429,
          { error: { code: 'rate', retryAfter: budget.retryAfter } },
          { 'Retry-After': String(budget.retryAfter) }
        ));
      }

      /* The model is the server's choice, so a stolen page cannot bill you for
         an expensive one. */
      const sent = { ...body, model: chosenModel() };

      const upstream = await fetch(UPSTREAM + '/' + path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + OPENROUTER_API_KEY.value(),
          'HTTP-Referer': process.env.SITE_URL || 'https://' + req.hostname,
          'X-Title': process.env.APP_TITLE || 'Launch Pad CRM'
        },
        body: JSON.stringify(sent)
      });

      /* Passed through unchanged, errors included — the client already renders
         those usefully. Written straight to Express rather than wrapped in a
         Response first, because the body is OpenRouter's and the Response
         constructor refuses one on some statuses it is entitled to send. */
      const text = await upstream.text();
      const headers = { ...(await apiHeaders()) };
      headers['Content-Type'] = upstream.headers.get('content-type') || 'application/json';

      res.status(upstream.status).set(headers).send(text);
      return;
    } catch (e) {
      const body = {
        error: { code: 'unavailable', message: 'The AI proxy could not complete the request.' }
      };
      if (L) return send(res, L.http.json(503, body));
      fallback(res, 503, body);
    }
  }
);
