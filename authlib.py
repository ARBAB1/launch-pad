"""Launch Pad — the authentication primitives, in one place.

Python standard library only; nothing to install.

This file is the reference implementation. `functions/_lib/*.mjs` is a
translation of it and `tests/auth-vectors.json` is generated from it, so where
the two implementations could disagree, whatever this file does is the answer.
The rules come from the authentication specification: token format §1.2,
password storage §2, the user list §3.1, the session body §4.

Nothing here reads the environment, opens a socket or keeps a session store. The
caller (server.py, scripts/authtool.py) supplies the secret, the user list and
the current time, which is what lets the whole scheme be checked against fixed
vectors with no clock and no network in the way.
"""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time

TOKEN_PREFIX = 'lp1'

# Absolute lifetime, 12 hours. There is no refresh endpoint and no remember-me;
# a session past half-life is re-minted by GET /api/auth/session and nothing else.
DEFAULT_TTL = 43200

# The epoch a deployment runs on when LAUNCHPAD_AUTH_EPOCH is unset (§3.1), which
# is the normal case: the variable is optional and only moves when everybody is
# signed out at once. It has to be the same number in every runtime. When each
# host adapter picked its own, JavaScript minted {"e":0} and Python verified
# against 1, so a cookie issued by one host was refused by the other and nowhere
# else — the divergence is invisible until a second host exists.
#
# The constant is written twice, here and in functions/_lib/token.mjs, because
# CPython and the Workers runtime cannot share a module. It is one decision in
# two files: change it in both or in neither.
DEFAULT_EPOCH = 1

# An epoch is an integer and nothing that merely looks like one: trimmed, then
# digits and an optional sign. Left to itself int() also reads '1_2' and the
# JavaScript twin's Number() also reads '1.2e4', and neither reads the other's.
# This is the only spelling both runtimes agree on, and no environment variable
# has ever needed another.
_INTEGER_TEXT = re.compile(r'^[+-]?[0-9]+$')

# The same rule for the iteration count read back out of a stored password,
# where a sign would be meaningless. Unsigned digits are what both runtimes
# agree on, so a corrupt LAUNCHPAD_USERS record fails the same way on every
# host instead of logging someone in on one of them.
_DIGITS = re.compile(r'^[0-9]+$')

# 12,000 is only safe because passwords are machine-generated: authtool.py mints
# 20 characters from a 62-character alphabet (~119 bits) and has no flag to
# supply your own. The entropy carries the security; the iteration count is a
# hedge against LAUNCHPAD_USERS leaking. It is capped this low because
# Cloudflare Workers' free plan allows ~10 ms of CPU per request and 600,000
# iterations is 200-400 ms of it. If a user-chosen password ever becomes
# possible, raise this to 600,000 and move to Workers Paid in the same commit.
DEFAULT_ITERS = 12000

SALT_BYTES = 16
KEY_BYTES = 32

# How much of the password-hash HMAC travels in the token as `k`. Eight hex
# characters is enough to notice a changed password, and it is not a secret:
# it is a revocation marker, not a credential.
USER_KEY_CHARS = 8

# The one copy of the role and capability tables, shared with the JavaScript
# side. Resolved from this file rather than the working directory, because
# server.py, authtool.py and the test scripts all run from different places.
CAPABILITIES_FILE = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), 'functions', '_lib', 'capabilities.json')

_tables = None


# ------------------------------------------------------------------- base64url

def b64u_enc(raw):
    """base64url with the padding stripped, which is what the token carries."""
    return base64.urlsafe_b64encode(raw).decode('ascii').rstrip('=')


def b64u_dec(text):
    """The inverse, tolerant of the padding b64u_enc removed."""
    padded = text + '=' * (-len(text) % 4)
    return base64.urlsafe_b64decode(padded)


# ------------------------------------------------------------------- passwords

def pbkdf2(password, salt, iters):
    """PBKDF2-HMAC-SHA256, 32 bytes out.

    The KDF is not a choice: Cloudflare Workers' WebCrypto offers PBKDF2 and
    nothing else, so scrypt and argon2 could never be the same operation on all
    three hosts.
    """
    return hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, iters, KEY_BYTES)


def hash_password(password, iters=DEFAULT_ITERS, salt=None):
    """A stored password string: pbkdf2$sha256$<iters>$<salt>$<hash>.

    Self-describing, so the cost can be raised later without a migration: verify
    reads the iteration count back out of the string. `salt` is only ever passed
    in to regenerate the test vectors; real callers take the random one.
    """
    if salt is None:
        salt = secrets.token_bytes(SALT_BYTES)
    derived = pbkdf2(password, salt, iters)
    return 'pbkdf2$sha256$%d$%s$%s' % (iters, b64u_enc(salt), b64u_enc(derived))


def stored_password(user_record):
    """The stored string, whether given a user record or the string itself."""
    if isinstance(user_record, dict):
        return str(user_record.get('pw') or '')
    return str(user_record or '')


def verify_password(user_record, password):
    """True when `password` matches the stored string. Never raises."""
    try:
        scheme, hashname, iters, salt_b64, hash_b64 = stored_password(user_record).split('$')
    except ValueError:
        return False
    if scheme != 'pbkdf2' or hashname != 'sha256':
        return False
    # int() alone would also read ' 12000 ' and '1_2000', which the JavaScript
    # twin refuses; the strings differ by a stray character and the answers must
    # not differ at all.
    if not _DIGITS.match(iters) or int(iters) < 1:
        return False
    try:
        expected = b64u_dec(hash_b64)
        got = pbkdf2(password, b64u_dec(salt_b64), int(iters))
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(got, expected)


# ----------------------------------------------------------------------- token

def _secret_bytes(secret):
    """The HMAC key.

    The secret is handled as the characters of the environment variable, not as
    the 32 bytes they decode to, because that is what the JavaScript twin gets
    from `new TextEncoder().encode(env.LAUNCHPAD_AUTH_SECRET)`. Decoding it here
    would make every Cloudflare-issued cookie fail on Python, and only there.
    """
    if isinstance(secret, (bytes, bytearray)):
        return bytes(secret)
    return str(secret).encode('utf-8')


def _sign(secret, text):
    return hmac.new(_secret_bytes(secret), text.encode('utf-8'), hashlib.sha256).digest()


def new_secret():
    """A fresh LAUNCHPAD_AUTH_SECRET: 32 random bytes, base64url."""
    return b64u_enc(secrets.token_bytes(32))


def read_epoch(env_value):
    """LAUNCHPAD_AUTH_EPOCH as an integer, and the one rule for every epoch.

    Unset or blank means the variable was never set, which is DEFAULT_EPOCH. A
    real 0 is a real epoch and survives, because `0 or DEFAULT_EPOCH` is the
    mistake this function exists to make unspellable.

    Anything else raises, so the caller answers 503 auth-not-configured rather
    than starting. A silently-wrong epoch is worse than a loud refusal: it
    invalidates every cookie on the host that misread it and none of the others,
    which presents as "auth is broken for some people" rather than as a typo in
    one environment variable.
    """
    if env_value is None:
        return DEFAULT_EPOCH
    # bool is an int in Python and True would arrive as epoch 1 by accident.
    if isinstance(env_value, bool):
        raise ValueError('LAUNCHPAD_AUTH_EPOCH is not an integer: %r' % (env_value,))
    if isinstance(env_value, int):
        return env_value
    # JavaScript cannot tell 1.0 from 1, so refusing it here would reject an
    # epoch the twin accepts. A fractional one is a mistake in either runtime.
    if isinstance(env_value, float):
        if not env_value.is_integer():
            raise ValueError('LAUNCHPAD_AUTH_EPOCH is not an integer: %r' % (env_value,))
        return int(env_value)

    text = str(env_value).strip()
    if text == '':
        return DEFAULT_EPOCH
    if not _INTEGER_TEXT.match(text):
        raise ValueError('LAUNCHPAD_AUTH_EPOCH is not an integer: %r' % (env_value,))
    return int(text)


def user_key(secret, pw_string):
    """The token's `k` claim — per-user revocation without a session store.

    Changing someone's password changes their stored string, which changes `k`,
    which retires their sessions and nobody else's.
    """
    digest = hmac.new(_secret_bytes(secret), str(pw_string).encode('utf-8'), hashlib.sha256)
    return digest.hexdigest()[:USER_KEY_CHARS]


def mint_token(secret, uid, pw_string, epoch, now, ttl=DEFAULT_TTL):
    """lp1.<payload>.<sig>, where sig covers the literal "lp1.<payload>".

    Sorted keys and no spaces, so json.dumps here and JSON.stringify there
    produce the same bytes for the same claims. No role, name or capability
    travels in the token: those are looked up per request, so a demotion lands on
    the next request rather than in twelve hours.

    `epoch` goes through read_epoch rather than int() so that a caller who never
    set LAUNCHPAD_AUTH_EPOCH mints under the same default this file verifies
    against, and so that a typo in it raises here instead of minting cookies
    nobody can use.
    """
    now = int(now)
    claims = {
        'u': uid,
        'k': user_key(secret, pw_string),
        'e': read_epoch(epoch),
        'iat': now,
        'exp': now + int(ttl),
    }
    body = json.dumps(claims, separators=(',', ':'), sort_keys=True).encode('utf-8')
    signed = TOKEN_PREFIX + '.' + b64u_enc(body)
    return signed + '.' + b64u_enc(_sign(secret, signed))


def _int_claim(claims, name):
    """A claim that must be a JSON number, so "1" cannot pass for 1."""
    value = claims.get(name)
    if isinstance(value, bool) or not isinstance(value, int):
        return None
    return value


def _check_token(secret, token, users_by_uid, epoch, now):
    """The decisions verify_token makes, in the order it makes them."""
    if not isinstance(token, str) or not token.startswith(TOKEN_PREFIX + '.'):
        return None

    cut = token.rindex('.')
    if cut < len(TOKEN_PREFIX) + 1:
        return None

    # Sign the bytes that arrived, never a re-serialisation of the parsed
    # claims: Python's json.dumps and JavaScript's JSON.stringify disagree on
    # spacing, and a token minted on one host has to verify on the other.
    signed = token[:cut]
    try:
        signature = b64u_dec(token[cut + 1:])
    except (ValueError, TypeError):
        return None
    if not hmac.compare_digest(signature, _sign(secret, signed)):
        return None

    try:
        claims = json.loads(b64u_dec(signed[len(TOKEN_PREFIX) + 1:]))
    except (ValueError, TypeError):
        return None
    if not isinstance(claims, dict):
        return None

    exp = _int_claim(claims, 'exp')
    if exp is None or exp <= int(now):
        return None

    if _int_claim(claims, 'e') != read_epoch(epoch):
        return None

    uid = claims.get('u')
    record = users_by_uid.get(uid) if isinstance(users_by_uid, dict) else None
    if not isinstance(record, dict) or not record.get('pw'):
        return None
    # The user list is also keyed by email so login can accept either; a token
    # must still name the uid, or the session would carry an email as its uid.
    if record.get('u') != uid:
        return None

    # Both sides as UTF-8 bytes, which is what the JavaScript twin compares:
    # compare_digest refuses two str arguments the moment one holds a character
    # above U+007F, and `k` is attacker-supplied, so a forged token carrying an
    # accented letter would raise instead of being refused.
    claimed_key = str(claims.get('k') or '').encode('utf-8')
    if not hmac.compare_digest(claimed_key, user_key(secret, record['pw']).encode('utf-8')):
        return None

    return claims


def verify_token(secret, token, users_by_uid, epoch, now):
    """The verified claims, or None. Never raises, whatever arrives.

    Every rejection returns the same None on purpose: the caller answers one
    401 {"error":"no-session"} and learns nothing from which check failed.

    The catch is the twin of verifyToken's, and it is load-bearing rather than
    defensive: `now` and `epoch` reach int() and read_epoch(), so a blank
    LAUNCHPAD_AUTH_EPOCH used to make GET /api/auth/session a 500. Per §6.2 any
    answer that is not a 200 or a 401 renders the configuration-error card, so
    one unset optional variable stopped the client offering a login page at all.
    """
    try:
        return _check_token(secret, token, users_by_uid, epoch, now)
    except Exception:
        return None


# ------------------------------------------------------------------- user list

def parse_users(json_text):
    """LAUNCHPAD_USERS -> {uid: record}, with each email as a second key.

    Raises ValueError on anything unparseable so the caller answers 503
    auth-not-configured. Failing to start is the right outcome: an empty user
    list would look like a working site that nobody can sign in to.
    """
    records = json.loads(json_text) if isinstance(json_text, str) else json_text
    if not isinstance(records, list):
        raise ValueError('LAUNCHPAD_USERS is not a JSON array')

    users = {}
    for record in records:
        if not isinstance(record, dict) or not record.get('u'):
            continue
        users[record['u']] = record
        email = str(record.get('email') or '').strip().lower()
        if email:
            users[email] = record
    return users


# ---------------------------------------------------------------- capabilities

def capability_tables():
    """(roles, capabilities) from the file the JavaScript side also reads."""
    global _tables
    if _tables is None:
        with open(CAPABILITIES_FILE, 'r', encoding='utf-8') as fh:
            table = json.load(fh)
        _tables = (list(table['roles']), list(table['capabilities']))
    return _tables


def resolve_caps(role, capabilities, roles, overrides=None):
    """Every capability resolved to a boolean for one role name.

    An unknown or empty role resolves everything to false. It must never fall
    back to the first column: the old client did exactly that, so an identity
    nobody recognised arrived as Admin.
    """
    overrides = overrides if isinstance(overrides, dict) else {}
    index = roles.index(role) if role in roles else -1

    caps = {}
    for cap in capabilities:
        key = cap['key']
        if index < 0:
            caps[key] = False
            continue

        value = bool(cap['seed'][index])
        override = overrides.get(key + ':' + str(index))
        # Only booleans count. PUT /api/policy rejects anything else, so a
        # non-boolean in the store is corruption and the seed should win.
        if isinstance(override, bool):
            value = override
        # A locked capability cannot be taken from the first column, whatever
        # the policy says. There is no console recovery path on either host.
        if cap.get('locked') and index == 0:
            value = True
        caps[key] = value
    return caps


# --------------------------------------------------------------- session body

def session_for(user, caps, exp, policy_rev=0):
    """The body every authenticated endpoint returns (§4).

    No password hash and no seed row leaves here — `caps` is already resolved,
    so the browser never sees the matrix it is not allowed to edit.
    """
    return {
        'uid': user.get('u'),
        'name': user.get('name') or '',
        'role': user.get('role') or '',
        'teamId': user.get('teamId') or None,
        'email': user.get('email') or '',
        'caps': caps,
        'policyRev': int(policy_rev),
        'exp': int(exp),
    }


def now_seconds():
    """One clock for every caller, truncated the way the claims are."""
    return int(time.time())
