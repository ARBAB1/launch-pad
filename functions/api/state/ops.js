/* Cloudflare Pages Function — the write path.
 *
 *   POST /api/state/ops <- {ops:[…]} -> {rev, state}
 *
 * This replaces PUT /api/state, which took a whole document from the browser and
 * therefore let anyone who could reach it rewrite the trail, forge somebody
 * else's completions and delete every move request. Here the browser sends
 * intentions, the server decides what they mean, and the actor on every row is
 * stamped from the session rather than read from the body.
 *
 * Nothing in this file decides anything. applyOps owns the ops table, the
 * capability each one needs, the byte budgets and the ids; the three hosts share
 * it precisely so they cannot disagree about what a request was allowed to do.
 * What is here is the session, the store and the shape of the answer.
 */

import { json } from '../../_lib/http.mjs';
import { applyOps } from '../../_lib/ops.mjs';
import {
  authenticate, badOrigin, methodNotAllowed, readJson, sameOriginWrite,
  storeUnavailable
} from '../_session.mjs';
import { read, write } from './index.js';

/* §4. Thirty-two ops of bounded fields cannot reach this, so a body that does is
   not a batch of ops — it is refused before anything is parsed. */
const MAX_BODY_BYTES = 65536;

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return methodNotAllowed('POST');
  if (!sameOriginWrite(request)) return badOrigin();

  const found = await authenticate(request, env, { caps: true });
  if (found.response) return found.response;

  const body = await readJson(request, MAX_BODY_BYTES);
  if (body.tooLarge) return json(413, { error: 'too-large' });
  if (body.badJson) {
    return json(400, { error: 'bad-op', index: 0, detail: 'body was not JSON' });
  }

  let current;
  try {
    current = await read(env);
  } catch (e) {
    return storeUnavailable();
  }

  /* A body that is not an object arrives as undefined ops, which applyOps
     refuses with the same 400 it gives any other malformed batch. One place
     answers for the shape of a batch, and it is not this file. */
  const { record, error } = applyOps(
    current, body.value && body.value.ops, found.session, found.caps);

  if (error) return json(error.status, error.body);

  /* Read-modify-write, and there is no compare-and-swap in KV to make it
     anything else: two requests that read the same revision in the same second
     both apply their ops to it and the second write silently wins, so the first
     caller's ops are gone from the record while their client has been told 200.
     Firestore's transaction does not have this problem, which is one place the
     two hosts genuinely differ (§9.5). At six people it is a race that needs two
     saves in the same second; if this ever holds data worth racing for, the
     contract survives a move to a Durable Object unchanged.

     applyOps hands back the record it was given when nothing changed — an empty
     batch, a re-tick of your own completion — and writing then would bump the
     revision and wake every watching browser for nothing. */
  if (record.rev !== current.rev) {
    try {
      await write(env, record);
    } catch (e) {
      return storeUnavailable();
    }
  }

  /* The whole new record, which is what deletes the 409 path and the client-side
     merge with it: there is nothing left for the browser to reconcile. */
  return json(200, record);
}
