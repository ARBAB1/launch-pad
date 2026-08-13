#!/bin/sh
# Run this before every deploy. It stops the one mistake that actually costs
# money: shipping the OpenRouter key inside the page. It also stops the two that
# cost more than money — shipping the signing secret, and shipping the local
# auth bypass — and refuses to deploy on tables or vectors that disagree.
#
#   ./scripts/predeploy.sh
#
# src/office/ai.local.js is imported by the app, so it has to be deployed — it
# cannot simply be excluded. What must not be deployed is a key inside it. This
# blanks the key and leaves everything else alone. In production the app talks
# to /api/ai instead, which holds the key server side.
#
# Your local key is saved to .ai.key.backup so `./scripts/restore-key.sh` can
# put it back for local development.

set -e
cd "$(dirname "$0")/.."

FILE="src/office/ai.local.js"
BACKUP=".ai.key.backup"
AUTHFILE=".launchpad.auth"

if [ ! -f "$FILE" ]; then
  echo "! $FILE is missing. The app imports it — restore it before deploying."
  exit 1
fi

# No accounts means nobody can sign in, and every endpoint answers 503. Better
# to find that out here than from the live site.
if [ ! -f "$AUTHFILE" ]; then
  echo "! $AUTHFILE is missing — nobody has run authtool.py init, so this deploy"
  echo "  would have no users. Create it with:"
  echo "      python3 scripts/authtool.py init"
  exit 1
fi

# The character class must include - and _: a key containing either used to slip
# through both the strip below and the leak check, which is the worst of both.
KEY=$(grep -o "sk-or-v1-[A-Za-z0-9_-]*" "$FILE" | head -1 || true)

if [ -n "$KEY" ]; then
  printf '%s' "$KEY" > "$BACKUP"
  chmod 600 "$BACKUP"
  # Blank the key in place, keeping the rest of the file as it is.
  sed -i.bak "s/sk-or-v1-[A-Za-z0-9_-]*//" "$FILE"
  rm -f "$FILE.bak"
  echo "✓ Key removed from $FILE (saved to $BACKUP)"
else
  echo "✓ No key in $FILE — nothing to strip"
fi

echo
echo "Checks:"

# Anything else in the shipped tree that looks like a key.
LEAKS=$(grep -rl "sk-or-v1-[A-Za-z0-9_-]\{8,\}" \
  --exclude-dir=node_modules --exclude-dir=data --exclude-dir=design \
  --exclude-dir=scripts --exclude="$BACKUP" . 2>/dev/null || true)

if [ -n "$LEAKS" ]; then
  echo "  ✗ A key is still present in:"
  echo "$LEAKS" | sed 's/^/      /'
  echo "    Remove it before deploying."
  exit 1
fi
echo "  ✓ No API key anywhere in the deployable tree"

# The signing secret is worse to leak than the API key: it mints a valid cookie
# for any user, and there is no bill arriving to tell you it happened. Every
# long value in .launchpad.auth — the secret, the salts, the hashes — is looked
# for literally, so this needs no idea of the file's shape.
AUTH_LEAKS=""
for VALUE in $(grep -o "[A-Za-z0-9_+/=-]\{24,\}" "$AUTHFILE" | sort -u); do
  HITS=$(grep -rlF "$VALUE" \
    --exclude-dir=node_modules --exclude-dir=data --exclude-dir=design \
    --exclude-dir=scripts --exclude="$BACKUP" --exclude="$AUTHFILE" . 2>/dev/null || true)
  if [ -n "$HITS" ]; then
    AUTH_LEAKS="$AUTH_LEAKS$HITS
"
  fi
done

# A secret pasted into source rather than read from the environment, whatever
# its value: quoted or bare, assigned or in a JSON object.
SECRET_ASSIGN=$(grep -rlE "AUTH_SECRET[\"']?[[:space:]]*[:=][[:space:]]*[\"']?[A-Za-z0-9_-]{20,}" \
  --exclude-dir=node_modules --exclude-dir=data --exclude-dir=design \
  --exclude-dir=scripts --exclude="$BACKUP" --exclude="$AUTHFILE" . 2>/dev/null || true)

if [ -n "$AUTH_LEAKS" ] || [ -n "$SECRET_ASSIGN" ]; then
  echo "  ✗ The signing secret or a password hash is present in:"
  printf '%s' "$AUTH_LEAKS" | sed 's/^/      /'
  if [ -n "$SECRET_ASSIGN" ]; then
    echo "$SECRET_ASSIGN" | sed 's/^/      /'
  fi
  echo "    It belongs in the host's environment, never in the tree."
  echo "    Rotate it with: python3 scripts/authtool.py rotate-secret"
  exit 1
fi
echo "  ✓ No signing secret or password hash in the deployable tree"

# LAUNCHPAD_AUTH=off is the solo-dev escape hatch and exists only in server.py
# (§7.3). If the string reaches a host, there is a code path to switch auth off
# from a dashboard. The trailing class keeps LAUNCHPAD_AUTH_SECRET, which the
# hosts must read, from tripping it.
BYPASS=$(grep -rlE "LAUNCHPAD_AUTH([^A-Za-z0-9_]|\$)" functions/ firebase/functions/ \
  --exclude-dir=node_modules 2>/dev/null || true)

if [ -n "$BYPASS" ]; then
  echo "  ✗ The local auth bypass would ship, in:"
  echo "$BYPASS" | sed 's/^/      /'
  echo "    That branch belongs in server.py alone."
  exit 1
fi
echo "  ✓ No LAUNCHPAD_AUTH bypass under functions/ or firebase/functions/"

# The three copies of the role and capability tables. Drift here is a capability
# resolving one way on server.py and another on Cloudflare, with every test green.
if OUT=$(python3 scripts/capsync.py --check 2>&1); then
  echo "  ✓ Capability tables agree — capabilities.json, capabilities.mjs, data.js"
else
  echo "  ✗ The capability tables have drifted:"
  echo "$OUT" | sed 's/^/      /'
  exit 1
fi

# authlib.py against the fixed vectors. The JavaScript twin is checked against
# the same file by tests/parity.html.
if OUT=$(python3 scripts/authcheck.py 2>&1); then
  echo "  ✓ authlib.py — $(printf '%s' "$OUT" | tail -1)"
else
  echo "  ✗ authcheck.py failed:"
  echo "$OUT" | sed 's/^/      /'
  exit 1
fi

if [ -f functions/api/ai/\[\[path\]\].js ] || [ -f firebase/functions/index.js ]; then
  echo "  ✓ Server-side AI proxy present"
else
  echo "  ! No proxy found — the assistant will have no key in production."
fi

echo
echo "Now deploy, and set the key as a server secret:"
echo "  Cloudflare Pages : Settings → Environment variables → OPENROUTER_API_KEY"
echo "  Firebase         : firebase functions:secrets:set OPENROUTER_API_KEY"
echo
echo "Then check the live site with:"
echo "  ./scripts/preflight.sh https://your-site"
