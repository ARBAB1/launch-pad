/* Launch Pad — roles, capabilities and the policy document.
 *
 * The twin of the capability half of authlib.py, checked against the same
 * tests/auth-vectors.json.
 *
 * The matrix has its own store key and never rides in the shared record: if it
 * lived in the document clients write, one bug in the write path would be a
 * privilege escalation rather than a data bug (§3.3).
 *
 *   { "rev": 3, "overrides": { "billing:2": true }, "updatedBy": "ahad",
 *     "updatedAt": 1786… }
 *
 * An override key is "<capability>:<role column>". The seed lives in
 * capabilities.json; overrides are the only thing the policy stores, so a
 * changed seed reaches everyone who has not deliberately overridden that cell.
 */

import { CAPABILITY_TABLES } from './capabilities.mjs';
import { nowSeconds } from './token.mjs';

/* §4: the key shape PUT /api/policy accepts. Six roles, so a column past 5
   cannot be addressed. */
const OVERRIDE_KEY = /^[a-z][A-Za-z]*:[0-5]$/;

export const EMPTY_POLICY = { rev: 0, overrides: {}, updatedBy: '', updatedAt: 0 };

/** The one copy of the tables, shared with authlib.py through
 *  capabilities.json. Copied on the way out so a caller cannot edit the
 *  module's own arrays. */
export function loadCapabilities() {
  return {
    roles: CAPABILITY_TABLES.roles.slice(),
    capabilities: CAPABILITY_TABLES.capabilities.slice()
  };
}

/* ------------------------------------------------------------------ resolving */

/** Every capability resolved to a boolean for one role name.
 *
 *  An unknown or empty role resolves everything to false. It must never fall
 *  back to the first column: the old client did exactly that, so an identity
 *  nobody recognised arrived as Admin. */
export function resolveCaps(role, overrides) {
  const { roles, capabilities } = CAPABILITY_TABLES;
  const table = overrides && typeof overrides === 'object' ? overrides : {};
  const index = roles.indexOf(role);

  const caps = {};
  for (const cap of capabilities) {
    if (index < 0) {
      caps[cap.key] = false;
      continue;
    }

    let value = !!cap.seed[index];

    /* Only booleans count. PUT /api/policy rejects anything else, so a
       non-boolean in the store is corruption and the seed should win. */
    const override = table[cap.key + ':' + index];
    if (typeof override === 'boolean') value = override;

    /* A locked capability cannot be taken from the first column, whatever the
       policy says. There is no console recovery path on either host. */
    if (cap.locked && index === 0) value = true;

    caps[cap.key] = value;
  }
  return caps;
}

/** True when `key` is a cell the policy is allowed to talk about: right shape,
    a capability that exists, and a column a role occupies. */
export function validateOverrideKey(key) {
  if (typeof key !== 'string' || !OVERRIDE_KEY.test(key)) return false;

  const [capKey, column] = key.split(':');
  const { roles, capabilities } = CAPABILITY_TABLES;

  return capabilities.some(cap => cap.key === capKey) && Number(column) < roles.length;
}

/** The cell resolveCaps forces true whatever the policy says. */
function isLockedCell(key) {
  const [capKey, column] = key.split(':');
  if (column !== '0') return false;

  return CAPABILITY_TABLES.capabilities.some(cap => cap.key === capKey && cap.locked);
}

/* -------------------------------------------------------------------- editing */

/** Whatever is in the store, made safe to read. */
export function normalisePolicy(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_POLICY };

  return {
    rev: Number.isInteger(raw.rev) ? raw.rev : 0,
    overrides: raw.overrides && typeof raw.overrides === 'object' ? { ...raw.overrides } : {},
    updatedBy: String(raw.updatedBy || ''),
    updatedAt: Number.isInteger(raw.updatedAt) ? raw.updatedAt : 0
  };
}

/** Apply a PUT /api/policy body, or refuse it.
 *
 *  Returns { policy, error }. `error` is null on success, otherwise the status
 *  and body §4 names, and `policy` is left as it was. `edit.overrides` replaces
 *  the stored map rather than merging into it — it is a PUT, and the Settings
 *  matrix sends every cell it knows about.
 *
 *  `principals` is [{uid, name, role}], the roster GET /api/policy already
 *  returns. It is a fourth argument because the last-admin invariant cannot be
 *  answered from the policy alone: it asks whether any real person still holds
 *  `settings`, not whether any column does. Without it the caller falls back to
 *  their own session, so the check can never pass vacuously. */
export function applyPolicyEdit(current, edit, session, principals) {
  const policy = normalisePolicy(current);
  const refuse = (status, body) => ({ policy, error: { status, body } });

  if (!session || !session.caps || session.caps.settings !== true) {
    return refuse(403, { error: 'capability' });
  }

  if (!edit || typeof edit !== 'object' || !Number.isInteger(edit.rev)) {
    return refuse(400, { error: 'shape' });
  }
  if (!edit.overrides || typeof edit.overrides !== 'object' || Array.isArray(edit.overrides)) {
    return refuse(400, { error: 'shape' });
  }

  const next = {};
  for (const key of Object.keys(edit.overrides)) {
    const value = edit.overrides[key];
    if (!validateOverrideKey(key) || typeof value !== 'boolean') return refuse(400, { error: 'shape' });
    next[key] = value;
  }

  if (edit.rev !== policy.rev) {
    /* Somebody else edited the matrix first. Hand back theirs. */
    return refuse(409, { rev: policy.rev, overrides: policy.overrides });
  }

  /* resolveCaps would force these back to true anyway; refusing rather than
     silently ignoring is what tells the person their edit did not take. */
  for (const key of Object.keys(next)) {
    if (next[key] === false && isLockedCell(key)) return refuse(403, { error: 'locked', cell: key });
  }

  const roster = Array.isArray(principals) && principals.length
    ? principals
    : [{ uid: session.uid, role: session.role }];

  const keepsSettings = roster.some(person => resolveCaps(person && person.role, next).settings === true);
  if (!keepsSettings) return refuse(403, { error: 'last-admin' });

  return {
    policy: {
      rev: policy.rev + 1,
      overrides: next,
      updatedBy: String(session.uid || ''),
      updatedAt: nowSeconds()
    },
    error: null
  };
}
