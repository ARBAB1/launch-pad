/* Launch Pad — the user list and the password hash.
 *
 * The twin of the password half of authlib.py, checked against the same
 * tests/auth-vectors.json.
 *
 * The list lives in one environment variable, LAUNCHPAD_USERS, on all three
 * hosts (§3.1): it is the one secret mechanism already proven byte-identical
 * everywhere, and a second storage binding is this codebase's established
 * failure mode — unbound, then silently degrading open. Nothing here reads the
 * environment; the caller passes the text in.
 */

import { b64uDec, timingSafeEqual } from './http.mjs';

/* 12,000 is only safe because passwords are machine-generated: authtool.py
   mints 20 characters from a 62-character alphabet (~119 bits) and has no flag
   to supply your own. The entropy carries the security; the iteration count is
   a hedge against LAUNCHPAD_USERS leaking. It is capped this low because
   Cloudflare Workers' free plan allows ~10 ms of CPU per request and 600,000
   iterations is 200-400 ms of it. If a user-chosen password ever becomes
   possible, raise this to 600,000 and move to Workers Paid in the same commit. */
export const DEFAULT_ITERS = 12000;

const KEY_BITS = 256;

/* Every login answer waits this long, so a wrong password and an unknown user
   cannot be told apart by a stopwatch any more than by their bodies. */
export const LOGIN_FLOOR_MS = 250;

const encoder = new TextEncoder();

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/* ----------------------------------------------------------------- user list */

/** LAUNCHPAD_USERS -> { byUid, byEmail }, both Maps.
 *
 *  Throws on anything that is not a JSON array, so the caller answers 503
 *  auth-not-configured. Failing to start is the right outcome: an empty user
 *  list would look like a working site that nobody can sign in to. */
export function parseUsers(envText) {
  const records = typeof envText === 'string' ? JSON.parse(envText) : envText;
  if (!Array.isArray(records)) throw new Error('LAUNCHPAD_USERS is not a JSON array');

  const byUid = new Map();
  const byEmail = new Map();

  for (const record of records) {
    if (!record || typeof record !== 'object' || !record.u) continue;
    byUid.set(record.u, record);

    /* Lower-cased, because login accepts the email as typed. */
    const email = String(record.email || '').trim().toLowerCase();
    if (email) byEmail.set(email, record);
  }

  return { byUid, byEmail };
}

/** The body every authenticated endpoint returns (§4), and the twin of
 *  authlib.session_for.
 *
 *  No password hash and no seed row leaves here — `caps` is already resolved,
 *  so the browser never sees the matrix it is not allowed to edit. */
export function sessionFor(user, caps, exp, policyRev = 0) {
  return {
    uid: user.u,
    name: user.name || '',
    role: user.role || '',
    teamId: user.teamId || null,
    email: user.email || '',
    caps,
    policyRev: Math.trunc(Number(policyRev)) || 0,
    exp: Math.trunc(Number(exp)) || 0
  };
}

/** The record for whatever was typed into the sign-in field: uid or email. */
export function findUser(users, typed) {
  if (!users || typeof typed !== 'string') return null;
  const wanted = typed.trim();
  if (!wanted) return null;

  return users.byUid.get(wanted) || users.byEmail.get(wanted.toLowerCase()) || null;
}

/* ----------------------------------------------------------------- passwords */

/** PBKDF2-HMAC-SHA256, 32 bytes out.
 *
 *  The KDF is not a choice: Cloudflare Workers' WebCrypto offers PBKDF2 and
 *  nothing else, so scrypt and argon2 could never be the same operation on all
 *  three hosts. The password is UTF-8, which is what pins a non-ASCII password
 *  to the same bytes as Python's password.encode('utf-8'). */
export async function pbkdf2(password, salt, iters) {
  const key = await globalThis.crypto.subtle.importKey(
    'raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);

  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: iters, hash: 'SHA-256' }, key, KEY_BITS);

  return new Uint8Array(bits);
}

/** The stored string, whether given a user record or the string itself. */
export function storedPassword(record) {
  if (record && typeof record === 'object') return String(record.pw || '');
  return String(record || '');
}

/** True when `password` matches the stored string. Never throws.
 *
 *  The iteration count is read back out of the string rather than assumed, so
 *  the cost can be raised later without a migration. */
export async function verifyPassword(record, password) {
  const parts = storedPassword(record).split('$');
  if (parts.length !== 5) return false;

  const [scheme, hashName, iters, saltB64, hashB64] = parts;
  if (scheme !== 'pbkdf2' || hashName !== 'sha256') return false;

  /* A run of ASCII digits and nothing else. Number() reads '12000.0' and
     '1.2e4' as 12000, and Number.isInteger then waves both through, where
     authlib's int() refuses them — so one corrupt LAUNCHPAD_USERS record would
     be a successful login on this host and a failed one on the other. */
  if (!/^[0-9]+$/.test(iters)) return false;

  const rounds = Number(iters);
  if (rounds < 1) return false;

  try {
    const expected = b64uDec(hashB64);
    const got = await pbkdf2(password, b64uDec(saltB64), rounds);
    return timingSafeEqual(got, expected);
  } catch (e) {
    /* A corrupt stored string is a failed login, not a 500. */
    return false;
  }
}

/* A real hash of a 20-character generated password that was thrown away, so an
   unknown user costs exactly what a wrong password costs rather than
   approximately. Regenerate it with authtool.py if DEFAULT_ITERS changes — the
   number inside the string is what verifyPassword actually spends. */
const DECOY = 'pbkdf2$sha256$12000$Bd3P9kXC_VAf7oowg3AoAw$gA6qk_eynB745S3L83kCqTt75M5S1ucUmHP8SWX2ri8';

/** Burn a login's worth of PBKDF2 for a user who does not exist, so timing does
    not leak which accounts are real. */
export async function decoyVerify(password = '') {
  await verifyPassword(DECOY, password);
  return false;
}

/** Hold a result until at least `ms` has passed.
 *
 *  A failure is padded too: an error path that answered faster than a success
 *  would put the timing channel straight back. */
export async function padTo(promise, ms = LOGIN_FLOOR_MS) {
  const floor = sleep(ms);
  const [settled] = await Promise.allSettled([promise]);
  await floor;

  if (settled.status === 'rejected') throw settled.reason;
  return settled.value;
}
