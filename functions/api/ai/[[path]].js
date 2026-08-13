/* Cloudflare Pages Function — the AI proxy.
 *
 * The whole reason this exists: on a static host every file under src/ is
 * public, so a key in the page is a key anyone can take. This keeps it on the
 * server. The browser posts here with a session cookie and nothing else; this
 * attaches the credential.
 *
 * Deploy:
 *   1. Put the repo on Cloudflare Pages (build command: none, output: /).
 *   2. Settings → Environment variables → add OPENROUTER_API_KEY as a secret.
 *   3. Redeploy. The app detects /api/ai and stops asking for a key.
 *
 * Routes (catch-all so both are handled here):
 *   GET  /api/ai                  -> a banner the client probes for, public
 *   POST /api/ai/chat/completions -> proxied to OpenRouter, session + 'assistant'
 *   POST /api/ai/models           -> the same gate
 *
 * This is the only thing in the system that costs money, so it is the only place
 * with a spend cap as well as a permission: a capability, a per-person hourly
 * budget, caps on the body, and a model the caller does not choose.
 */

import { json } from '../../_lib/http.mjs';
import { resolveCaps } from '../../_lib/policy.mjs';
import { authenticate, readJson, readPolicy, sameOriginWrite } from '../_session.mjs';

const UPSTREAM = 'https://openrouter.ai/api/v1';
const APP_TITLE = 'Launch Pad CRM';
const FALLBACK_MODEL = 'openrouter/free';

/* Only these may be asked for. Stops the proxy being turned into an open relay
   for arbitrary upstream paths. */
const ALLOWED = ['chat/completions', 'models'];

/* §4. Three separate ceilings because they fail differently: a long
   conversation, a single enormous message, and an answer nobody asked to be that
   long. Together they bound what one accepted request can cost. */
const MAX_MESSAGES = 40;
const MAX_CHARS = 60000;
const MAX_OUTPUT_TOKENS = 1500;

/* 60,000 characters of UTF-8 plus the envelope and a tool schema. Refused before
   the body is parsed. */
const MAX_BODY_BYTES = 262144;

/* Completions per person per hour. Six people cannot reach this working
   normally; a runaway retry loop reaches it in a minute, which is the failure
   it is here for. */
const HOURLY_BUDGET = 60;

/* Two hours, so the hour after the one a counter belongs to has finished before
   it disappears. KV expires keys on its own, so nothing sweeps them. */
const RATE_TTL = 7200;

/* --------------------------------------------------------------- the budget */

/** The hour a counter belongs to, in UTC.
 *
 *  UTC because the Workers runtime has no local timezone to speak of and the
 *  budget must mean the same hour on every host. It means the reset lands at a
 *  time that is not midnight for anyone, which is exactly what you want from a
 *  spend cap nobody should be timing their work around. */
function hourStamp(at) {
  const pad = (n) => String(n).padStart(2, '0');
  return String(at.getUTCFullYear()) + pad(at.getUTCMonth() + 1) +
    pad(at.getUTCDate()) + pad(at.getUTCHours());
}

const secondsToNextHour = (at) => 3600 - (at.getUTCMinutes() * 60 + at.getUTCSeconds());

/** Take one from this hour's allowance, or say how long to wait.
 *
 *  Read-modify-write, and KV has neither a counter nor a compare-and-swap: two
 *  completions in the same instant both read the same number and both write it
 *  back plus one, so the count drifts under precisely the traffic it is meant to
 *  bound. It is a spend guardrail rather than a boundary (§9.5) — the forced
 *  model and the max_tokens cap are the real ceiling on what a request can cost,
 *  and they do not drift.
 *
 *  Spent before the upstream call, so a provider that hangs or errors still
 *  costs the caller their slot. The alternative is a failing model that can be
 *  retried without limit. */
async function spend(env, uid) {
  const at = new Date();
  const key = 'rate:' + uid + ':' + hourStamp(at);

  let used = 0;
  try {
    used = Number(await env.LAUNCHPAD.get(key)) || 0;
  } catch (e) {
    /* A counter that cannot be read is not a reason to refuse the person their
       assistant; the caps that do not depend on the store still hold. */
    return null;
  }

  if (used >= HOURLY_BUDGET) return { retryAfter: secondsToNextHour(at) };

  try {
    await env.LAUNCHPAD.put(key, String(used + 1), { expirationTtl: RATE_TTL });
  } catch (e) {
    /* Same reasoning, and the same honest gap: an unwritable counter means the
       budget is not enforced for as long as that lasts. */
  }
  return null;
}

/* ---------------------------------------------------------------- the body */

/** How many characters a message contributes.
 *
 *  Content is usually a string. The multi-part array form is measured by what it
 *  serialises to, which counts the part names as well — a rough over-estimate,
 *  and over is the right direction for a cap. */
function contentLength(content) {
  if (typeof content === 'string') return content.length;
  if (content === null || content === undefined) return 0;
  return JSON.stringify(content).length;
}

/** True when the request asks for more than §4 allows. */
function overBodyCaps(body) {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length > MAX_MESSAGES) return true;

  let chars = 0;
  for (const message of messages) {
    chars += contentLength(message && message.content);
    if (chars > MAX_CHARS) return true;
  }

  /* Absent is fine and means the upstream default. Present must be a number
     inside the cap: the comparison is written so that NaN — "1500" with a typo
     in it, or an object — refuses rather than passes. */
  const wanted = body.max_tokens;
  if (wanted === undefined || wanted === null) return false;
  return !(Number(wanted) <= MAX_OUTPUT_TOKENS);
}

/* --------------------------------------------------------------- the banner */

/** What the client probes for, and it stays public deliberately (§4).
 *
 *  src/office/ai.js caches "no proxy here" for the whole session on any non-200
 *  or non-JSON answer, and the office then starts asking each person to paste
 *  their own OpenRouter key into a deployed page. A 401 on this banner would
 *  turn an auth rollout into a key-leak rollout. It carries no data; the
 *  completion endpoint is what gets the cookie.
 *
 *  So nothing in here may throw or refuse. `authenticated` says whether the
 *  cookie is good, `allowed` whether that person may spend money, and a store
 *  that cannot answer for the matrix leaves `allowed` false rather than
 *  guessing. */
async function banner(request, env) {
  let authenticated = false;
  let allowed = false;

  try {
    const found = await authenticate(request, env);
    if (!found.response) {
      authenticated = true;
      const policy = env.LAUNCHPAD ? await readPolicy(env) : null;
      allowed = !!policy && resolveCaps(found.user.role || '', policy.overrides).assistant === true;
    }
  } catch (e) {
    /* Deliberately silent: the banner answers 200 whatever happened. */
  }

  return json(200, {
    launchpadProxy: true,
    configured: !!env.OPENROUTER_API_KEY,
    model: env.OPENROUTER_MODEL || FALLBACK_MODEL,
    authRequired: true,
    authenticated,
    allowed
  });
}

/* ---------------------------------------------------------------- the proxy */

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = (params.path || []).join('/');

  if (!path) return banner(request, env);

  if (ALLOWED.indexOf(path) === -1) {
    return json(404, { error: { message: 'Not proxied: ' + path } });
  }
  if (request.method !== 'POST') {
    return json(405, { error: { message: 'POST only' } }, { Allow: 'POST' });
  }
  if (!sameOriginWrite(request)) {
    return json(403, {
      error: {
        code: 'bad-origin',
        message: 'This request did not come from the app on this host.'
      }
    });
  }

  const found = await authenticate(request, env, { caps: true });
  /* The same refusals as everywhere else, in the shape the assistant client
     reads. A flat body here would surface as an unhandled error string in the
     rail rather than as "your session ended". */
  if (found.response) return json(found.status, { error: { code: found.reason } });

  if (found.caps.assistant !== true) {
    return json(403, {
      error: {
        code: 'capability',
        message: 'Your role (' + (found.user.role || 'no role') +
          ') cannot use the AI assistant.'
      }
    });
  }

  if (!env.OPENROUTER_API_KEY) {
    return json(503, {
      error: {
        code: 'no-key',
        message: 'The server has no OPENROUTER_API_KEY set. Add it as an ' +
          'environment variable in the Cloudflare Pages project settings, then redeploy.'
      }
    });
  }

  const parsed = await readJson(request, MAX_BODY_BYTES);
  if (parsed.tooLarge) return json(413, { error: { code: 'too-large' } });

  const body = parsed.value;
  if (parsed.badJson || !body || typeof body !== 'object') {
    return json(400, { error: { message: 'Body was not JSON' } });
  }

  if (overBodyCaps(body)) return json(413, { error: { code: 'too-large' } });

  /* Only completions are counted. Listing models costs the account nothing and
     is asked for once a session. */
  if (path === 'chat/completions') {
    const limited = await spend(env, found.session.uid);
    if (limited) {
      return json(429,
        { error: { code: 'rate', retryAfter: limited.retryAfter } },
        { 'Retry-After': String(limited.retryAfter) });
    }
  }

  /* The model is the server's choice, not the caller's, and no longer only when
     OPENROUTER_MODEL happens to be set: a body.model fallback meant a stolen page
     could name an expensive model on any deployment that had not pinned one,
     which is the thing DEPLOY.md already claims this endpoint prevents. The
     banner publishes what will actually be used. */
  body.model = env.OPENROUTER_MODEL || FALLBACK_MODEL;

  let upstream;
  try {
    upstream = await fetch(UPSTREAM + '/' + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + env.OPENROUTER_API_KEY,
        /* OpenRouter attributes traffic with these. */
        'HTTP-Referer': env.SITE_URL || new URL(request.url).origin,
        'X-Title': env.APP_TITLE || APP_TITLE
      },
      body: JSON.stringify(body)
    });
  } catch (e) {
    /* A provider that cannot be reached has no status to pass through, and an
       uncaught throw here is the host's own HTML error page — which the
       assistant client reads as a broken proxy rather than a broken provider. */
    return json(502, {
      error: { code: 'upstream', message: 'Could not reach the model provider.' }
    });
  }

  /* Pass the upstream answer through unchanged — including its errors, which the
     client already renders usefully — under this API's own headers. The body is
     streamed rather than buffered, so json() cannot carry it. */
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin'
    }
  });
}
