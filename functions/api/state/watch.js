/* Cloudflare Pages Function — "has anything changed?".
 *
 * server.py holds this request open for 25 seconds and answers the moment
 * someone writes. A Worker billed by CPU time should not do that, so this
 * answers immediately: 200 with the record if the revision moved, 204 if not.
 *
 * The client sleeps briefly after a 204 before asking again, so this degrades
 * into a poll rather than a hot loop. Changes still land in about a second,
 * which is what matters for two people working the same board.
 */

import { json, noContent } from '../../_lib/http.mjs';
import { authenticate, methodNotAllowed, noStore, storeUnavailable } from '../_session.mjs';
import { read } from './index.js';

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') return methodNotAllowed('GET');

  /* Before the wait. There is no wait on this host — it answers at once — but
     server.py holds a real poll and caps it at the session's own expiry, and the
     order has to be the same one everywhere: a poll must never outlive the
     session that authorised it. Nothing here re-mints, either. Only
     GET /api/auth/session slides a session, so a forgotten tab polling all night
     still ends at twelve hours (§1.3). */
  const found = await authenticate(request, env);
  if (found.response) return found.response;

  /* An unbound namespace used to answer 204 here, which reads as "nothing has
     changed" — for ever, quietly, on every poll. It is the same fail-closed 503
     the rest of the API gives (§3.3). */
  if (!env.LAUNCHPAD) return noStore();

  const url = new URL(request.url);
  const since = Number(url.searchParams.get('rev'));

  let current;
  try {
    current = await read(env);
  } catch (e) {
    return storeUnavailable();
  }

  /* A missing or unparseable rev is NaN, which equals nothing, so the caller
     gets the record. That is the right way round: a client that asked the
     question badly is told what the answer is. */
  if (current.rev === since) return noContent();

  return json(200, current);
}
