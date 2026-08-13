#!/usr/bin/env python3
"""Launch Pad — create and maintain the accounts that LAUNCHPAD_USERS carries.

    python3 scripts/authtool.py init
    python3 scripts/authtool.py adduser ahmed Ahmed SEO seo ahmed@skyhighdesigns.com
    python3 scripts/authtool.py passwd ahmed
    python3 scripts/authtool.py remove ahmed
    python3 scripts/authtool.py rotate-secret
    python3 scripts/authtool.py env
    python3 scripts/authtool.py check

Python standard library only; nothing to install.

There is no web version of any of this and no self-registration. On a static
host such an endpoint is reachable by the entire internet and the window in
which it is open is the vulnerability, so whoever holds deploy access creates
accounts — the same trust boundary that already holds the OpenRouter key
(specification §3.2).

Accounts live in `.launchpad.auth` (mode 0600, gitignored) so `./serve.sh`
works immediately. The two hosts read the same two values from their own
environment, so nothing done here is real until LAUNCHPAD_USERS is set on both
and redeployed. `env` prints the lines for that, `check` proves the list still
matches the roster.
"""

import argparse
import json
import os
import re
import secrets
import shlex
import string
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import authlib  # noqa: E402  the reference implementation at the repo root

DEFAULT_AUTH_FILE = os.path.join(ROOT, '.launchpad.auth')
WORK_FILE = os.path.join(ROOT, 'src', 'shared', 'work.js')

SECRET_VAR = 'LAUNCHPAD_AUTH_SECRET'
USERS_VAR = 'LAUNCHPAD_USERS'

# 20 characters from 62 is about 119 bits. There is deliberately no flag to
# supply your own, and that pairing is the whole security argument: the stored
# hash runs 12,000 PBKDF2 iterations (~5 ms) because a Cloudflare Workers free
# invocation gets ~10 ms of CPU, and 12,000 is only enough cost when what it
# protects is machine entropy rather than something a person can remember. A
# hand-typed password here would silently turn a leaked LAUNCHPAD_USERS into a
# crackable one. Adding a chosen-password field means raising
# authlib.DEFAULT_ITERS to 600,000 and moving to Workers Paid in one commit.
PASSWORD_ALPHABET = string.ascii_letters + string.digits
PASSWORD_LENGTH = 20

# ROSTER carries display names and team ids, not sign-in identities: §6.9 of the
# specification adds `uid` and `email` to it. Until that lands the mapping lives
# here, and roster_accounts() prefers whatever work.js supplies, so this table
# stops being consulted the moment those fields appear rather than going
# quietly stale behind them.
ACCOUNT_SEED = {
    'Abdul Ahad': ('ahad', 'abdulahad@skyhighdesigns.com'),
    'Hamza': ('hamza', 'hamza@skyhighdesigns.com'),
    'Ahmed': ('ahmed', 'ahmed@skyhighdesigns.com'),
    'Taha': ('taha', 'taha@skyhighdesigns.com'),
    'Umaid': ('umaid', 'umaid@skyhighdesigns.com'),
    'Mohib': ('mohib', 'mohib@skyhighdesigns.com'),
}

# ROSTER's `role` is a label for people to read. An account stores the matrix
# column name from functions/_lib/capabilities.json, because that is what
# resolves to capabilities; a role that is not a column resolves to nothing.
MATRIX_ROLE = {
    'Project manager': 'Project mgr',
    'Development': 'Developer',
    'Design': 'Designer',
    'Social media': 'Social',
}

# Joe is not on the roster and keeps an empty role on purpose: it is the team
# app's no-role empty state, and with an account it is the server saying he has
# none rather than the client guessing (§3.1).
JOE = {
    'u': 'joe', 'name': 'Joe', 'role': '', 'teamId': None,
    'email': 'joe@skyhighdesigns.com',
}

UID_OK = re.compile(r'^[a-z0-9][a-z0-9_-]{0,31}$')


class Problem(Exception):
    """Something the operator can fix. main() prints it and exits 1."""


# ------------------------------------------------------------------- passwords

def new_password():
    """One generated password. secrets.choice, never random.choice."""
    return ''.join(secrets.choice(PASSWORD_ALPHABET) for _ in range(PASSWORD_LENGTH))


def account_with_password(account):
    """(record, password). The password exists only in the return value — it is
    hashed into the record and never written anywhere."""
    password = new_password()
    record = dict(account)
    record['pw'] = authlib.hash_password(password)
    return record, password


# ------------------------------------------------------------------- the file

def auth_path(args):
    """--file wins, then LAUNCHPAD_AUTH_FILE, then the repo's own file."""
    return os.path.abspath(
        getattr(args, 'file', None) or os.environ.get('LAUNCHPAD_AUTH_FILE') or DEFAULT_AUTH_FILE)


def short(path):
    """Repo-relative inside the repo, absolute outside it, so an overridden
    path never prints as a run of `../`."""
    inside = os.path.relpath(path, ROOT)
    return inside if not inside.startswith('..') else path


def read_auth_file(path):
    """(secret, users) from .launchpad.auth."""
    try:
        with open(path, 'r', encoding='utf-8') as fh:
            saved = json.load(fh)
    except FileNotFoundError:
        raise Problem('%s does not exist. Run: python3 scripts/authtool.py init' % short(path))
    except ValueError as exc:
        raise Problem('%s is not readable JSON (%s)' % (short(path), exc))

    secret = str(saved.get(SECRET_VAR) or '')
    users = saved.get(USERS_VAR)
    if not secret or not isinstance(users, list):
        raise Problem('%s has no %s and %s' % (short(path), SECRET_VAR, USERS_VAR))
    return secret, users


def write_auth_file(path, secret, users):
    """Write the file created private, rather than chmod-ed private afterwards:
    a chmod after the fact leaves a window in which the hashes are readable by
    every account on the machine."""
    body = json.dumps({SECRET_VAR: secret, USERS_VAR: users}, indent=2) + '\n'
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as fh:
        fh.write(body)
    # O_CREAT only sets the mode on a file it creates, so an existing file that
    # was somehow group-readable would stay that way without this.
    os.chmod(path, 0o600)


def users_json(users):
    """The exact string LAUNCHPAD_USERS wants: one line, no spare spaces."""
    return json.dumps(users, separators=(',', ':'))


# ------------------------------------------------------------------ the roster

_ROSTER_BLOCK = re.compile(r'export\s+const\s+ROSTER\s*=\s*\[(.*?)^\];', re.S | re.M)
_ROSTER_ENTRY = re.compile(r'\{([^{}]*)\}')
_ROSTER_FIELD = re.compile(r"""(\w+)\s*:\s*(?:'([^']*)'|"([^"]*)"|(null))""")


def load_roster():
    """ROSTER read out of src/shared/work.js rather than copied into this file,
    which is what lets `check` notice that the team moved and the accounts did
    not. Only the string and null fields are read; nothing else is needed."""
    try:
        with open(WORK_FILE, 'r', encoding='utf-8') as fh:
            source = fh.read()
    except OSError as exc:
        raise Problem('cannot read %s (%s)' % (short(WORK_FILE), exc))

    block = _ROSTER_BLOCK.search(source)
    if not block:
        raise Problem('no `export const ROSTER = [...]` in %s' % short(WORK_FILE))

    people = []
    for entry in _ROSTER_ENTRY.finditer(block.group(1)):
        fields = {}
        for field in _ROSTER_FIELD.finditer(entry.group(1)):
            name, single, double, _null = field.groups()
            fields[name] = single if single is not None else double
        if fields.get('name'):
            people.append(fields)

    if not people:
        raise Problem('ROSTER in %s parsed to nothing' % short(WORK_FILE))
    return people


def roster_accounts():
    """ROSTER as account records, minus the password."""
    roles, _capabilities = authlib.capability_tables()
    accounts = []
    for person in load_roster():
        name = person['name']
        seed_uid, seed_email = ACCOUNT_SEED.get(name, (None, None))
        uid = person.get('uid') or seed_uid
        email = person.get('email') or seed_email
        if not uid or not email:
            raise Problem(
                '%s is on the roster with no uid or email. Add them to ROSTER in %s, '
                'or to ACCOUNT_SEED in this script.' % (name, short(WORK_FILE)))

        label = person.get('role') or ''
        role = MATRIX_ROLE.get(label, label)
        if role and role not in roles:
            raise Problem(
                "%s has role %r, which is not a column in capabilities.json (%s). "
                'Add it to MATRIX_ROLE in this script.' % (name, label, ', '.join(roles)))

        accounts.append({
            'u': uid, 'name': name, 'role': role,
            'teamId': person.get('teamId') or None, 'email': email.lower(),
        })
    return accounts


# ------------------------------------------------------------------ printing

def print_passwords(pairs):
    """The only time a password is ever legible. It is not stored, and there is
    no reset endpoint — `passwd` mints a new one instead."""
    print('')
    print('Passwords, printed once and never stored. Copy them now.')
    print('')
    for uid, name, password in pairs:
        print('  %-8s %-12s %s' % (uid, name, password))
    print('')


def print_host_setup(variables):
    """Where each host keeps the variables that just changed (§3.2).

    Only the ones that changed: re-pasting a 1.2 KB user list after a secret
    rotation is how a half-applied change happens.
    """
    print('Set these on both hosts and redeploy. Until you do, nothing has changed.')
    print('')
    for name, value in variables:
        print(name)
        print('  %s' % value)
    print('')
    print('Cloudflare Pages')
    print('  Settings -> Environment variables -> Production, add %s and tick Encrypt.'
          % ('both' if len(variables) > 1 else 'it'))
    print('Firebase')
    for name, _value in variables:
        print('  firebase functions:secrets:set %s' % name)
    print('')


def print_users_reminder():
    """Every account change is a redeploy. Say so at the point of change rather
    than leaving it in DEPLOY.md."""
    print('%s has changed. Set it on both hosts and redeploy:' % USERS_VAR)
    print('  python3 scripts/authtool.py env')
    print('')


# ----------------------------------------------------------------- validation

def find_user(users, uid):
    for record in users:
        if record.get('u') == uid:
            return record
    return None


def check_new_uid(users, uid):
    if not UID_OK.match(uid):
        raise Problem('uid %r must be lower-case letters, digits, - or _' % uid)
    if find_user(users, uid):
        raise Problem('uid %r already has an account' % uid)


def check_new_email(users, email):
    """The user list is keyed by email as well as uid so login accepts either
    (authlib.parse_users). Two accounts sharing an address would make one of
    them unreachable by email, silently."""
    for record in users:
        if str(record.get('email') or '').lower() == email:
            raise Problem('%s already belongs to %r' % (email, record.get('u')))


def clean_email(email):
    email = str(email).strip().lower()
    if '@' not in email or ' ' in email:
        raise Problem('%r is not an email address' % email)
    return email


def clean_role(role):
    roles, _capabilities = authlib.capability_tables()
    role = '' if role in ('-', '') else role
    if role and role not in roles:
        raise Problem('role %r is not one of: %s (or "" for none)' % (role, ', '.join(roles)))
    return role


# ----------------------------------------------------------------- subcommands

def cmd_init(args):
    path = auth_path(args)
    if os.path.exists(path) and not args.force:
        raise Problem(
            '%s already exists. init mints a new secret and a new password for '
            'everybody, which signs the whole team out. Pass --force to do that '
            'deliberately.' % short(path))

    secret = authlib.new_secret()
    users, passwords = [], []
    for account in roster_accounts() + [dict(JOE)]:
        record, password = account_with_password(account)
        users.append(record)
        passwords.append((record['u'], record['name'], password))

    write_auth_file(path, secret, users)
    print('Wrote %s (mode 0600). ./serve.sh will use it as it stands.' % short(path))
    print_passwords(passwords)
    print_host_setup([(SECRET_VAR, secret), (USERS_VAR, users_json(users))])
    return 0


def cmd_adduser(args):
    path = auth_path(args)
    secret, users = read_auth_file(path)

    uid = args.uid
    email = clean_email(args.email)
    check_new_uid(users, uid)
    check_new_email(users, email)

    record, password = account_with_password({
        'u': uid, 'name': args.name, 'role': clean_role(args.role),
        'teamId': None if args.teamId == '-' else args.teamId, 'email': email,
    })
    users.append(record)
    write_auth_file(path, secret, users)

    print_passwords([(record['u'], record['name'], password)])
    print('record: %s' % json.dumps(record, separators=(',', ':')))
    print('')
    print_users_reminder()
    return 0


def cmd_passwd(args):
    path = auth_path(args)
    secret, users = read_auth_file(path)

    record = find_user(users, args.uid)
    if record is None:
        raise Problem('no account for %r' % args.uid)

    password = new_password()
    record['pw'] = authlib.hash_password(password)
    write_auth_file(path, secret, users)

    print_passwords([(record['u'], record.get('name') or '', password)])
    # The token's `k` claim is derived from the stored password string, so a new
    # password retires this person's sessions and nobody else's — once the hosts
    # have the new list.
    print("This retires %s's existing sessions. Everyone else stays signed in." % record['u'])
    print('')
    print_users_reminder()
    return 0


def cmd_remove(args):
    path = auth_path(args)
    secret, users = read_auth_file(path)

    record = find_user(users, args.uid)
    if record is None:
        raise Problem('no account for %r' % args.uid)

    users = [u for u in users if u.get('u') != args.uid]
    write_auth_file(path, secret, users)

    print('Removed %s (%s). %d accounts left.' % (
        record['u'], record.get('email') or 'no email', len(users)))
    print('')
    print_users_reminder()
    print('Then, for a leaver: rotate OPENROUTER_API_KEY if they ever had it, and')
    print('run ./scripts/preflight.sh https://site to confirm their cookie is 401.')
    return 0


def cmd_rotate_secret(args):
    path = auth_path(args)
    _old, users = read_auth_file(path)

    secret = authlib.new_secret()
    write_auth_file(path, secret, users)

    print('New %s written to %s.' % (SECRET_VAR, short(path)))
    print('')
    # Signatures and the `k` claim are both keyed by the secret; stored password
    # hashes are not, so nobody needs a new password.
    print('Every session on every host dies the moment a host has this value.')
    print('Nobody needs a new password — only the cookies stop verifying.')
    print('Set it on both hosts in the same sitting: while they disagree, a cookie')
    print('minted by one is rejected by the other.')
    print('')
    print_host_setup([(SECRET_VAR, secret)])
    return 0


def cmd_env(args):
    """Only the two lines, nothing else on stdout, so this works:

        eval "$(python3 scripts/authtool.py env)"
    """
    secret, users = read_auth_file(auth_path(args))
    print('export %s=%s' % (SECRET_VAR, shlex.quote(secret)))
    print('export %s=%s' % (USERS_VAR, shlex.quote(users_json(users))))
    return 0


def cmd_check(args):
    """Every roster person has an account, and every account is a roster person
    or Joe. Both directions matter: a missing account is somebody who cannot
    sign in, a stray one is somebody who still can."""
    path = auth_path(args)
    secret, users = read_auth_file(path)
    expected = roster_accounts()
    problems = []

    try:
        if len(authlib.b64u_dec(secret)) != 32:
            problems.append('%s does not decode to 32 bytes' % SECRET_VAR)
    except (ValueError, TypeError):
        problems.append('%s is not base64url' % SECRET_VAR)

    by_uid = {}
    for record in users:
        uid = record.get('u')
        if not uid:
            problems.append('an account has no uid: %s' % json.dumps(record))
        elif uid in by_uid:
            problems.append('two accounts share the uid %r' % uid)
        else:
            by_uid[uid] = record

    seen_emails = {}
    for uid, record in by_uid.items():
        email = str(record.get('email') or '').lower()
        if email in seen_emails:
            problems.append('%s and %s share the address %s' % (seen_emails[email], uid, email))
        seen_emails[email] = uid
        if not str(record.get('pw') or '').startswith('pbkdf2$sha256$'):
            problems.append('%s has no usable password hash' % uid)

    print('accounts in %s' % short(path))
    for account in expected:
        uid = account['u']
        record = by_uid.get(uid)
        if record is None:
            problems.append('%s (%s) is on the roster with no account' % (uid, account['name']))
            print('  FAIL %-8s no account' % uid)
            continue

        drift = [field for field in ('name', 'role', 'teamId')
                 if record.get(field) != account[field]]
        if drift:
            detail = ', '.join(
                '%s is %r, roster says %r' % (f, record.get(f), account[f]) for f in drift)
            problems.append('%s: %s' % (uid, detail))
            print('  FAIL %-8s %s' % (uid, detail))
        else:
            print('  ok   %-8s %-12s %-12s %s' % (
                uid, account['name'], account['role'] or '(no role)', account['email']))

    known = {account['u'] for account in expected} | {JOE['u']}
    for uid, record in by_uid.items():
        if uid in known:
            if uid == JOE['u']:
                print('  ok   %-8s %-12s %-12s %s' % (
                    uid, record.get('name') or '', record.get('role') or '(no role)',
                    record.get('email') or ''))
            continue
        problems.append('%s has an account but is not on the roster' % uid)
        print('  FAIL %-8s not on the roster' % uid)

    print('')
    if problems:
        print('%d problem%s:' % (len(problems), '' if len(problems) == 1 else 's'))
        for problem in problems:
            print('  %s' % problem)
        return 1

    print('%d accounts, %d roster people, all accounted for.' % (len(users), len(expected)))
    return 0


# ------------------------------------------------------------------------ cli

def build_parser():
    # SUPPRESS, not None: a subparser writes its own defaults over the values
    # already in the namespace, so a plain default here would throw away a
    # --file given before the subcommand. Unset means unset, and either position
    # works.
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument('--file', metavar='PATH', default=argparse.SUPPRESS,
                        help='which .launchpad.auth to work on '
                             '(default $LAUNCHPAD_AUTH_FILE, then the repo root)')

    parser = argparse.ArgumentParser(
        prog='authtool.py', parents=[common],
        description='Create and maintain the Launch Pad accounts.')
    subs = parser.add_subparsers(dest='command')

    init = subs.add_parser('init', parents=[common],
                           help='generate the secret and an account for everybody')
    init.add_argument('--force', action='store_true',
                      help='overwrite an existing file, signing the whole team out')
    init.set_defaults(run=cmd_init)

    adduser = subs.add_parser('adduser', parents=[common], help='add one account')
    adduser.add_argument('uid')
    adduser.add_argument('name')
    adduser.add_argument('role', help='a capabilities.json column name, or "" for none')
    adduser.add_argument('teamId', metavar='teamId|-', help='- when they have no team queue')
    adduser.add_argument('email')
    adduser.set_defaults(run=cmd_adduser)

    passwd = subs.add_parser('passwd', parents=[common],
                             help="mint a new password for one account")
    passwd.add_argument('uid')
    passwd.set_defaults(run=cmd_passwd)

    remove = subs.add_parser('remove', parents=[common], help='delete one account')
    remove.add_argument('uid')
    remove.set_defaults(run=cmd_remove)

    rotate = subs.add_parser('rotate-secret', parents=[common],
                             help='new signing secret; signs everybody out')
    rotate.set_defaults(run=cmd_rotate_secret)

    env = subs.add_parser('env', parents=[common],
                          help='the two export lines for the current file')
    env.set_defaults(run=cmd_env)

    check = subs.add_parser('check', parents=[common],
                            help='the accounts and the roster still agree')
    check.set_defaults(run=cmd_check)

    return parser


def main(argv):
    parser = build_parser()
    args = parser.parse_args(argv)
    if not getattr(args, 'run', None):
        parser.print_help()
        return 2
    try:
        return args.run(args)
    except Problem as exc:
        sys.stderr.write('authtool: %s\n' % exc)
        return 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
