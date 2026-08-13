#!/usr/bin/env python3
"""Launch Pad — run authlib.py against tests/auth-vectors.json.

    python3 scripts/authcheck.py
    python3 scripts/authcheck.py --verify-token "lp1.…"

Python standard library only; nothing to install.

The vectors are fixed: a fixed secret, a fixed user list, fixed tokens and a
fixed clock. Nothing here reads the environment or opens a socket, so a failure
is a change in authlib.py and never a change in the machine it ran on.
`scripts/predeploy.sh` runs this and aborts on a non-zero exit.

`--verify-token` is the other half, and the reason preflight can check both
implementations against each other without node on the machine: the deployed
JavaScript mints a cookie, and the Python twin has to accept it. A token that
verifies here and there means the two agree about the bytes, the secret and the
user list all at once.
"""

import argparse
import hmac
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import authlib  # noqa: E402  the reference implementation at the repo root

VECTORS_FILE = os.path.join(ROOT, 'tests', 'auth-vectors.json')


class Results:
    """Pass/fail as each case runs, so a failure prints beside its own name
    rather than as a count at the end."""

    def __init__(self):
        self.total = 0
        self.failed = 0

    def record(self, ok, name, detail=''):
        self.total += 1
        if not ok:
            self.failed += 1
        print('%-5s %-22s %s' % ('ok' if ok else 'FAIL', name, detail))
        return ok


def load_vectors():
    with open(VECTORS_FILE, 'r', encoding='utf-8') as fh:
        return json.load(fh)


# ---------------------------------------------------------------- the vectors

def check_users(vectors, results):
    """The user list parses, and every uid resolves to itself."""
    try:
        users = authlib.parse_users(json.dumps(vectors['users']))
    except ValueError as exc:
        results.record(False, 'users', 'did not parse: %s' % exc)
        return {}

    uids = [record['u'] for record in vectors['users']]
    resolved = all(users.get(uid, {}).get('u') == uid for uid in uids)
    if resolved:
        detail = '%d records, %d lookup keys' % (len(vectors['users']), len(users))
    else:
        detail = 'a uid does not resolve to its own record'
    results.record(resolved, 'users', detail)
    return users


def check_pbkdf2(vectors, results):
    for index, case in enumerate(vectors.get('pbkdf2') or [], 1):
        got = authlib.pbkdf2(case['password'], authlib.b64u_dec(case['salt_b64u']), case['iters'])
        want = authlib.b64u_dec(case['expect_b64u'])
        ok = got == want
        results.record(ok, 'pbkdf2/%d' % index,
                       '%d iterations' % case['iters'] if ok
                       else 'got %s, expected %s' % (authlib.b64u_enc(got), case['expect_b64u']))


def check_passwords(vectors, results):
    for index, case in enumerate(vectors.get('passwords') or [], 1):
        got = authlib.verify_password({'pw': case['stored']}, case['password'])
        ok = got == case['valid']
        if ok:
            detail = 'accepted' if case['valid'] else 'rejected'
        else:
            detail = 'expected %s, got %s' % (case['valid'], got)
        results.record(ok, 'password/%d' % index, detail)


def check_mint(vectors, results):
    """Re-mint the valid vector and require the same bytes.

    This is the one check that pins the serialisation — sorted keys, no spaces —
    rather than only the verification. A token has to be minted on one host and
    verified on another, and JSON.stringify and json.dumps do not agree about
    spacing unless both sides are pinned.
    """
    valid = next((case for case in vectors.get('tokens') or []
                  if case['name'] == 'valid'), None)
    if not valid:
        return

    claims = json.loads(authlib.b64u_dec(valid['token'].split('.')[1]))
    users = {record['u']: record for record in vectors['users']}
    record = users.get(claims['u'])
    if not record:
        results.record(False, 'mint/valid', 'the valid vector names an unknown user')
        return

    got = authlib.mint_token(vectors['secret'], claims['u'], record['pw'],
                             claims['e'], claims['iat'], claims['exp'] - claims['iat'])
    ok = got == valid['token']
    results.record(ok, 'mint/valid',
                   'byte-identical to the vector' if ok else 'minted %s' % got)


def case_epoch(case, vectors):
    """The epoch a token case runs under.

    A case may pin its own, including the null and the '' that stand for an
    unset LAUNCHPAD_AUTH_EPOCH, which is how the default itself gets tested.
    tests/parity.html reads the same field, so both implementations answer the
    same question about the same case.
    """
    return case['epoch'] if 'epoch' in case else vectors.get('epoch', authlib.DEFAULT_EPOCH)


def check_tokens(vectors, results, users):
    for case in vectors.get('tokens') or []:
        epoch = case_epoch(case, vectors)
        claims = authlib.verify_token(vectors['secret'], case['token'], users, epoch, case['now'])
        want = case['expect']

        if want is None:
            ok = claims is None
            results.record(ok, 'token/%s' % case['name'],
                           'rejected' if ok else 'accepted %s' % json.dumps(claims))
            continue

        if claims is None:
            results.record(False, 'token/%s' % case['name'],
                           'rejected; %s' % explain_rejection(
                               vectors['secret'], case['token'], users, epoch, case['now']))
            continue

        wrong = {key: claims.get(key) for key, value in want.items() if claims.get(key) != value}
        results.record(not wrong, 'token/%s' % case['name'],
                       ' '.join('%s=%s' % (k, v) for k, v in want.items()) if not wrong
                       else 'expected %s, got %s' % (json.dumps(want), json.dumps(wrong)))


def forge_token(secret, claims):
    """A token signed with the real secret but carrying claims nobody would mint.

    Signed properly on purpose: an unsigned one is thrown out three lines into
    verify_token and would never reach the check being exercised. authlib's own
    signing, private name and all, rather than a second copy of it here.
    """
    body = json.dumps(claims, separators=(',', ':'), sort_keys=True).encode('utf-8')
    signed = authlib.TOKEN_PREFIX + '.' + authlib.b64u_enc(body)
    return signed + '.' + authlib.b64u_enc(authlib._sign(secret, signed))


def check_never_raises(vectors, results, users):
    """verify_token promises in its own docstring that it never raises.

    Every case here used to be an exception rather than a refusal, and on
    server.py that is an uncaught 500 on GET /api/auth/session. Per §6.2 the
    client renders a configuration-error card for anything that is not a 200 or
    a 401, so a blank optional variable stopped it offering a login page at all.
    A signed-out person needs to be sent to sign in, not told the site is broken.
    """
    valid = next((case for case in vectors.get('tokens') or []
                  if case['name'] == 'valid'), None)
    if not valid:
        return

    secret, token, now = vectors['secret'], valid['token'], valid['now']
    claims = json.loads(authlib.b64u_dec(token.split('.')[1]))

    # compare_digest refuses two str arguments once one holds a character above
    # U+007F, and `k` is whatever the token says it is.
    accented = forge_token(secret, dict(claims, k='ééééééé'))

    # (name, call, whether a session should come back)
    cases = [
        ('blank-epoch', lambda: authlib.verify_token(secret, token, users, '', now), True),
        ('none-epoch', lambda: authlib.verify_token(secret, token, users, None, now), True),
        ('text-epoch', lambda: authlib.verify_token(secret, token, users, 'two', now), False),
        ('blank-now', lambda: authlib.verify_token(secret, token, users, 1, ''), False),
        ('accented-k', lambda: authlib.verify_token(secret, accented, users, 1, now), False),
    ]

    for name, run, want in cases:
        try:
            got = run()
        except Exception as exc:
            results.record(False, 'never-raises/%s' % name,
                           'raised %s: %s' % (type(exc).__name__, exc))
            continue
        ok = (got is not None) == want
        results.record(ok, 'never-raises/%s' % name,
                       ('accepted' if got is not None else 'refused') +
                       ('' if ok else ', expected the opposite'))


def check_caps(vectors, results):
    roles, capabilities = authlib.capability_tables()
    for index, case in enumerate(vectors.get('caps') or [], 1):
        got = authlib.resolve_caps(case['role'], capabilities, roles, case.get('overrides'))
        want = case['expect']
        wrong = sorted(key for key in want if got.get(key) != want[key])
        unmatched = sorted(set(got) ^ set(want))
        ok = not wrong and not unmatched
        if ok:
            detail = case['role'] or '(no role)'
            if case.get('overrides'):
                detail += ' with ' + json.dumps(case['overrides'])
        else:
            detail = 'wrong: %s; in one table only: %s' % (
                ', '.join(wrong) or 'none', ', '.join(unmatched) or 'none')
        results.record(ok, 'caps/%d' % index, detail)


def run_vectors():
    vectors = load_vectors()
    results = Results()
    print('authcheck %s' % os.path.relpath(VECTORS_FILE, ROOT))
    print('')

    users = check_users(vectors, results)
    check_pbkdf2(vectors, results)
    check_passwords(vectors, results)
    check_mint(vectors, results)
    check_tokens(vectors, results, users)
    check_never_raises(vectors, results, users)
    check_caps(vectors, results)

    print('')
    if results.failed:
        print('%d checks, %d failed' % (results.total, results.failed))
        return 1
    print('%d checks, all passed' % results.total)
    return 0


# ----------------------------------------------------------- --verify-token

def explain_rejection(secret, token, users, epoch, now):
    """Why authlib refused a token, in the order it decides.

    authlib.verify_token returns the same None for every rejection on purpose,
    so an endpoint cannot leak which check failed. This walks the same checks to
    name the first one, which is safe here and nowhere else: it runs on an
    operator's terminal, against a token they already hold, from a script no
    host serves. authlib stays the authority — this only explains a refusal it
    has already made.
    """
    try:
        epoch = authlib.read_epoch(epoch)
    except ValueError as exc:
        return str(exc)

    if not isinstance(token, str) or not token.startswith(authlib.TOKEN_PREFIX + '.'):
        return 'not an %s token' % authlib.TOKEN_PREFIX

    cut = token.rindex('.')
    if cut < len(authlib.TOKEN_PREFIX) + 1:
        return 'no signature section'

    signed = token[:cut]
    try:
        signature = authlib.b64u_dec(token[cut + 1:])
    except (ValueError, TypeError):
        return 'the signature is not base64url'
    # authlib's own signing, private name and all, rather than a second copy of
    # it here: a diagnostic that drifts from the thing it explains is worse than
    # reaching across the underscore.
    if not hmac.compare_digest(signature, authlib._sign(secret, signed)):
        return 'signature does not match LAUNCHPAD_AUTH_SECRET — wrong secret, or altered'

    try:
        claims = json.loads(authlib.b64u_dec(signed[len(authlib.TOKEN_PREFIX) + 1:]))
    except (ValueError, TypeError):
        return 'the payload is not JSON'
    if not isinstance(claims, dict):
        return 'the payload is not an object'

    exp = claims.get('exp')
    if not isinstance(exp, int) or isinstance(exp, bool):
        return 'no numeric exp claim'
    if exp <= int(now):
        return 'expired %s (at %s)' % (since(int(now) - exp), stamp(exp))

    if claims.get('e') != epoch:
        return 'minted under epoch %r, this deployment is on %r' % (claims.get('e'), epoch)

    uid = claims.get('u')
    record = users.get(uid) if isinstance(users, dict) else None
    if not isinstance(record, dict) or not record.get('pw'):
        return 'LAUNCHPAD_USERS has no account for %r' % uid
    if record.get('u') != uid:
        return '%r is an email, and a token has to name the uid' % uid

    if claims.get('k') != authlib.user_key(secret, record['pw']):
        return "the password for %r has changed since this token was minted" % uid

    return 'authlib rejected it but every check here passed — the two have drifted'


def stamp(seconds):
    return time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(seconds))


def gap(seconds):
    """A rough duration, for a line a person reads once."""
    if seconds < 120:
        return '%ds' % seconds
    if seconds < 7200:
        return '%dm' % (seconds // 60)
    return '%dh' % (seconds // 3600)


def since(seconds):
    return gap(seconds) + ' ago'


def verify_token(token):
    """Verify against the environment, the way a host would."""
    secret = os.environ.get('LAUNCHPAD_AUTH_SECRET') or ''
    users_json = os.environ.get('LAUNCHPAD_USERS') or ''

    # The host adapters read it exactly this way. An epoch nobody can parse is
    # the 503 a deployment answers, not a rejected token, so it is reported as
    # configuration rather than as a verdict on the cookie.
    try:
        epoch = authlib.read_epoch(os.environ.get('LAUNCHPAD_AUTH_EPOCH'))
    except ValueError as exc:
        sys.stderr.write('authcheck: %s\n' % exc)
        return 2

    if not secret or not users_json:
        # The same 503 the endpoints answer: missing configuration is not a
        # rejected token, and reporting it as one sends you hunting the wrong bug.
        sys.stderr.write('authcheck: LAUNCHPAD_AUTH_SECRET and LAUNCHPAD_USERS must both be '
                         'in the environment. Try: eval "$(python3 scripts/authtool.py env)"\n')
        return 2

    try:
        users = authlib.parse_users(users_json)
    except ValueError as exc:
        sys.stderr.write('authcheck: LAUNCHPAD_USERS did not parse (%s)\n' % exc)
        return 2

    now = authlib.now_seconds()
    claims = authlib.verify_token(secret, token.strip(), users, epoch, now)
    if claims is None:
        print('rejected: %s' % explain_rejection(secret, token.strip(), users, epoch, now))
        return 1

    record = users[claims['u']]
    roles, capabilities = authlib.capability_tables()
    caps = authlib.resolve_caps(record.get('role') or '', capabilities, roles)
    # policyRev is 0 because the overrides live in the store, and this script
    # deliberately touches nothing but the token and the two variables.
    session = authlib.session_for(record, caps, claims['exp'])

    print('accepted')
    print(json.dumps(session, indent=2, sort_keys=True))
    print('')
    print('issued  %s' % stamp(claims['iat']))
    print('expires %s (%s left)' % (stamp(claims['exp']), since(claims['exp'] - now).replace(' ago', '')))
    if now - claims['iat'] > authlib.DEFAULT_TTL // 2:
        print('past half-life: GET /api/auth/session would re-mint this cookie')
    return 0


def main(argv):
    parser = argparse.ArgumentParser(
        prog='authcheck.py',
        description='Run authlib.py against the fixed vectors, or verify one token.')
    parser.add_argument('--verify-token', metavar='TOKEN', default=None,
                        help='verify a token against LAUNCHPAD_AUTH_SECRET and '
                             'LAUNCHPAD_USERS from the environment')
    args = parser.parse_args(argv)

    if args.verify_token:
        return verify_token(args.verify_token)
    return run_vectors()


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
