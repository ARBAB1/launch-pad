/* Launch Pad — the session token.
 *
 *   lp1.<payload>.<sig>
 *   payload = base64url of {"e":…,"exp":…,"iat":…,"k":"…","u":"…"}
 *   sig     = base64url of HMAC-SHA256(AUTH_SECRET, "lp1." + payload)
 *
 * The twin of the token half of authlib.py, checked against the same
 * tests/auth-vectors.json. Where the two could disagree, authlib.py is the
 * answer; every decision that could have gone the other way is commented here.
 *
 * There is no session store on any host. A signature verify is the same
 * operation in Workers, Node 20 and Python, whereas KV and Firestore would give
 * the two hosts different revocation semantics. Nothing but the identity claim
 * travels in the token — no role, no name, no capability list — so a demotion
 * lands on the next request rather than in twelve hours.
 */

import { b64uEnc, b64uDec, timingSafeEqual } from './http.mjs';

export const TOKEN_PREFIX = 'lp1';

/* Absolute lifetime, 12 hours (§1.3). GET /api/auth/session re-mints past
   half-life; nothing else does. */
export const DEFAULT_TTL = 43200;

/* The epoch a deployment runs on when LAUNCHPAD_AUTH_EPOCH is unset (§3.1),
   which is the normal case: the variable is optional and only moves when
   everybody is signed out at once. It has to be the same number in every
   runtime. When each host adapter picked its own, this file minted {"e":0} and
   authlib.py verified against 1, so a cookie issued by one host was refused by
   the other and nowhere else — the divergence is invisible until a second host
   exists.

   The constant is written twice, here and in authlib.py, because the Workers
   runtime and CPython cannot share a module. It is one decision in two files:
   change it in both or in neither. */
export const DEFAULT_EPOCH = 1;

/* An epoch is an integer and nothing that merely looks like one: trimmed, then
   digits and an optional sign. Left to itself Number() also reads '1.2e4' and
   the Python twin's int() also reads '1_2', and neither reads the other's. This
   is the only spelling both runtimes agree on, and no environment variable has
   ever needed another. */
const INTEGER_TEXT = /^[+-]?[0-9]+$/;

/* How much of the password-hash HMAC travels as `k`. Eight hex characters is
   enough to notice a changed password, and it is a revocation marker rather
   than a credential. */
const USER_KEY_CHARS = 8;

const encoder = new TextEncoder();

/* JSON.parse would happily read replacement characters back out of a mangled
   payload; a strict decode rejects it the way Python's json.loads does. */
const decoder = new TextDecoder('utf-8', { fatal: true });

/* ------------------------------------------------------------------- signing */

/** The HMAC key.
 *
 *  The secret is the characters of LAUNCHPAD_AUTH_SECRET, not the 32 bytes they
 *  decode to, because that is what authlib.py hashes as well. Decoding it on
 *  one side only would fail every cookie that crossed hosts, and only there. */
async function importSecret(secret) {
  return globalThis.crypto.subtle.importKey(
    'raw', encoder.encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

async function sign(secret, text) {
  const key = await importSecret(secret);
  return new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(text)));
}

function hex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) out += bytes[i].toString(16).padStart(2, '0');
  return out;
}

/** Python's int(): truncated towards zero, and never NaN, so a malformed clock
    or lifetime cannot put a null claim in a minted token. The epoch does not
    come through here — it has its own rule, below. */
function toInt(value) {
  const whole = Math.trunc(Number(value));
  return Number.isFinite(whole) ? whole : 0;
}

/** LAUNCHPAD_AUTH_EPOCH as an integer, and the one rule for every epoch. The
 *  twin of authlib.read_epoch.
 *
 *  Unset or blank means the variable was never set, which is DEFAULT_EPOCH. A
 *  real 0 is a real epoch and survives, because `epoch || DEFAULT_EPOCH` is the
 *  mistake this function exists to make unspellable.
 *
 *  Anything else throws, so the caller answers 503 auth-not-configured rather
 *  than starting. A silently-wrong epoch is worse than a loud refusal: it
 *  invalidates every cookie on the host that misread it and none of the others,
 *  which presents as "auth is broken for some people" rather than as a typo in
 *  one environment variable. */
export function readEpoch(envValue) {
  if (envValue === null || envValue === undefined) return DEFAULT_EPOCH;

  /* Number.isInteger is the test rather than a typeof check, because there is
     no telling 1.0 from 1 here; a fractional epoch is a mistake in either
     runtime and authlib.read_epoch refuses it too. */
  if (typeof envValue === 'number') {
    if (!Number.isInteger(envValue)) throw new Error('LAUNCHPAD_AUTH_EPOCH is not an integer');
    return envValue;
  }

  if (typeof envValue !== 'string') throw new Error('LAUNCHPAD_AUTH_EPOCH is not an integer');

  const text = envValue.trim();
  if (text === '') return DEFAULT_EPOCH;
  if (!INTEGER_TEXT.test(text)) throw new Error('LAUNCHPAD_AUTH_EPOCH is not an integer');
  return Number(text);
}

/** One clock for every caller, truncated the way the claims are. */
export function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

/* --------------------------------------------------------------------- mint */

/** The token's `k` claim — per-user revocation without a session store.
 *
 *  Changing someone's password changes their stored string, which changes `k`,
 *  which retires their sessions and nobody else's. */
export async function userKey(secret, pwString) {
  const digest = await sign(secret, String(pwString));
  return hex(digest).slice(0, USER_KEY_CHARS);
}

export async function mintToken(secret, { uid, pwString, epoch, now, ttl = DEFAULT_TTL }) {
  const issued = toInt(now);

  /* The key order is the one json.dumps(sort_keys=True) emits, and there are no
     spaces, so both languages produce the same bytes for the same claims. Every
     uid is ASCII, so json.dumps's \u escaping of non-ASCII never comes into it.
     Reordering these lines does not break verification — that signs the bytes
     that arrived — but it does break byte-identity with authlib.py, which the
     vectors assert.

     `epoch` goes through readEpoch rather than toInt so that a host that never
     set LAUNCHPAD_AUTH_EPOCH mints under the same default authlib.py verifies
     against, and so that a typo in it throws here instead of minting cookies
     nobody can use. */
  const claims = {
    e: readEpoch(epoch),
    exp: issued + toInt(ttl),
    iat: issued,
    k: await userKey(secret, pwString),
    u: uid
  };

  const signed = TOKEN_PREFIX + '.' + b64uEnc(encoder.encode(JSON.stringify(claims)));
  return signed + '.' + b64uEnc(await sign(secret, signed));
}

/* ------------------------------------------------------------------- verify */

/** A claim that must be a JSON number, so the string "1" cannot pass for 1 and
 *  neither can true.
 *
 *  JavaScript cannot tell 1 from 1.0 the way Python can, so a hand-made token
 *  carrying 1.0 verifies here and not there. Both require the secret to sign
 *  it, so the divergence is a note rather than a hole. */
function intClaim(claims, name) {
  const value = claims[name];
  return Number.isInteger(value) ? value : null;
}

/** The record for a uid, whether the caller keeps users in a Map (parseUsers)
    or in a plain object. Own properties only: a uid of "constructor" must not
    resolve to something off the prototype. */
function lookupUser(users, uid) {
  if (!users || typeof uid !== 'string' || !uid) return null;

  let record = null;
  if (typeof users.get === 'function') record = users.get(uid);
  else if (Object.prototype.hasOwnProperty.call(users, uid)) record = users[uid];

  return record && typeof record === 'object' ? record : null;
}

async function checkToken(secret, token, usersByUid, epoch, now) {
  if (typeof token !== 'string' || !token.startsWith(TOKEN_PREFIX + '.')) return null;

  const cut = token.lastIndexOf('.');
  if (cut < TOKEN_PREFIX.length + 1) return null;

  /* Sign the bytes that arrived, never a re-serialisation of the parsed claims:
     Python's json.dumps and JavaScript's JSON.stringify disagree on spacing, and
     a token minted on one host has to verify on the other. */
  const signed = token.slice(0, cut);
  if (!timingSafeEqual(b64uDec(token.slice(cut + 1)), await sign(secret, signed))) return null;

  const claims = JSON.parse(decoder.decode(b64uDec(signed.slice(TOKEN_PREFIX.length + 1))));
  if (!claims || typeof claims !== 'object' || Array.isArray(claims)) return null;

  /* A now that is not a number would make every comparison below false, which
     is the wrong way to fail. */
  const nowSec = Math.trunc(Number(now));
  if (!Number.isFinite(nowSec)) return null;

  const exp = intClaim(claims, 'exp');
  if (exp === null || exp <= nowSec) return null;

  /* An epoch nobody can parse throws, and verifyToken's catch turns that into
     the same refusal as any other bad claim: no session rather than a crash. */
  if (intClaim(claims, 'e') !== readEpoch(epoch)) return null;

  const record = lookupUser(usersByUid, claims.u);
  if (!record || !record.pw) return null;

  /* The user list is also keyed by email so login can accept either; a token
     must still name the uid, or the session would carry an email as its uid. */
  if (record.u !== claims.u) return null;

  if (!timingSafeEqual(String(claims.k || ''), await userKey(secret, record.pw))) return null;

  return claims;
}

/** The verified claims, or null. Never throws, whatever arrives.
 *
 *  Every rejection returns the same null on purpose: the caller answers one
 *  401 {"error":"no-session"} and learns nothing from which check failed. */
export async function verifyToken(secret, token, usersByUid, epoch, now) {
  try {
    return await checkToken(secret, token, usersByUid, epoch, now);
  } catch (e) {
    return null;
  }
}
