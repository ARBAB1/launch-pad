/* Cloudflare Pages Function — the permission matrix.
 *
 *   GET /api/policy -> {rev, roles, capabilities, overrides, principals}
 *   PUT /api/policy <- {rev, overrides}, needs the 'settings' capability
 *
 * The matrix has its own KV key and never rides in the shared record: if it
 * lived in the document clients write, one bug in the write path would be a
 * privilege escalation rather than a data bug (§3.3).
 *
 * Only the overrides are stored. The seed columns live in
 * functions/_lib/capabilities.json, so changing a seed reaches everyone who has
 * not deliberately overridden that cell — including on a deployment whose policy
 * key has never been written.
 *
 * Every invariant that matters is applyPolicyEdit's, not this file's: the
 * capability, the shape, the locked cells and the last-admin rule are re-forced
 * server-side whatever the browser sent, because there is no console recovery
 * path on either host.
 */

import { json } from '../../_lib/http.mjs';
import { applyPolicyEdit, loadCapabilities } from '../../_lib/policy.mjs';
import {
  authenticate, badOrigin, methodNotAllowed, principalsOf, readJson,
  sameOriginWrite, storeUnavailable, writePolicy
} from '../_session.mjs';

/* Six roles times thirteen capabilities is a body of a couple of kilobytes. A
   policy document past this is not the matrix, and refusing it as a shape is
   both true and inside the statuses §4 names for this endpoint. */
const MAX_POLICY_BYTES = 65536;

/** The matrix as the Settings screen renders it.
 *
 *  A session and nothing more: the browser needs the tables to draw the grid at
 *  all, and every cell in it is already resolved into the caller's own `caps` by
 *  the session body. Editing is what 'settings' guards. */
async function read(request, env) {
  const found = await authenticate(request, env, { caps: true });
  if (found.response) return found.response;

  const tables = loadCapabilities();

  return json(200, {
    rev: found.policy.rev,
    roles: tables.roles,
    capabilities: tables.capabilities,
    overrides: found.policy.overrides,
    principals: principalsOf(found.config.users)
  });
}

async function write(request, env) {
  if (!sameOriginWrite(request)) return badOrigin();

  const found = await authenticate(request, env, { caps: true });
  if (found.response) return found.response;

  const body = await readJson(request, MAX_POLICY_BYTES);
  if (body.tooLarge || body.badJson) return json(400, { error: 'shape' });

  /* The principals are the roster, not the caller: the last-admin invariant asks
     whether any real person still holds 'settings' after this edit, which cannot
     be answered from the matrix alone. */
  const { policy, error } = applyPolicyEdit(
    found.policy, body.value, found.session, principalsOf(found.config.users));

  if (error) return json(error.status, error.body);

  /* Read-modify-write. applyPolicyEdit's rev check is an optimistic lock and KV
     has no compare-and-swap, so two administrators who both pass that check in
     the same instant both write, and the second one wins whole. The 409 catches
     the case that actually happens — someone editing a matrix they loaded ten
     minutes ago — and the race that remains needs two people in the same second
     in a screen only administrators can open. */
  if (!await writePolicy(env, policy)) return storeUnavailable();

  return json(200, { rev: policy.rev });
}

export async function onRequest({ request, env }) {
  if (request.method === 'GET') return read(request, env);
  if (request.method === 'PUT') return write(request, env);
  return methodNotAllowed('GET, PUT');
}
