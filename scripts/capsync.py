#!/usr/bin/env python3
"""Launch Pad — keep the three copies of the capability tables identical.

    python3 scripts/capsync.py            # regenerate the .mjs, check data.js
    python3 scripts/capsync.py --check    # change nothing, exit 1 on drift

Python standard library only; nothing to install.

§3.3 calls functions/_lib/capabilities.json "the single copy", and it is the one
authlib.py reads. Two others exist and cannot simply be deleted yet:

  functions/_lib/capabilities.mjs   the JavaScript side imports it, because no
                                    JSON import syntax works across the Workers
                                    runtime, Node and browsers alike, and
                                    Workers has no filesystem at request time.
  src/office/data.js                the browser still renders the permission
                                    matrix from these arrays.

Nothing notices when the three disagree. The symptom is a capability resolving
one way on server.py and another on Cloudflare, with every test still green,
which is why this runs from scripts/predeploy.sh with --check before a deploy.

The .mjs is generated, so it can never drift. data.js is hand-written and still
read by the browser, so it can only be asserted against the JSON — the assert is
this script's whole reason to exist, and it fails loudly rather than quietly
matching nothing.
"""

import argparse
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

JSON_FILE = os.path.join(ROOT, 'functions', '_lib', 'capabilities.json')
MJS_FILE = os.path.join(ROOT, 'functions', '_lib', 'capabilities.mjs')
DATA_FILE = os.path.join(ROOT, 'src', 'office', 'data.js')

# Relative names, for messages a reader can paste into a command.
JSON_NAME = 'functions/_lib/capabilities.json'
MJS_NAME = 'functions/_lib/capabilities.mjs'
DATA_NAME = 'src/office/data.js'

MJS_HEADER = """/* Launch Pad — the role and capability tables, for the JavaScript side.
 *
 * GENERATED FILE — do not edit. Every edit here is lost on the next run.
 *
 * Edit %s and re-run:
 *
 *   python3 scripts/capsync.py
 *
 * It exists because the JavaScript cannot read the JSON: `import caps from
 * './capabilities.json' with { type: 'json' }` is not supported across the
 * Workers runtime, Node 20 and browsers alike, and Workers has no filesystem to
 * read the file from at request time. Everything after the `=` below is the
 * exact byte content of the JSON.
 *
 * scripts/predeploy.sh runs `capsync.py --check` and aborts if this file, the
 * JSON and the arrays in %s have drifted apart.
 */
""" % (JSON_NAME, DATA_NAME)

MJS_ASSIGN = 'export const CAPABILITY_TABLES = '


class Drift(Exception):
    """A difference worth reporting, not a crash. Carries its own lines so the
    caller prints one report rather than a stack trace."""

    def __init__(self, lines):
        Exception.__init__(self, lines[0] if lines else 'drift')
        self.lines = lines


# ------------------------------------------------------------- the source of truth

def read_json():
    try:
        with open(JSON_FILE, 'r', encoding='utf-8') as fh:
            text = fh.read()
    except IOError as exc:
        raise Drift(['%s could not be read: %s' % (JSON_NAME, exc)])

    # A half-written or hand-edited JSON must read as a refusal to deploy, not
    # as a traceback: this is the file everything else is measured against.
    try:
        table = json.loads(text)
        roles = list(table['roles'])
        caps = [normalise(cap) for cap in table['capabilities']]
    except (ValueError, KeyError, TypeError) as exc:
        raise Drift([
            '%s is not the table this expects: %s' % (JSON_NAME, exc),
            'It needs "roles" (a list of names) and "capabilities" (key, label, seed,',
            'optional locked). Nothing was checked and nothing was written.',
        ])

    return text, roles, caps


def normalise(cap):
    """One capability as a comparable tuple: key, label, seed, locked.

    `locked` is absent rather than false in the JSON, and the JavaScript reads
    it as falsy either way, so both spellings must compare equal."""
    return (
        cap['key'],
        cap['label'],
        tuple(int(n) for n in cap['seed']),
        bool(cap.get('locked', False)),
    )


# --------------------------------------------------------------- the generated .mjs

def render_mjs(json_text):
    """The .mjs as it should be: the header, then the JSON verbatim.

    Embedding the bytes rather than re-serialising them means a reader can
    diff the two files by eye, and means this script has no opinion about how
    the JSON is formatted."""
    return '%s%s%s;\n' % (MJS_HEADER, MJS_ASSIGN, json_text.strip())


# ----------------------------------------------------------------- parsing data.js

# Two narrow regexes over two specific export statements — not a JavaScript
# parser, and not meant to survive data.js being restructured. Both are anchored
# to the start of a line so an occurrence inside a comment or a string cannot
# match, and both are required: a miss raises rather than returning nothing.
# Reporting "no drift" because the parse found nothing is the exact failure this
# script exists to prevent.
ROLES_RE = re.compile(
    r"^export const ROLES = \[(?P<body>[^\]]*)\];",
    re.MULTILINE)

CAPS_RE = re.compile(
    r"^export const CAPABILITIES = \[\n(?P<body>.*?)^\];",
    re.MULTILINE | re.DOTALL)

# A single-quoted JS string, allowing backslash escapes.
JS_STRING = r"'((?:[^'\\]|\\.)*)'"

STRING_RE = re.compile(JS_STRING)

# One capability object literal. Keys are unquoted and in a fixed order, which
# is how data.js has always written them; anything else fails the residue check
# below rather than being skipped.
CAP_ENTRY_RE = re.compile(
    r"\{\s*key:\s*" + JS_STRING +
    r"\s*,\s*label:\s*" + JS_STRING +
    r"\s*,\s*seed:\s*\[(?P<seed>[0-9,\s]*)\]"
    r"(?:\s*,\s*locked:\s*(?P<locked>true|false))?\s*,?\s*\}")

# A /* … */ comment. Only ever applied to what is left after the object
# literals have been consumed, so a `/*` inside a label cannot confuse it.
COMMENT_RE = re.compile(r"/\*.*?\*/", re.DOTALL)


def unescape(text):
    """The escapes data.js can plausibly contain in a label."""
    return text.replace("\\'", "'").replace('\\\\', '\\')


def parse_data_js():
    try:
        with open(DATA_FILE, 'r', encoding='utf-8') as fh:
            source = fh.read()
    except IOError as exc:
        raise Drift(['%s could not be read: %s' % (DATA_NAME, exc)])

    roles_match = ROLES_RE.search(source)
    if roles_match is None:
        raise Drift([
            '%s: could not find `export const ROLES = [...];` at the start of a line.' % DATA_NAME,
            'The export was renamed, reformatted or removed. This script cannot check the',
            'tables until its regex matches again — fix the regex, do not ignore this.',
        ])

    roles = [unescape(value) for value in STRING_RE.findall(roles_match.group('body'))]
    if not roles:
        raise Drift([
            '%s: `export const ROLES` matched but held no quoted strings.' % DATA_NAME,
            'Double-quoted or templated strings would do this. Fix the regex.',
        ])

    caps_match = CAPS_RE.search(source)
    if caps_match is None:
        raise Drift([
            '%s: could not find `export const CAPABILITIES = [` … `];`.' % DATA_NAME,
            'The export was renamed, reformatted or removed. This script cannot check the',
            'tables until its regex matches again — fix the regex, do not ignore this.',
        ])

    body = caps_match.group('body')
    caps = []
    for entry in CAP_ENTRY_RE.finditer(body):
        caps.append((
            unescape(entry.group(1)),
            unescape(entry.group(2)),
            tuple(int(n) for n in entry.group('seed').replace(' ', '').split(',') if n),
            entry.group('locked') == 'true',
        ))

    if not caps:
        raise Drift([
            '%s: the CAPABILITIES array matched but no entry inside it did.' % DATA_NAME,
            'Every row is written in a shape this script does not know. Fix the regex.',
        ])

    # Nothing may be left over. Without this an entry written differently — a
    # quoted key, a trailing field, a seed built from a constant — would simply
    # not match, and the comparison below would happily pass on the rows that
    # did. Silence is the failure mode; this turns it into a loud one.
    residue = COMMENT_RE.sub('', CAP_ENTRY_RE.sub('', body))
    # The separators between the rows that did match are all that may remain.
    if residue.replace(',', '').strip():
        raise Drift([
            '%s: %d row(s) inside CAPABILITIES were read, and this was left over.' % (DATA_NAME, len(caps)),
            'It is written in a shape this script cannot read, so it was NOT checked.',
            'Unparsed text:',
        ] + ['    ' + line.strip() for line in residue.splitlines() if line.strip(' \t,')])

    return roles, caps


# ------------------------------------------------------------------- the comparison

def compare(json_roles, json_caps, data_roles, data_caps):
    """Every way data.js can disagree with the JSON, as report lines."""
    lines = []

    if json_roles != data_roles:
        lines.append('roles differ (order counts — a seed is indexed by column):')
        lines.append('    %s  %s' % (JSON_NAME.ljust(34), json_roles))
        lines.append('    %s  %s' % (DATA_NAME.ljust(34), data_roles))

    json_keys = [cap[0] for cap in json_caps]
    data_keys = [cap[0] for cap in data_caps]

    missing = [key for key in json_keys if key not in data_keys]
    extra = [key for key in data_keys if key not in json_keys]
    for key in missing:
        lines.append('capability %r is in the JSON but not in %s' % (key, DATA_NAME))
    for key in extra:
        lines.append('capability %r is in %s but not in the JSON' % (key, DATA_NAME))

    if not missing and not extra and json_keys != data_keys:
        lines.append('capabilities are in a different order:')
        lines.append('    %s  %s' % (JSON_NAME.ljust(34), json_keys))
        lines.append('    %s  %s' % (DATA_NAME.ljust(34), data_keys))

    shared = {key: cap for key, cap in zip(data_keys, data_caps)}
    for cap in json_caps:
        other = shared.get(cap[0])
        if other is None or other == cap:
            continue
        for field, mine, theirs in zip(('label', 'seed', 'locked'), cap[1:], other[1:]):
            if mine != theirs:
                lines.append('capability %r: %s differs — JSON %r, %s %r'
                             % (cap[0], field, mine, DATA_NAME, theirs))

    return lines


# -------------------------------------------------------------------------- running

def fail(lines, check_only, headline='the capability tables have drifted.'):
    """One report however it went wrong. predeploy.sh indents the whole block,
    so the leading blank line is only useful when something preceded it."""
    if not check_only:
        print('')
    print('capsync: %s' % headline)
    for line in lines:
        print('  ' + line)
    print('')
    print('%s is the source of truth (§3.3). Bring the others to it.' % JSON_NAME)
    return 1


def run(check_only):
    try:
        json_text, json_roles, json_caps = read_json()
    except Drift as exc:
        return fail(exc.lines, check_only, 'cannot read the source of truth.')

    wanted = render_mjs(json_text)

    try:
        with open(MJS_FILE, 'r', encoding='utf-8') as fh:
            current = fh.read()
    except IOError:
        current = None

    problems = []

    if current != wanted:
        if check_only:
            problems.append('%s is not what %s generates from %s.'
                            % (MJS_NAME, os.path.basename(__file__), JSON_NAME))
            problems.append('    Re-run: python3 scripts/capsync.py')
        else:
            with open(MJS_FILE, 'w', encoding='utf-8') as fh:
                fh.write(wanted)
            print('regenerated %s from %s' % (MJS_NAME, JSON_NAME))
    elif not check_only:
        print('%s already matches %s' % (MJS_NAME, JSON_NAME))

    # A parse failure is fatal on its own terms: it means data.js went
    # unchecked, which is indistinguishable from drift as far as a deploy is
    # concerned.
    try:
        data_roles, data_caps = parse_data_js()
    except Drift as exc:
        problems.extend(exc.lines)
        data_roles, data_caps = None, None

    if data_roles is not None:
        problems.extend(compare(json_roles, json_caps, data_roles, data_caps))

    if problems:
        return fail(problems, check_only)

    print('%d roles, %d capabilities — %s, %s and %s agree'
          % (len(json_roles), len(json_caps), JSON_NAME, MJS_NAME, DATA_NAME))
    return 0


def main(argv):
    parser = argparse.ArgumentParser(
        prog='capsync.py',
        description='Regenerate capabilities.mjs from capabilities.json, and assert '
                    'src/office/data.js still agrees with both.')
    parser.add_argument('--check', action='store_true',
                        help='write nothing; exit non-zero on any difference')
    args = parser.parse_args(argv)
    return run(args.check)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
