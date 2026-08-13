/* Cloudflare Pages Function — the shared record.
 *
 *   GET /api/state -> {rev, state}, a session required
 *   PUT /api/state -> 410; the write path is POST /api/state/ops
 *
 * Storage is Workers KV. Bind a namespace called LAUNCHPAD in the Pages project
 * (Settings → Functions → KV namespace bindings). Once auth is on the store is
 * mandatory (§3.3): without the binding this answers 503 and the site is dead
 * rather than degraded. It used to answer 501 so the client could fall back to
 * localStorage, which is how a rejected user ends up with a private, fully
 * working copy of the CRM.
 *
 * KV is eventually consistent and has no compare-and-swap. That is survivable
 * here because this file only reads; the read-modify-write and what it costs
 * live in ops.js.
 */

import { json } from '../../_lib/http.mjs';
import { EMPTY_STATE } from '../../_lib/ops.mjs';
import {
  STATE_KEY, authenticate, methodNotAllowed, noStore, storeUnavailable
} from '../_session.mjs';

export async function read(env) {
  const raw = await env.LAUNCHPAD.get(STATE_KEY);
  if (!raw) return { rev: 0, state: { ...EMPTY_STATE } };

  try {
    const saved = JSON.parse(raw);
    return { rev: saved.rev || 0, state: saved.state || { ...EMPTY_STATE } };
  } catch (e) {
    /* A record that will not parse is a record nobody can read, and starting
       empty is what lets the app come back at all. Nothing here overwrites it —
       only ops.js writes, and only after a successful read. */
    return { rev: 0, state: { ...EMPTY_STATE } };
  }
}

export async function write(env, record) {
  await env.LAUNCHPAD.put(STATE_KEY, JSON.stringify(record));
}

export async function onRequest({ request, env }) {
  /* Answered first, and deliberately without a session (§4). Bolting a session
     check onto a whole-document write would leave an authenticated person able
     to rewrite the trail and forge completions, so the endpoint is gone rather
     than guarded — and a tab still running pre-auth modules needs to be told
     that, not told to sign in. It answers the same on a deployment with no
     secret and no store, because the answer does not depend on either. */
  if (request.method === 'PUT') {
    return json(410, { error: 'gone', use: 'POST /api/state/ops' });
  }
  if (request.method !== 'GET') return methodNotAllowed('GET');

  /* No capability: any signed-in roster member reads the whole record, and there
     is no field-level redaction anywhere in this API (§9.2). Skipping the
     capability resolve also skips a KV read on a path the client polls. */
  const found = await authenticate(request, env);
  if (found.response) return found.response;

  if (!env.LAUNCHPAD) return noStore();

  try {
    return json(200, await read(env));
  } catch (e) {
    return storeUnavailable();
  }
}
