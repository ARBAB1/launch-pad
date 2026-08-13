#!/usr/bin/env python3
"""Launch Pad — static files, the shared record, and the sign-in that guards it.

Python standard library only; nothing to install.

    ./serve.sh              # http://localhost:8000

Why this exists: until now both apps kept the shared record in localStorage, so
it lived in one browser on one machine. This puts it in a file that every
browser talks to, which is what makes two people see the same book of business —
and, since everybody reaches the same record, what makes a sign-in necessary.

The API, and the whole of it:

    POST /api/auth/login         <- {user, password}   -> 200 + Set-Cookie
    POST /api/auth/logout                              -> 204 + expired cookie
    GET  /api/auth/session                             -> 200 the session body
    GET  /api/state                                    -> 200 {rev, state}
    GET  /api/state/watch?rev=n  long-polls until the record changes
    POST /api/state/ops          <- {ops:[...]}        -> 200 {rev, state}
    PUT  /api/state                                    -> 410, removed
    GET  /api/policy                                   -> 200 the matrix
    PUT  /api/policy             <- {rev, overrides}   -> 200 {rev}

`PUT /api/state` took a whole document from the browser, so anyone who could
reach it could rewrite the trail, forge somebody else's completions and delete
every move request. It is gone rather than guarded: /api/state/ops takes
intentions, stamps the actor from the session, and mints ids server-side.

The three hosts run the same scheme from the same primitives — authlib.py here,
functions/_lib/*.mjs there — so a cookie minted by one verifies on the others.
What cannot be shared is the ops reducer: this file cannot import an ES module,
so the eight ops are ported from functions/_lib/ops.mjs below, decision for
decision. Where the two could disagree, ops.mjs is the answer.

Storage is two JSON files (data/shared.json, data/policy.json), written
atomically, and both are mandatory: a store that cannot be trusted answers 503
rather than starting empty, because a client that is told "no store" quietly
keeps its own private copy of the CRM.
"""

import functools
import http.cookies
import http.server
import json
import math
import os
import re
import socketserver
import sys
import threading
import time
import urllib.parse

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, 'scripts'))

import authlib  # noqa: E402  the reference implementation, shared with the hosts

DATA_DIR = os.path.join(ROOT, 'data')
DATA_FILE = os.path.join(DATA_DIR, 'shared.json')
POLICY_FILE = os.path.join(DATA_DIR, 'policy.json')
AUTH_FILE = os.path.join(ROOT, '.launchpad.auth')

# One writer at a time; the state is small and the traffic is tiny.
LOCK = threading.Lock()
# Bumped on every accepted write; long-polling clients wake on it.
CHANGED = threading.Condition(LOCK)
# The matrix has its own file and its own lock: if it lived in the document
# clients write, one bug in the write path would be a privilege escalation
# rather than a data bug.
POLICY_LOCK = threading.Lock()

EMPTY = {
    'version': 1,
    'assignments': {},
    'workLog': [],
    'files': {},
    'moveRequests': [],
    'contact': {},
    'trail': [],
}


def _empty_state():
    """A fresh empty record. Never the module's own dict: the lists and maps in
    it are handed to callers who go on to write to them."""
    return json.loads(json.dumps(EMPTY))


def _js_integer(value):
    """Number.isInteger. JSON's 1.0 is a float here and an integer there, and
    True is an int in Python and never a number in JavaScript."""
    if isinstance(value, bool):
        return False
    if isinstance(value, int):
        return True
    return isinstance(value, float) and math.isfinite(value) and value.is_integer()


def _load():
    """Read the record from disk. Returns (rev, state, problem).

    A missing file is a first run and starts empty. An unreadable one is not:
    it used to start empty too, so the first write replaced a damaged record
    with a blank one and the team lost the book of business rather than an
    afternoon. Now every /api/state* answer is 503 until somebody looks.
    """
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as fh:
            saved = json.load(fh)
        return int(saved.get('rev', 0)), saved.get('state') or _empty_state(), None
    except FileNotFoundError:
        return 0, _empty_state(), None
    except (ValueError, OSError, TypeError) as exc:
        return 0, _empty_state(), '%s is unreadable (%s)' % (os.path.relpath(DATA_FILE, ROOT), exc)


def _save(rev, state):
    """Write atomically, so a crash mid-write cannot truncate the record."""
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = DATA_FILE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as fh:
        json.dump({'rev': rev, 'state': state}, fh, indent=1)
        fh.flush()
        os.fsync(fh.fileno())
    os.replace(tmp, DATA_FILE)


_rev, _state, STORE_ERROR = _load()

WATCH_TIMEOUT = 25  # seconds; under every proxy's idle timeout

# Past this a session is re-minted by GET /api/auth/session, and by nothing
# else. A watch that slid the session would keep a forgotten tab signed in for
# ever, and polling is not use.
HALF_LIFE = authlib.DEFAULT_TTL // 2

# Every login answer waits this long, so a wrong password and an unknown user
# cannot be told apart by a stopwatch any more than by their bodies.
LOGIN_FLOOR = 0.250

# A real hash of a 20-character generated password that was thrown away, so an
# unknown user costs exactly what a wrong password costs rather than
# approximately. The same string as functions/_lib/users.mjs — both hosts must
# burn the same work — and it is regenerated if authlib.DEFAULT_ITERS changes,
# since the number inside it is what verify_password actually spends.
DECOY = ('pbkdf2$sha256$12000$Bd3P9kXC_VAf7oowg3AoAw$'
         'gA6qk_eynB745S3L83kCqTt75M5S1ucUmHP8SWX2ri8')

COOKIE_NAME = '__session'          # Firebase Hosting strips every other name
COOKIE_MAX_AGE = authlib.DEFAULT_TTL
APPS = ('office', 'team', 'login')  # the X-LP-App values §1.5 accepts

# The escape hatch is only ever honoured on loopback, and the check is re-read
# per request rather than at startup.
LOOPBACK = ('127.0.0.1', '::1')

# The largest body any endpoint here accepts. /api/state/ops answers 413 at this
# figure by name; everything else has no business being anywhere near it.
MAX_BODY_BYTES = 64 * 1024

# A login is a uid and a password. Past this it is malformed by any reading, and
# it answers 400 rather than a 413 the login table does not have.
MAX_LOGIN_BYTES = 4096

API_HEADERS = (
    # Firebase Hosting only passes Set-Cookie through on an uncacheable
    # response, so no-store is load-bearing here rather than tidy.
    ('Cache-Control', 'no-store'),
    ('X-Content-Type-Options', 'nosniff'),
    ('Cross-Origin-Resource-Policy', 'same-origin'),
)


# ============================================================== configuration

_config_cache = None


def _read_auth_file():
    """(secret, users) from .launchpad.auth, or (None, None) if it is not there.

    The file's shape is authtool.py's, which is the only thing that writes it:
    {"LAUNCHPAD_AUTH_SECRET": "...", "LAUNCHPAD_USERS": [ ... ]}.
    """
    try:
        with open(AUTH_FILE, 'r', encoding='utf-8') as fh:
            saved = json.load(fh)
    except FileNotFoundError:
        return None, None
    if not isinstance(saved, dict):
        raise ValueError('%s is not a JSON object' % os.path.relpath(AUTH_FILE, ROOT))
    return saved.get('LAUNCHPAD_AUTH_SECRET'), saved.get('LAUNCHPAD_USERS')


def _auth_config():
    """(config, problem). The environment first, then .launchpad.auth.

    Read once and cached, because the two hosts read their environment once as
    well: a value that changed under a running process would mint cookies the
    next request could not verify. `problem` is a sentence for the console; the
    endpoints turn it into 503 auth-not-configured and say nothing else.
    """
    global _config_cache
    if _config_cache is not None:
        return _config_cache

    try:
        secret = os.environ.get('LAUNCHPAD_AUTH_SECRET')
        users_value = os.environ.get('LAUNCHPAD_USERS')
        # Per variable, not all-or-nothing: the secret keys the signature and
        # the user list carries its own hashes, so one from each place is
        # coherent, and `LAUNCHPAD_USERS=… ./serve.sh` is a real thing to do.
        if not secret or not users_value:
            file_secret, file_users = _read_auth_file()
            secret = secret or file_secret
            if not users_value:
                users_value = file_users

        if not secret or users_value is None:
            raise ValueError(
                'no LAUNCHPAD_AUTH_SECRET and LAUNCHPAD_USERS in the environment '
                'or in %s' % os.path.relpath(AUTH_FILE, ROOT))

        users = authlib.parse_users(users_value)
        if not users:
            raise ValueError('LAUNCHPAD_USERS parsed to no accounts')

        config = {
            'secret': secret,
            'users': users,
            # parse_users keys every record by uid and again by email. Which key
            # is which decides what login accepts, so it is worked out once here
            # rather than guessed at the point of use.
            'emails': {key for key, record in users.items() if key != record.get('u')},
            'epoch': authlib.read_epoch(os.environ.get('LAUNCHPAD_AUTH_EPOCH')),
        }
        _config_cache = (config, None)
    except (ValueError, TypeError, OSError) as exc:
        _config_cache = (None, str(exc))
    return _config_cache


def _ensure_auth_file():
    """First start with no accounts anywhere: create them, print them once.

    ./serve.sh stays one command. It runs authtool's own init rather than a
    second copy of it, so the file this writes is the file authtool maintains.
    """
    if os.environ.get('LAUNCHPAD_AUTH_SECRET') and os.environ.get('LAUNCHPAD_USERS'):
        return
    if os.path.exists(AUTH_FILE):
        return

    import authtool  # noqa: E402  scripts/ is on the path

    print('No accounts yet. Creating them (scripts/authtool.py init).')
    print('')
    authtool.main(['init'])


def _find_user(config, typed):
    """The record for whatever was typed into the sign-in field: uid or email.

    The uid must match exactly and the email is matched case-insensitively,
    which is what functions/_lib/users.mjs findUser does with its two maps. A
    plain lower-cased lookup would also sign in "AHAD", and only here.
    """
    if not isinstance(typed, str):
        return None
    wanted = typed.strip()
    if not wanted:
        return None

    record = config['users'].get(wanted)
    if record is not None:
        return record

    lowered = wanted.lower()
    record = config['users'].get(lowered)
    return record if record is not None and lowered in config['emails'] else None


def _principals(config):
    """[{uid, name, role}] — the roster GET /api/policy returns. No emails and
    no hashes: the browser is being told who could hold a capability, not who
    anybody is."""
    seen = []
    known = set()
    for key, record in config['users'].items():
        uid = record.get('u')
        if key != uid or uid in known:
            continue
        known.add(uid)
        seen.append({'uid': uid, 'name': record.get('name') or '', 'role': record.get('role') or ''})
    return seen


def _caps_for(role, overrides):
    roles, capabilities = authlib.capability_tables()
    return authlib.resolve_caps(role, capabilities, roles, overrides)


# ===================================================================== policy

def _load_policy():
    """(policy, problem). Missing is a first run; unreadable is not."""
    try:
        with open(POLICY_FILE, 'r', encoding='utf-8') as fh:
            saved = json.load(fh)
    except FileNotFoundError:
        return _normalise_policy(None), None
    except (ValueError, OSError) as exc:
        return _normalise_policy(None), '%s is unreadable (%s)' % (
            os.path.relpath(POLICY_FILE, ROOT), exc)
    return _normalise_policy(saved), None


def _normalise_policy(raw):
    """Whatever is in the store, made safe to read. The twin of
    normalisePolicy in functions/_lib/policy.mjs."""
    if not isinstance(raw, dict):
        return {'rev': 0, 'overrides': {}, 'updatedBy': '', 'updatedAt': 0}
    overrides = raw.get('overrides')
    return {
        'rev': raw['rev'] if _js_integer(raw.get('rev')) else 0,
        'overrides': dict(overrides) if isinstance(overrides, dict) else {},
        'updatedBy': str(raw.get('updatedBy') or ''),
        'updatedAt': raw['updatedAt'] if _js_integer(raw.get('updatedAt')) else 0,
    }


def _save_policy(policy):
    os.makedirs(DATA_DIR, exist_ok=True)
    tmp = POLICY_FILE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as fh:
        json.dump(policy, fh, indent=1)
        fh.flush()
        os.fsync(fh.fileno())
    os.replace(tmp, POLICY_FILE)


_policy, POLICY_ERROR = _load_policy()


def _policy_now():
    """The matrix as it stands. Read under the lock because a policy write
    replaces the whole document, and a session resolved half way through one
    would carry capabilities from neither version."""
    with POLICY_LOCK:
        return _policy

# §4: the key shape PUT /api/policy accepts. Six roles, so a column past 5
# cannot be addressed.
OVERRIDE_KEY = re.compile(r'^[a-z][A-Za-z]*:[0-5]$')


def _valid_override_key(key):
    """A cell the policy is allowed to talk about: right shape, a capability
    that exists, and a column a role occupies."""
    if not isinstance(key, str) or not OVERRIDE_KEY.match(key):
        return False
    cap_key, column = key.split(':')
    roles, capabilities = authlib.capability_tables()
    return any(cap['key'] == cap_key for cap in capabilities) and int(column) < len(roles)


def _locked_cell(key):
    """The cell resolve_caps forces true whatever the policy says."""
    cap_key, column = key.split(':')
    if column != '0':
        return False
    _roles, capabilities = authlib.capability_tables()
    return any(cap['key'] == cap_key and cap.get('locked') for cap in capabilities)


def _apply_policy_edit(current, edit, session, principals):
    """(policy, error). The twin of applyPolicyEdit in policy.mjs, in the order
    it makes its decisions. `edit.overrides` replaces the stored map rather than
    merging into it — it is a PUT, and the Settings matrix sends every cell it
    knows about."""
    policy = _normalise_policy(current)

    if session['caps'].get('settings') is not True:
        return policy, (403, {'error': 'capability'})

    if not isinstance(edit, dict) or not _js_integer(edit.get('rev')):
        return policy, (400, {'error': 'shape'})
    overrides = edit.get('overrides')
    if not isinstance(overrides, dict):
        return policy, (400, {'error': 'shape'})

    nxt = {}
    for key, value in overrides.items():
        if not _valid_override_key(key) or not isinstance(value, bool):
            return policy, (400, {'error': 'shape'})
        nxt[key] = value

    if int(edit['rev']) != policy['rev']:
        # Somebody else edited the matrix first. Hand back theirs.
        return policy, (409, {'rev': policy['rev'], 'overrides': policy['overrides']})

    # resolve_caps would force these back to true anyway; refusing rather than
    # silently ignoring is what tells the person their edit did not take.
    for key, value in nxt.items():
        if value is False and _locked_cell(key):
            return policy, (403, {'error': 'locked', 'cell': key})

    # The last-admin invariant cannot be answered from the policy alone: it asks
    # whether any real person still holds `settings`, not whether any column
    # does. There is no console recovery path on either host.
    roster = principals or [{'uid': session['uid'], 'role': session['role']}]
    if not any(_caps_for(person.get('role'), nxt).get('settings') is True for person in roster):
        return policy, (403, {'error': 'last-admin'})

    return {
        'rev': policy['rev'] + 1,
        'overrides': nxt,
        'updatedBy': str(session['uid'] or ''),
        'updatedAt': authlib.now_seconds(),
    }, None


# ================================================== the write path (ops.mjs)
#
# A port of functions/_lib/ops.mjs, which is the specification for this section
# and carries the reasoning for every number in it. Nothing here is new policy;
# where a decision could go two ways, it goes the way that file goes, so that a
# request refused locally is refused identically on Cloudflare and on Firebase.

MAX_OPS = 32

MAX_WORK_LOG = 2000
MAX_TRAIL = 2000
MAX_MOVE_REQUESTS = 500
MAX_FILES_PER_KEY = 200

MAX_ASSIGNMENT_KEYS = 2000
MAX_CONTACT_KEYS = 500
MAX_FILE_KEYS = 600

MAX_TEXT = 400
MAX_REASON = 200
MAX_LABEL = 120
MAX_KEY = 64

MAX_JOURNAL_ADDS = 12
MAX_STORE_ADDS = 12

MAX_RECORD_BYTES = 700000

# Insertion order is load-bearing: over_budget names the first store a request
# pushed past its share, and the two reducers must name the same one.
BUDGET = {
    'assignments': 120000,
    'contact': 24000,
    'moveRequests': 40000,
    'files': 160000,
    'trail': 180000,
    'workLog': 165000,
}

MIN_JOURNAL = 200

SETTLEMENTS = ('approved', 'declined')
TRAIL_COLOUR = 'var(--ink-500)'

TEAM_SUBMISSION = {'source': 'team', 'delivered': False, 'verb': 'attached'}
OFFICE_DELIVERY = {'source': 'office', 'delivered': True, 'verb': 'sent'}

# What JavaScript's String.prototype.trim removes: WhiteSpace, LineTerminator
# and the Zs category. Spelled as escapes because these are characters no
# editor shows. Python's own str.strip() is a different set — it takes
# \x1c-\x1f and \x85 and it leaves \ufeff — and a string that trims to 401
# bytes on one host and 400 on the other is a write that succeeds in one
# place and 400s in the other.
JS_SPACE = (
    '\t\n\x0b\x0c\r \xa0\u1680'
    '\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a'
    '\u2028\u2029\u202f\u205f\u3000\ufeff'
)
JS_SPACE_RUN = re.compile('[' + re.escape(JS_SPACE) + ']+')

# `optional` returns this when the field was there and too long, so the handler
# refuses the op rather than storing the fallback: `text(...) || 'No reason
# given'` quietly threw away what the person actually wrote and told them the
# request had gone through.
TOO_LONG = object()

# A completion or a request the record credits to nobody it can name. Never
# equal to a caller's own key, whatever their name or uid is.
UNOWNED = object()


def _trim(value):
    return value.strip(JS_SPACE)


def _text(value, limit):
    """Free text from an op body: trimmed, and None when it is not a string or
    runs past its cap. Every string field in every op comes through here.

    The cap is in BYTES. The stored document costs bytes, the budgets below
    count bytes, and a 400-character string of em-dashes is 1,200 of them —
    three times what every byte figure in this file assumes.
    """
    if not isinstance(value, str):
        return None
    trimmed = _trim(value)
    return None if len(trimmed.encode('utf-8')) > limit else trimmed


def _key(value):
    """A value used as an object key. `__proto__` as a key assigns the prototype
    rather than a property in the other two runtimes, so the three dangerous
    names are not keys in any of them."""
    name = _text(value, MAX_KEY)
    if not name:
        return None
    if name in ('__proto__', 'constructor', 'prototype'):
        return None
    return name


def _optional(value, limit, fallback):
    """A field somebody typed that the op can do without. Absent takes the
    fallback; present but past its cap is TOO_LONG."""
    if not isinstance(value, str):
        return fallback
    trimmed = _text(value, limit)
    if trimmed is None:
        return TOO_LONG
    return trimmed or fallback


def _optional_key(value, fallback):
    """The same, for an optional key: a taskKey too long to store must not
    become None, which would file the attachment against no deliverable."""
    if not isinstance(value, str) or not _trim(value):
        return fallback
    return _key(value) or TOO_LONG


def _has_cap(caps, name):
    return bool(caps) and caps.get(name) is True


def _bad_op(detail):
    return {'detail': detail}


def _too_long(field, limit):
    return _bad_op('%s is at most %d bytes' % (field, limit))


def _needs(cap):
    return {'cap': cap}


def _full(detail):
    """The record has no room for this op. 413 rather than 400: the op is well
    formed, it is the document that cannot take it."""
    return {'full': detail}


def _conflict(detail):
    """The record already holds something this op would have to speak for. 409
    rather than 400: it would be accepted against a different record."""
    return {'conflict': detail}


def _list_add(context, name, cap):
    """One request may only add so many rows to any one list."""
    context['added'][name] += 1
    if context['added'][name] > cap:
        return _full('%s takes at most %d new entries per request' % (name, cap))
    return None


def _journal_add(context, name):
    return _list_add(context, name, MAX_JOURNAL_ADDS)


def _store_add(context, name):
    return _list_add(context, name, MAX_STORE_ADDS)


def _is_open(request):
    """Still waiting on an approver, and therefore not the trimmer's to drop."""
    return isinstance(request, dict) and request.get('state') == 'open'


def _owner_key(row, uid_field, name_field):
    """Who a stored row belongs to, as a comparable key.

    A uid is an identity; a display name is a label two principals can share and
    a user record can leave empty. Rows written before uids were recorded fall
    back to the name, because that is the only ownership those rows carry.
    """
    if not isinstance(row, dict):
        return UNOWNED
    uid = row.get(uid_field)
    if isinstance(uid, str) and uid:
        return 'uid:' + uid
    name = row.get(name_field)
    if isinstance(name, str) and name:
        return 'name:' + name
    return UNOWNED


def _is_callers(owner, context):
    """Is this row the caller's own? An empty name never matches anything."""
    if owner is context['owner'] or owner == context['owner']:
        return True
    return context['ownerByName'] is not None and owner == context['ownerByName']


def _utf16_head(value, units):
    """The first `units` UTF-16 code units, which is what JavaScript's slice
    counts and Python's has no idea about.

    A slice landing inside a surrogate pair keeps the whole pair; JavaScript
    hands back the lone high surrogate, which is not a thing that can be stored.
    Only reachable from a display name beginning with an astral character.
    """
    out = []
    used = 0
    for char in value:
        width = 2 if ord(char) > 0xFFFF else 1
        if used + width > units:
            if used < units:
                out.append(char)
            break
        out.append(char)
        used += width
    return ''.join(out)


def _initials_of(name):
    """Two initials for the trail's avatar, the same shape the client's roster
    carries. A single-word name gives its first two letters."""
    words = [word for word in JS_SPACE_RUN.split(_trim(str(name or ''))) if word]
    if not words:
        return '??'
    if len(words) == 1:
        letters = _utf16_head(words[0], 2)
    else:
        letters = _utf16_head(words[0], 1) + _utf16_head(words[1], 1)
    return letters.upper()


def _clock_stamp(seconds):
    """The clock string the record carries, in UTC. The client used to write
    this in the browser's own timezone; the server has no idea what that is and
    guessing it from a header would be worse than saying so."""
    at = time.gmtime(seconds)
    return '%02d:%02d' % (at.tm_hour, at.tm_min)


def _mint_id(context, prefix):
    context['minted'] += 1
    return '%s-%s-%d-%d' % (prefix, context['uid'], context['rev'], context['minted'])


def _stringify(value):
    """JSON the way the wire counts it: no spaces, no \\u escaping. Python's
    defaults are neither, and every byte budget below is measured against what
    the other two hosts would store."""
    return json.dumps(value, separators=(',', ':'), ensure_ascii=False)


def _json_bytes(value):
    return len(_stringify(value).encode('utf-8'))


def _as_list(value):
    return list(value) if isinstance(value, list) else []


def _as_map(value):
    if isinstance(value, dict):
        return dict(value)
    # A stored list spreads to index keys in JavaScript. Mirrored so that a
    # record no version of either reducer would write is still costed the same.
    if isinstance(value, list):
        return {str(i): item for i, item in enumerate(value)}
    return {}


# ----------------------------------------------------------------- the eight

def _apply_work_toggle(draft, op, context):
    ident = _key(op.get('id'))
    if not ident:
        return _bad_op('work.toggle needs an id of at most %d bytes' % MAX_KEY)
    if not isinstance(op.get('done'), bool):
        return _bad_op('work.toggle needs done as a boolean')

    fresh = ident not in draft['assignments']
    if fresh and len(draft['assignments']) >= MAX_ASSIGNMENT_KEYS:
        return _full('the record already holds %d assignments' % MAX_ASSIGNMENT_KEYS)
    if fresh:
        over = _store_add(context, 'assignments')
        if over:
            return over

    # Answered against context['before'] — the record as it stood when the
    # request arrived — and never against the draft, which earlier ops in this
    # same batch have already written to.
    credited_to = context['before'].get(ident)
    somebody_else = credited_to is not None and not _is_callers(credited_to, context)

    if somebody_else and not _has_cap(context['caps'], 'assign'):
        # Un-ticking a completion the record credits to somebody else takes
        # finished work off a person. This is the one ownership rule the server
        # can enforce, because the completion is the only ownership it knows.
        if not op['done']:
            return _needs('assign')
        # Ticking something already ticked is a no-op in every client, so
        # leaving the stored completion alone costs nothing real and closes the
        # other half: restamping somebody else's work without 'assign'.
        return None

    draft['assignments'][ident] = (
        {'done': True, 'doneBy': context['name'], 'doneUid': context['uid'],
         'doneAt': context['stamp']}
        if op['done'] else {'done': False})
    return None


def _apply_work_log(draft, op, context):
    what = _text(op.get('what'), MAX_TEXT)
    if not what:
        return _bad_op('work.log needs what: text of at most %d bytes' % MAX_TEXT)

    client = _optional(op.get('client'), MAX_LABEL, '')
    if client is TOO_LONG:
        return _too_long('work.log client', MAX_LABEL)

    over = _journal_add(context, 'workLog')
    if over:
        return over

    draft['workLog'].insert(0, {
        'id': _mint_id(context, 'log'),
        'person': context['name'],
        'what': what,
        'client': client,
        'when': 'Just now',
    })
    return None


def _apply_file_write(draft, op, context, route):
    """file.attach and file.send. Same bucket, same row shape, two different
    acts: the team app submits finished work to the office, the office delivers
    a document to a client. Nothing in the body decides which one happened."""
    name = _text(op.get('name'), MAX_LABEL)
    if not name:
        return _bad_op('a file needs name: text of at most %d bytes' % MAX_LABEL)

    kind = _optional(op.get('kind'), MAX_LABEL, 'File')
    if kind is TOO_LONG:
        return _too_long('a file kind', MAX_LABEL)

    note = _optional(op.get('note'), MAX_REASON, '')
    if note is TOO_LONG:
        return _too_long('a file note', MAX_REASON)

    task_name = _optional(op.get('taskName'), MAX_LABEL, '')
    if task_name is TOO_LONG:
        return _too_long('a file taskName', MAX_LABEL)

    task_key = _optional_key(op.get('taskKey'), None)
    if task_key is TOO_LONG:
        return _too_long('a file taskKey', MAX_KEY)

    client_id = _optional_key(op.get('clientId'), 'none')
    if client_id is TOO_LONG:
        return _too_long('a file clientId', MAX_KEY)

    # Months are 1-12. "A positive integer" also accepted 1e300, and the bucket
    # key became "none:1e+300" — a fresh permanent key for every request.
    raw_month = op.get('month')
    month = int(raw_month) if _js_integer(raw_month) and 1 <= raw_month <= 12 else 1
    bucket = '%s:%d' % (client_id, month)

    if bucket not in draft['files'] and len(draft['files']) >= MAX_FILE_KEYS:
        return _full('the record already holds %d file buckets' % MAX_FILE_KEYS)

    over = _store_add(context, 'files')
    if over:
        return over

    rows = draft['files'].get(bucket) or []

    # A bucket at its cap used to drop its oldest row whatever that row was, and
    # both ops write here — so a caller holding only 'complete' could push 200
    # attachments into a client's month and evict the office's delivered rows
    # out of the record entirely. Nothing restores them.
    if len(rows) >= MAX_FILES_PER_KEY:
        spare = sum(1 for f in rows if not (isinstance(f, dict) and f.get('delivered') is True))
        if not route['delivered'] and spare == 0:
            return _full('every file on %s has been sent to the client; '
                         'nothing here can be replaced' % bucket)

    rows.insert(0, {
        'id': _mint_id(context, 'file'),
        'name': name,
        'kind': kind,
        'taskKey': task_key,
        'taskName': task_name,
        'note': note,
        'meta': kind + ' · ' + route['verb'] + ' just now' + (' — ' + note if note else ''),
        'sentBy': context['name'],
        'source': route['source'],
        'delivered': route['delivered'],
        'when': 'Just now',
    })
    draft['files'][bucket] = _trim_bucket(rows)
    return None


def _trim_bucket(rows):
    """Hold a bucket at its cap by dropping the oldest ATTACHMENT, never a
    delivery. Only when the bucket is all deliveries does the oldest of those
    go, and by then it is the cap doing the work rather than one caller's flood
    — the attach path refuses before it gets there."""
    if len(rows) <= MAX_FILES_PER_KEY:
        return rows

    droppable = [i for i, f in enumerate(rows)
                 if not (isinstance(f, dict) and f.get('delivered') is True)]
    to_drop = len(rows) - MAX_FILES_PER_KEY
    doomed = set(droppable[-to_drop:]) if to_drop > 0 else set()
    # All deliveries and still over: fall back to the plain oldest-first cut, so
    # the cap is never silently exceeded.
    if len(doomed) < to_drop:
        return rows[:MAX_FILES_PER_KEY]

    return [row for i, row in enumerate(rows) if i not in doomed]


def _apply_file_attach(draft, op, context):
    return _apply_file_write(draft, op, context, TEAM_SUBMISSION)


def _apply_file_send(draft, op, context):
    return _apply_file_write(draft, op, context, OFFICE_DELIVERY)


def _apply_move_request(draft, op, context):
    task_key = _key(op.get('taskKey'))
    if not task_key:
        return _bad_op('move.request needs taskKey of at most %d bytes' % MAX_KEY)

    what = _text(op.get('what'), MAX_LABEL)
    if not what:
        return _bad_op('move.request needs what: text of at most %d bytes' % MAX_LABEL)

    client = _optional(op.get('client'), MAX_LABEL, '')
    if client is TOO_LONG:
        return _too_long('move.request client', MAX_LABEL)

    reason = _optional(op.get('reason'), MAX_REASON, 'No reason given')
    if reason is TOO_LONG:
        return _too_long('move.request reason', MAX_REASON)

    standing = next((r for r in draft['moveRequests']
                     if _is_open(r) and r.get('taskKey') == task_key), None)
    if standing is not None:
        # Asking twice for the same deadline is not an error — the office
        # already has the question open, and a second row would only be
        # answered twice.
        if _is_callers(_owner_key(standing, 'byUid', 'by'), context):
            return None
        # Somebody else's question is not this caller's to stand in for.
        # Answering 200 with nothing stored let one person pre-empt every
        # taskKey with their own reason.
        return _conflict('a move request for that deliverable is already open, raised by ' +
                         (_text(standing.get('by'), MAX_LABEL) or 'somebody else'))

    # Open requests are never trimmed away, so the only way to keep that promise
    # is to stop minting them once the cap is reached. An approval queue 500
    # deep is a broken process, not a request to serve.
    if sum(1 for r in draft['moveRequests'] if _is_open(r)) >= MAX_MOVE_REQUESTS:
        return _full('%d move requests are already waiting on an approver' % MAX_MOVE_REQUESTS)

    over = _store_add(context, 'moveRequests')
    if over:
        return over

    draft['moveRequests'].insert(0, {
        'id': _mint_id(context, 'move'),
        'taskKey': task_key,
        'what': what,
        'client': client,
        'by': context['name'],
        'byUid': context['uid'],
        'reason': reason,
        'state': 'open',
        'when': 'Just now',
    })
    return None


def _apply_move_settle(draft, op, _context):
    ident = _key(op.get('id'))
    if not ident:
        return _bad_op('move.settle needs an id')
    if op.get('decision') not in SETTLEMENTS:
        return _bad_op('move.settle decision must be approved or declined')

    # Only an open request settles. A stale button in a tab somebody left open
    # must not reverse a decision that has already been given, and an id nobody
    # recognises is a no-op rather than a 400: two people answering the same
    # request at once is ordinary.
    draft['moveRequests'] = [
        dict(r, state=op['decision']) if _is_open(r) and r.get('id') == ident else r
        for r in draft['moveRequests']]
    return None


def _apply_contact_note(draft, op, context):
    client_id = _key(op.get('clientId'))
    if not client_id:
        return _bad_op('contact.note needs clientId of at most %d bytes' % MAX_KEY)

    how = _optional(op.get('how'), MAX_LABEL, 'Contact')
    if how is TOO_LONG:
        return _too_long('contact.note how', MAX_LABEL)

    fresh = client_id not in draft['contact']
    if fresh and len(draft['contact']) >= MAX_CONTACT_KEYS:
        return _full('the record already holds %d contact dates' % MAX_CONTACT_KEYS)
    if fresh:
        over = _store_add(context, 'contact')
        if over:
            return over

    draft['contact'][client_id] = {'when': 'Today', 'days': 0, 'how': how, 'by': context['name']}
    return None


def _apply_trail_add(draft, op, context):
    body = _text(op.get('text'), MAX_TEXT)
    if not body:
        return _bad_op('trail.add needs text: at most %d bytes' % MAX_TEXT)

    over = _journal_add(context, 'trail')
    if over:
        return over

    draft['trail'].insert(0, {
        'who': _initials_of(context['name']),
        'color': TRAIL_COLOUR,
        'by': context['name'],
        'text': body,
        'when': context['stamp'],
    })
    return None


# What each op is called, what it needs and what it does. The capability here is
# the whole answer for seven of the eight; work.toggle also wants 'assign' to
# un-tick a completion the record credits to somebody else, which depends on the
# record and so is decided in the handler.
OPS = {
    'work.toggle': ('complete', _apply_work_toggle),
    'work.log': ('complete', _apply_work_log),
    'file.attach': ('complete', _apply_file_attach),
    'file.send': ('sendFiles', _apply_file_send),
    'move.request': ('complete', _apply_move_request),
    'move.settle': ('approve', _apply_move_settle),
    'contact.note': ('complete', _apply_contact_note),
    'trail.add': ('complete', _apply_trail_add),
}


# ------------------------------------------------------------------ applying

def _draft_from(state):
    """A private copy to work on, so a batch that fails half way through leaves
    the stored record exactly as it was. Anything the record carries that this
    file does not know about is copied across untouched."""
    source = state if isinstance(state, dict) else {}

    files = {}
    for bucket, rows in _as_map(source.get('files')).items():
        files[bucket] = _as_list(rows)

    draft = _empty_state()
    draft.update(source)
    draft['assignments'] = _as_map(source.get('assignments'))
    draft['workLog'] = _as_list(source.get('workLog'))
    draft['files'] = files
    draft['moveRequests'] = _as_list(source.get('moveRequests'))
    draft['contact'] = _as_map(source.get('contact'))
    draft['trail'] = _as_list(source.get('trail'))
    return draft


def _completions_at(state):
    """Who the record credited each completion to before this request began.

    Every ownership question is answered against this rather than against the
    draft. The draft is what earlier ops in the same batch have already written,
    so a tick followed by an un-tick of the same id found the caller's own name
    sitting in doneBy and walked straight past the 'assign' check.
    """
    before = {}
    source = state.get('assignments') if isinstance(state, dict) else None
    if not isinstance(source, dict):
        return before

    for ident, held in source.items():
        if isinstance(held, dict) and held.get('done'):
            before[ident] = _owner_key(held, 'doneUid', 'doneBy')
    return before


def _trim_lists(draft):
    """The count caps. Every list is newest-first, so the tail is the oldest."""
    draft['workLog'] = draft['workLog'][:MAX_WORK_LOG]
    draft['trail'] = draft['trail'][:MAX_TRAIL]
    draft['moveRequests'] = _trim_move_requests(draft['moveRequests'])


def _trim_move_requests(rows):
    """Settled requests fall off the end; open ones never do.

    An open request is a question waiting on an approver, and letting one drop
    off the tail hands back exactly what removing PUT /api/state took away: a
    way to make somebody else's pending request disappear by adding enough of
    your own. Settled ones go on the list's byte share as well as its count,
    because settling is the only thing that drains the queue.
    """
    if len(rows) <= MAX_MOVE_REQUESTS and _json_bytes(rows) <= BUDGET['moveRequests']:
        return rows

    open_rows = [r for r in rows if _is_open(r)]
    kept = [id(r) for r in open_rows]
    room = MAX_MOVE_REQUESTS - len(kept)
    used = _json_bytes(open_rows)

    for request in rows:
        if room <= 0:
            break
        if _is_open(request):
            continue
        cost = _json_bytes(request) + 1     # the row and its comma
        if used + cost > BUDGET['moveRequests']:
            break
        kept.append(id(request))
        room -= 1
        used += cost

    keep = set(kept)
    return [request for request in rows if id(request) in keep]


def _store_bytes(state, name):
    """What one store costs, on a draft or on a stored record."""
    source = state if isinstance(state, dict) else {}
    if name in ('trail', 'workLog', 'moveRequests'):
        return _json_bytes(_as_list(source.get(name)))
    return _json_bytes(_as_map(source.get(name)))


def _fit_journals(draft):
    """Bring the two journals back inside their own shares.

    This is the only eviction here, and it may only ever be spent on the
    journals' own growth. Each list against its OWN share: sharing one budget
    and evicting whichever list was longer meant work-log growth was paid for
    out of the trail, which is the one store that cannot be rebuilt.
    """
    for name in ('trail', 'workLog'):
        used = _store_bytes(draft, name)

        while used > BUDGET[name]:
            rows = draft[name]
            if len(rows) <= MIN_JOURNAL:
                break

            # Drop what the overshoot actually costs, measured against this
            # list's own average entry, rather than a fixed slice: the entries
            # are between 60 and 400 bytes and guessing wrong either loops or
            # over-trims.
            average = max(1, math.ceil(_json_bytes(rows) / len(rows)))
            excess = math.ceil((used - BUDGET[name]) / average)
            keep = max(MIN_JOURNAL, len(rows) - max(1, excess))

            draft[name] = rows[:keep]
            used = _store_bytes(draft, name)


def _over_budget(draft, before):
    """The first store this request pushed past its share, if any.

    A ratchet, not a gate on adds. A store may finish over its share only if it
    was already over and this request did not make it bigger, so a record that
    arrives oversized still accepts every write that shrinks it or leaves it
    alone, and a full store never becomes a trap with no way out through the API.
    """
    for name in BUDGET:
        used = _store_bytes(draft, name)
        if used <= BUDGET[name]:
            continue
        # Already over, and this request did not add to the problem. Let it
        # through so the record can be worked back down rather than frozen.
        if used <= _store_bytes(before, name):
            continue
        return name, used, BUDGET[name]
    return None


def apply_ops(record, ops, session):
    """Apply a batch of ops to the current record.

    Returns (record, error): on success a new record with the revision bumped,
    on refusal the record untouched and the (status, body) §4 names. The whole
    batch stands or falls together, which is what lets one user action be one
    request. It never raises.
    """
    current = {
        'rev': record['rev'] if _js_integer(record.get('rev')) else 0,
        'state': record['state'] if isinstance(record.get('state'), dict) else _empty_state(),
    }
    # Unreachable through the route, which resolves a session before it calls
    # here. Kept because the twin has it and because a caller that ever loses it
    # should get the refusal rather than a traceback.
    if not session or not session.get('uid'):
        return current, (401, {'error': 'no-session'})

    caps = session['caps']

    if not isinstance(ops, list):
        return current, (400, {'error': 'bad-op', 'index': 0, 'detail': 'ops must be a list'})
    if len(ops) > MAX_OPS:
        return current, (413, {'error': 'too-large'})
    # An empty batch is not an error and must not bump the revision: every
    # watching browser wakes on a revision change.
    if not ops:
        return current, None

    name = str(session['name'] or '')
    uid = str(session['uid'])
    context = {
        'caps': caps,
        'name': name,
        'uid': uid,
        # What this caller's own rows compare equal to. The uid is the identity;
        # the name is carried too, because rows written before uids were
        # recorded have nothing else to compare, and '' is never anybody.
        'owner': 'uid:' + uid,
        'ownerByName': ('name:' + name) if name else None,
        'rev': current['rev'] + 1,
        # One time for the whole batch, so a file and the trail entry about it
        # do not land a minute apart.
        'stamp': _clock_stamp(time.time()),
        'minted': 0,
        # Fixed for the whole batch: ownership is decided against the stored
        # record, never against what this request has written so far.
        'before': _completions_at(current['state']),
        'added': {'workLog': 0, 'trail': 0, 'assignments': 0,
                  'contact': 0, 'moveRequests': 0, 'files': 0},
    }

    draft = _draft_from(current['state'])

    for index, op in enumerate(ops):
        op_name = op.get('op') if isinstance(op, dict) else None
        handler = OPS.get(op_name) if isinstance(op_name, str) else None

        if handler is None:
            return current, (400, {'error': 'bad-op', 'index': index, 'detail': 'unknown op'})
        cap, apply_one = handler
        if not _has_cap(caps, cap):
            return current, (403, {'error': 'forbidden', 'index': index,
                                   'op': op_name, 'cap': cap})

        outcome = apply_one(draft, op, context)
        if outcome and outcome.get('cap'):
            return current, (403, {'error': 'forbidden', 'index': index,
                                   'op': op_name, 'cap': outcome['cap']})
        if outcome and outcome.get('full'):
            return current, (413, {'error': 'too-large', 'index': index,
                                   'op': op_name, 'detail': outcome['full']})
        if outcome and outcome.get('conflict'):
            return current, (409, {'error': 'conflict', 'index': index,
                                   'op': op_name, 'detail': outcome['conflict']})
        if outcome and outcome.get('detail'):
            return current, (400, {'error': 'bad-op', 'index': index,
                                   'detail': outcome['detail']})

    _trim_lists(draft)
    _fit_journals(draft)

    # Last line of defence, and the one that decides who pays for growth.
    # Whichever store this request pushed past its own share is the store named
    # in the refusal, and no other store is touched to make room for it.
    spilled = _over_budget(draft, current['state'])
    if spilled:
        store, used, budget = spilled
        return current, (413, {
            'error': 'too-large',
            'detail': '%s would pass its share of the record (%d bytes of %d)' % (
                store, used, budget)})

    # The shares add up to less than the ceiling, so this can only fire on a
    # record carrying fields neither reducer knows about — and then only if this
    # request made it bigger.
    drafted = _stringify(draft)
    bytes_used = len(drafted.encode('utf-8'))
    if bytes_used > MAX_RECORD_BYTES and bytes_used > _json_bytes(current['state']):
        return current, (413, {'error': 'too-large',
                               'detail': 'the record would pass its size ceiling'})

    # A batch that changed nothing must not bump the revision, for the same
    # reason an empty one does not. Several ops succeed by doing nothing —
    # re-ticking your own completion, re-filing your own move request, settling
    # an id that is not there — so "the client sent ops" is not the same
    # question as "the record moved".
    if drafted == _stringify(current['state']):
        return current, None

    return {'rev': current['rev'] + 1, 'state': draft}, None


# ================================================================= the server

def _is_loopback(handler):
    """Bound to loopback, asked per request rather than at startup."""
    try:
        local = handler.connection.getsockname()[0]
    except OSError:
        return False
    return local in LOOPBACK and handler.server.server_address[0] in LOOPBACK


def _auth_off(handler):
    """The solo-dev escape hatch, and the three constraints on it.

    LAUNCHPAD_AUTH=off exists in this file and nowhere else — the string appears
    nowhere under functions/ or firebase/functions/, and predeploy.sh greps for
    it — so there is no code path a Cloudflare or Firebase dashboard could
    enable. It is honoured only on loopback, re-checked here on every request
    rather than trusted from startup. And it announces itself: a startup banner
    and X-Launchpad-Auth: OFF on every response, so a screenshot or a curl of a
    dev server says what it is.

    It bypasses the credential check, not the authorisation layer: the session
    it synthesises is a real user's, with real capabilities.
    """
    if os.environ.get('LAUNCHPAD_AUTH', '').strip().lower() != 'off':
        return False
    return _is_loopback(handler)


def _dev_user():
    return os.environ.get('LAUNCHPAD_DEV_USER', '').strip() or 'ahad'


"""Paths that must never be served as static files.

Putting a session in front of /api/state means nothing while the record it
guards can be fetched straight off disk — and it means less than nothing while
the HMAC signing secret can be, because then anyone can mint an Admin cookie.
A reviewer did exactly that: GET /.launchpad.auth, then a forged token, then
role=Admin with settings=true.

Deny by prefix and by name rather than by allow-listing the app, because the app
is the whole repository and an allow-list would have to be updated every time a
file is added — and the failure mode of forgetting is silent.

The deployed hosts need the same list: firebase.json's `ignore` already carries
most of it, and functions/_middleware.js applies it on Cloudflare, which serves
everything that is not under functions/.

One deliberate difference from those two: `tests/` IS served here and is not
deployed. tests/parity.html is a local development tool that fetches
tests/auth-vectors.json to check the Python and JavaScript implementations agree,
and it cannot do that if the fixture is a 404. The vectors carry a fixed secret
that is committed to the repository on purpose — it signs nothing real. The file
that must never be reachable is .launchpad.auth, which is denied everywhere.
"""
DENY_PREFIXES = (
    '/data/',           # the shared record the API gates
    '/scripts/',        # authtool, predeploy, the key handling
    '/firebase/',
    '/functions/',      # _lib is server-side; on Pages it is not served anyway
    '/design/',
    '/__pycache__/',
)
DENY_NAMES = (
    '/.launchpad.auth',      # the signing secret and every password hash
    '/.ai.key.backup',       # the OpenRouter key predeploy.sh sets aside
    '/authlib.py',
    '/server.py',
    '/serve.sh',
    '/firebase.json',
    '/firestore.rules',
)


def _denied(route):
    """Static paths that are not the app's to serve."""
    path = route.split('?')[0]
    if path in DENY_NAMES:
        return True
    if any(path.startswith(p) for p in DENY_PREFIXES):
        return True
    # Every dotfile, which covers .git, .gitignore and anything added later.
    return any(part.startswith('.') for part in path.split('/') if part)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript',
        '.mjs': 'text/javascript',
        '.css': 'text/css',
        '.otf': 'font/otf',
    }

    # ------------------------------------------------------------- plumbing

    def handle_one_request(self):
        # Reset per request, not per connection: one handler serves several
        # requests, and a stale flag would put API headers on a stylesheet.
        self.api_response = False
        super().handle_one_request()

    def end_headers(self):
        if getattr(self, 'api_response', False):
            for name, value in API_HEADERS:
                self.send_header(name, value)
        else:
            # No caching: an edit must show up on reload without clearing the
            # cache, and a stale module is how a signed-out tab keeps writing.
            self.send_header('Cache-Control', 'no-store, must-revalidate')
            self.send_header('Pragma', 'no-cache')
            self.send_header('Expires', '0')
        if _auth_off(self):
            self.send_header('X-Launchpad-Auth', 'OFF')
        super().end_headers()

    def log_message(self, fmt, *args):
        if args and str(args[1]).startswith(('4', '5')):
            sys.stderr.write('%s %s\n' % (self.address_string(), fmt % args))

    def _json(self, code, payload, headers=None):
        self.api_response = True
        body = json.dumps(payload).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        for name, value in (headers or ()):
            self.send_header(name, value)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def _no_content(self, headers=None):
        """204, with no body and no Content-Length. A 204 carrying either is a
        runtime error in the Workers runtime, so the hosts cannot answer one
        that way and neither does this."""
        self.api_response = True
        self.send_response(204)
        for name, value in (headers or ()):
            self.send_header(name, value)
        self.end_headers()

    def _route(self):
        """The path with its query and any trailing slash taken off."""
        path = self.path.split('?', 1)[0]
        return path.rstrip('/') or '/'

    def _read_body(self, limit=MAX_BODY_BYTES):
        """(payload, problem), where problem is None, 'too-large' or 'bad-json'.

        Two answers rather than one, because /api/state/ops owes a 413 to a body
        that is too big and a 400 to one that is malformed, and the old
        None-for-everything could not tell them apart.
        """
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            return None, 'bad-json'
        if length <= 0:
            return None, 'bad-json'
        if length > limit:
            return None, 'too-large'
        try:
            return json.loads(self.rfile.read(length).decode('utf-8')), None
        except (ValueError, UnicodeDecodeError):
            return None, 'bad-json'

    def _cookie(self, name):
        header = self.headers.get('Cookie')
        if not header:
            return None
        jar = http.cookies.SimpleCookie()
        try:
            jar.load(header)
        except http.cookies.CookieError:
            return None
        morsel = jar.get(name)
        return morsel.value if morsel else None

    def _is_secure(self):
        """Whether the request arrived over TLS. `Secure` is added to the cookie
        only then: this binds plain HTTP on 127.0.0.1, and a Secure cookie would
        not be stored there, so local dev would stop matching production."""
        forwarded = self.headers.get('X-Forwarded-Proto')
        if forwarded:
            # A proxy chain appends rather than replaces, so the first hop is ours.
            return forwarded.split(',')[0].strip().lower() == 'https'
        return False

    def _session_cookie(self, token):
        parts = [
            COOKIE_NAME + '=' + token,
            'Path=/',                       # one session covers both apps and both API trees
            'HttpOnly',                     # no script on either side reads it
            'SameSite=Lax',                 # Strict would sign people out of inbound links
            'Max-Age=%d' % COOKIE_MAX_AGE,
        ]
        if self._is_secure():
            parts.append('Secure')
        return '; '.join(parts)

    # ------------------------------------------------------- the CSRF layers

    def _same_site(self):
        """The two checks §1.5 puts on every non-GET, and the whole of the CSRF
        story alongside SameSite=Lax. There is no token: a double-submit cookie
        adds a fetch/store/rotate/retry cycle to a no-build client for near-zero
        marginal security over these.

        Origin (falling back to Referer) must name the host the request went to.
        Absent is a refusal: the client is fetch-only, so Origin is always
        present on a real write, and a form POST from another site is not."""
        stated = self.headers.get('Origin') or self.headers.get('Referer')
        if not stated:
            return False

        netloc = urllib.parse.urlsplit(stated).netloc.rsplit('@', 1)[-1]
        if not netloc or netloc != (self.headers.get('Host') or ''):
            return False

        # A custom header cannot be set cross-origin without a CORS preflight,
        # and neither host emits CORS headers.
        return self.headers.get('X-LP-App') in APPS

    # ----------------------------------------------------------- the session

    def _resolve_session(self):
        """(session, refusal) without writing anything.

        The refusal is 'auth-not-configured', 'store-unavailable' or
        'no-session'; every rejection inside verify_token reads the same, so the
        caller learns nothing from which check failed. The AI routes in
        scripts/mockproxy.py need the same answer in a different envelope, which
        is why this is separate from _session.
        """
        config, problem = _auth_config()
        if problem:
            return None, 'auth-not-configured'

        # Capabilities are resolved from the matrix on every request, so a
        # matrix that cannot be read is not a session that can be handed out
        # with the seed defaults — it is a refusal. authenticate() in
        # functions/api/_session.mjs fails closed here for the same reason.
        if POLICY_ERROR:
            return None, 'store-unavailable'

        if _auth_off(self):
            record = config['users'].get(_dev_user())
            if not isinstance(record, dict) or record.get('u') != _dev_user():
                # Refusing beats inventing a record: an identity nobody
                # recognises used to arrive as Admin, and this is that path.
                return None, 'auth-not-configured'
            now = authlib.now_seconds()
            return self._session_for(record, now, now + authlib.DEFAULT_TTL), None

        token = self._cookie(COOKIE_NAME)
        claims = authlib.verify_token(
            config['secret'], token, config['users'], config['epoch'], authlib.now_seconds())
        if not claims:
            return None, 'no-session'

        record = config['users'][claims['u']]
        # `iat` only decides re-minting, and verify_token does not require it —
        # a token without one is treated as ancient rather than as a crash.
        return self._session_for(record, claims.get('iat') or 0, claims['exp']), None

    def _session_for(self, record, iat, exp):
        """The session every downstream path runs on.

        Role and capabilities are looked up here, on this request, rather than
        read out of the token: a demotion has to land on the next request, not
        in twelve hours. `body` is the §4 payload and the only part that is ever
        serialised — the record and the claims stay on this side.
        """
        policy = _policy_now()
        caps = _caps_for(record.get('role'), policy['overrides'])
        return {
            'uid': record.get('u'),
            'name': record.get('name') or '',
            'role': record.get('role') or '',
            'caps': caps,
            'iat': int(iat),
            'exp': int(exp),
            'record': record,
            'body': authlib.session_for(record, caps, exp, policy['rev']),
        }

    def _session(self, cap=None):
        """The caller's session, or None after writing the refusal."""
        session, refusal = self._resolve_session()
        if refusal in ('auth-not-configured', 'store-unavailable'):
            self._json(503, {'error': refusal})
            return None
        if refusal:
            self._json(401, {'error': 'no-session'})
            return None
        if cap and not _has_cap(session['caps'], cap):
            self._json(403, {'error': 'capability'})
            return None
        return session

    def _store_ready(self, error):
        """Fail closed. A store that will not answer is 503 on every host,
        because the old answer — 501, and the client falls back to localStorage
        — is how a rejected user ends up with a private working copy of the CRM.

        `store-unavailable` rather than `store-not-configured`, which is the
        distinction functions/api/_session.mjs draws: the latter names a binding
        an operator has to go and add, and there is no such thing here. This
        host's store is two files it creates itself, so every failure of it is a
        read or a write that did not work.
        """
        if error:
            self._json(503, {'error': 'store-unavailable'})
            return False
        return True

    # ------------------------------------------------------------------- API

    def do_GET(self):
        route = self._route()

        if route == '/api/state':
            self._state_read()
            return
        if route == '/api/state/watch':
            self._watch()
            return
        if route == '/api/auth/session':
            self._auth_session()
            return
        if route == '/api/policy':
            self._policy_read()
            return
        if route.startswith('/api/'):
            self._json(404, {'error': 'no such endpoint'})
            return

        if _denied(route):
            self._json(404, {'error': 'not found'})
            return

        super().do_GET()

    def do_HEAD(self):
        """Same deny list as GET — a HEAD on the secret is still a 200 that says
        it is there, and the base class answers HEAD without asking us."""
        route = self._route()
        if route.startswith('/api/') or _denied(route):
            self._json(404, {'error': 'not found'})
            return
        super().do_HEAD()

    def do_OPTIONS(self):
        self._method_not_allowed()

    def do_DELETE(self):
        self._method_not_allowed()

    def do_PATCH(self):
        self._method_not_allowed()

    def _method_not_allowed(self):
        """JSON, not the base class's HTML. An API path answering with HTML is
        what src/office/ai.js reads as "there is no proxy here"."""
        self._json(405, {'error': 'method-not-allowed'})

    def do_POST(self):
        route = self._route()

        if route == '/api/auth/login':
            self._auth_login()
            return
        if route == '/api/auth/logout':
            self._auth_logout()
            return
        if route == '/api/state/ops':
            self._state_ops()
            return

        # Everything else 404s as JSON, which is also what lets
        # scripts/mockproxy.py delegate anything that is not /api/ai/* to here.
        self._json(404, {'error': 'no such endpoint'})

    def do_PUT(self):
        route = self._route()

        if route == '/api/state':
            # Removed, not session-gated. Bolting a session onto a whole-
            # document write still lets an authenticated person rewrite the
            # trail and forge somebody else's completions. It answers the same
            # 410 to everyone, with no Origin or session check in front of it,
            # so an old tab and a preflight both learn the endpoint is gone
            # rather than that their credentials are wrong.
            self._json(410, {'error': 'gone', 'use': 'POST /api/state/ops'})
            return
        if route == '/api/policy':
            self._policy_write()
            return

        self._json(404, {'error': 'no such endpoint'})

    # ------------------------------------------------------------------ auth

    def _auth_login(self):
        started = time.monotonic()
        status, payload, cookie = self._login_answer()

        # Every answer waits out the floor, not just the failures: an error path
        # that answered faster than a success would put the timing channel
        # straight back.
        remaining = LOGIN_FLOOR - (time.monotonic() - started)
        if remaining > 0:
            time.sleep(remaining)

        self._json(status, payload, [('Set-Cookie', cookie)] if cookie else None)

    def _login_answer(self):
        """(status, body, cookie). No response is written here, so every route
        out of it is padded by the caller.

        The order is functions/api/auth/[[path]].js's, check for check. It is
        the one thing about this endpoint that has to be the same everywhere: a
        local run that answers 415 where the deployment answers 403 is a local
        run that cannot be used to test the deployment.
        """
        if not self._same_site():
            return 403, {'error': 'bad-origin'}, None

        # A cross-site form POST cannot set this content type, so the check is a
        # CSRF layer as much as a content negotiation.
        content_type = (self.headers.get('Content-Type') or '').split(';')[0].strip().lower()
        if content_type != 'application/json':
            return 415, {'error': 'expected application/json'}, None

        config, problem = _auth_config()
        if problem:
            return 503, {'error': 'auth-not-configured'}, None

        payload, _trouble = self._read_body(MAX_LOGIN_BYTES)
        # A body with no credentials in it is a client bug, and saying so costs
        # nothing: no account has been named, so there is nothing to leak. An
        # empty string is a credential and goes through the decoy below.
        # Oversized lands here too rather than at a 413 the login table does not
        # have — four kilobytes of login is malformed by any reading.
        if not isinstance(payload, dict) or not isinstance(payload.get('user'), str) \
                or not isinstance(payload.get('password'), str):
            return 400, {'error': 'bad-request'}, None

        password = payload['password']
        record = _find_user(config, payload['user'])

        if record is None:
            # A decoy PBKDF2 against a real hash, so an unknown user costs what
            # a wrong password costs rather than answering sooner.
            authlib.verify_password({'pw': DECOY}, password)
            return 401, {'error': 'bad-credentials'}, None

        # With the escape hatch on, the password is not checked — that is the
        # whole of what it turns off. An unknown user is still nobody.
        if not _auth_off(self) and not authlib.verify_password(record, password):
            return 401, {'error': 'bad-credentials'}, None

        now = authlib.now_seconds()
        token = authlib.mint_token(
            config['secret'], record['u'], record['pw'], config['epoch'], now)
        session = self._session_for(record, now, now + authlib.DEFAULT_TTL)
        return 200, session['body'], self._session_cookie(token)

    def _auth_logout(self):
        if not self._same_site():
            self._json(403, {'error': 'bad-origin'})
            return
        # No session needed: signing out without one is not an error, and
        # refusing would leave a stale cookie in place. A browser matches a
        # deletion on name and path alone.
        self._no_content([('Set-Cookie', COOKIE_NAME + '=; Path=/; Max-Age=0')])

    def _auth_session(self):
        session = self._session()
        if session is None:
            return

        headers = None
        config, _problem = _auth_config()
        # Past half-life, and only here. Nothing else re-mints: a watch that
        # slid the session would keep a forgotten tab alive all night.
        now = authlib.now_seconds()
        if not _auth_off(self) and now - session['iat'] > HALF_LIFE:
            token = authlib.mint_token(
                config['secret'], session['record']['u'], session['record']['pw'],
                config['epoch'], now)
            session = self._session_for(session['record'], now, now + authlib.DEFAULT_TTL)
            headers = [('Set-Cookie', self._session_cookie(token))]

        self._json(200, session['body'], headers)

    # ----------------------------------------------------------------- state

    def _state_read(self):
        if self._session() is None:
            return
        if not self._store_ready(STORE_ERROR):
            return
        with LOCK:
            self._json(200, {'rev': _rev, 'state': _state})

    def _watch(self):
        """Hold the request open until the record changes, then return it."""
        session = self._session()
        if session is None:
            return
        if not self._store_ready(STORE_ERROR):
            return

        try:
            since = int(self.path.split('rev=')[1].split('&')[0])
        except (IndexError, ValueError):
            since = -1

        # Never hold past the session that authorised the poll. Cloudflare and
        # Firebase answer instantly and are unaffected; this is the only host
        # where a request can outlive its own credential.
        hold = min(WATCH_TIMEOUT, session['exp'] - authlib.now_seconds())
        if hold <= 0:
            self._json(401, {'error': 'no-session'})
            return

        deadline = time.monotonic() + hold
        payload = None
        with LOCK:
            while _rev == since:
                left = deadline - time.monotonic()
                if left <= 0:
                    break
                CHANGED.wait(left)
            if _rev != since:
                payload = {'rev': _rev, 'state': _state}

        # Re-verified on wake, and deliberately not re-minted: twenty-five
        # seconds of holding is not twenty-five seconds of use.
        if self._session() is None:
            return
        if payload is None:
            self._no_content()
        else:
            self._json(200, payload)

    def _state_ops(self):
        global _rev, _state

        # Same order as functions/api/state/ops.js: the cross-site checks are a
        # precondition on the request, answered before anything is verified,
        # read or parsed.
        if not self._same_site():
            self._json(403, {'error': 'bad-origin'})
            return
        session = self._session()
        if session is None:
            return
        if not self._store_ready(STORE_ERROR):
            return

        payload, trouble = self._read_body()
        if trouble == 'too-large':
            self._json(413, {'error': 'too-large'})
            return
        if trouble == 'bad-json':
            self._json(400, {'error': 'bad-op', 'index': 0, 'detail': 'body was not JSON'})
            return

        # A body that is not an object arrives as no ops at all, which apply_ops
        # refuses with the same 400 it gives any other malformed batch. One place
        # answers for the shape of a batch, and it is not this method.
        ops = payload.get('ops') if isinstance(payload, dict) else None

        with LOCK:
            record, error = apply_ops({'rev': _rev, 'state': _state}, ops, session)
            if error:
                status, body = error
                self._json(status, body)
                return

            if record['rev'] != _rev:
                try:
                    _save(record['rev'], record['state'])
                except OSError as exc:
                    sys.stderr.write('could not save the record: %s\n' % exc)
                    self._json(503, {'error': 'store-unavailable'})
                    return
                _rev, _state = record['rev'], record['state']
                CHANGED.notify_all()

            self._json(200, {'rev': _rev, 'state': _state})

    # ---------------------------------------------------------------- policy

    def _policy_read(self):
        session = self._session()
        if session is None:
            return
        if not self._store_ready(POLICY_ERROR):
            return

        config, _problem = _auth_config()
        roles, capabilities = authlib.capability_tables()
        policy = _policy_now()
        self._json(200, {
            'rev': policy['rev'],
            'roles': roles,
            'capabilities': capabilities,
            'overrides': policy['overrides'],
            'principals': _principals(config),
        })

    def _policy_write(self):
        global _policy

        if not self._same_site():
            self._json(403, {'error': 'bad-origin'})
            return
        session = self._session()
        if session is None:
            return
        if not self._store_ready(POLICY_ERROR):
            return

        payload, trouble = self._read_body()
        if trouble == 'too-large':
            self._json(413, {'error': 'too-large'})
            return

        config, _problem = _auth_config()
        with POLICY_LOCK:
            policy, error = _apply_policy_edit(
                _policy, payload, session, _principals(config))
            if error:
                status, body = error
                self._json(status, body)
                return

            try:
                _save_policy(policy)
            except OSError as exc:
                sys.stderr.write('could not save the policy: %s\n' % exc)
                self._json(503, {'error': 'store-unavailable'})
                return
            _policy = policy
            self._json(200, {'rev': policy['rev']})


class Server(socketserver.ThreadingTCPServer):
    """Threaded, because /api/state/watch holds a connection open."""
    allow_reuse_address = True
    daemon_threads = True


def banner(port, name='Launch Pad'):
    """What every entry point prints, so the escape hatch cannot be running
    unannounced behind any of them."""
    print(name)
    print('  http://localhost:%d' % port)
    print('  shared record: %s (rev %d)' % (os.path.relpath(DATA_FILE, ROOT), _rev))
    if STORE_ERROR:
        print('  ! %s — /api/state answers 503 until this is fixed' % STORE_ERROR)
    if POLICY_ERROR:
        print('  ! %s — /api/policy answers 503 until this is fixed' % POLICY_ERROR)

    _config, problem = _auth_config()
    if problem:
        print('  ! sign-in is not configured (%s)' % problem)
        print('    every API answer is 503 until it is. Run: python3 scripts/authtool.py init')
    if os.environ.get('LAUNCHPAD_AUTH', '').strip().lower() == 'off':
        print('')
        print('  ***  LAUNCHPAD_AUTH=off — NOBODY HAS TO SIGN IN  ***')
        print('  Every request is treated as %s. Loopback only, and this file only:' % _dev_user())
        print('  there is no such switch on Cloudflare or Firebase, and predeploy.sh')
        print('  refuses to ship a tree that mentions one.')
        print('')
    # A warning nobody sees is not a warning: stdout to a file is block-buffered,
    # and this one has to be legible in a log as well as in a terminal.
    sys.stdout.flush()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    _ensure_auth_file()
    handler = functools.partial(Handler, directory=ROOT)
    with Server(('127.0.0.1', port), handler) as httpd:
        banner(port)
        print('Ctrl-C to stop.')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\nStopped.')


if __name__ == '__main__':
    main()
