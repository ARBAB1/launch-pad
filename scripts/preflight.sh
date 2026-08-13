#!/bin/sh
# Check a deployed Launch Pad. Run it against the live URL after every deploy.
#
#   ./scripts/preflight.sh https://launchpad.pages.dev
#   ./scripts/preflight.sh https://my-project.web.app
#
# It tells you the things that are easy to get wrong and expensive to miss:
# a leaked key, a missing proxy, a missing data store, stale caching.

set -e
BASE="${1%/}"

if [ -z "$BASE" ]; then
  echo "Usage: ./scripts/preflight.sh https://your-site"
  exit 1
fi

pass=0
fail=0
warn=0
ok()   { echo "  ✓ $1"; pass=$((pass+1)); }
bad()  { echo "  ✗ $1"; fail=$((fail+1)); }
note() { echo "  ! $1"; warn=$((warn+1)); }

get()      { curl -fsS --max-time 20 "$BASE$1" 2>/dev/null; }
status()   { curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$BASE$1"; }
header()   { curl -sI --max-time 20 "$BASE$1" | tr -d '\r'; }

echo "Launch Pad preflight — $BASE"
echo
echo "Pages load"
for p in / /team.html /office.html; do
  code=$(status "$p")
  [ "$code" = "200" ] && ok "$p" || bad "$p returned $code"
done

echo
echo "The app's modules load"
for p in /src/ui.js /src/office/App.js /src/shared/store.js /ds/_ds_bundle.js /vendor/react.js; do
  code=$(status "$p")
  [ "$code" = "200" ] && ok "$p" || bad "$p returned $code"
done

echo
echo "No API key is being served to the public"
LEAK=""
for p in /src/office/ai.local.js /src/office/ai.js /src/office/store.js; do
  if get "$p" | grep -q "sk-or-v1-[A-Za-z0-9]\{8,\}"; then LEAK="$LEAK $p"; fi
done
if [ -n "$LEAK" ]; then
  bad "A key is downloadable from:$LEAK"
  echo "      Anyone visiting the site can take it. Run ./scripts/predeploy.sh,"
  echo "      redeploy, then rotate the key at https://openrouter.ai/keys"
else
  ok "No key in the served JavaScript"
fi

echo
echo "AI proxy"
AI=$(get /api/ai || true)
if echo "$AI" | grep -q launchpadProxy; then
  ok "/api/ai is live"
  # JSON spacing differs between hosts (Workers vs Python), so allow both.
  if echo "$AI" | tr -d ' ' | grep -q '"configured":true'; then
    ok "The server has a key"
    REPLY=$(curl -fsS --max-time 60 -X POST "$BASE/api/ai/chat/completions" \
      -H 'Content-Type: application/json' \
      -d '{"messages":[{"role":"user","content":"reply with just: ok"}]}' 2>/dev/null || true)
    if echo "$REPLY" | grep -q '"choices"'; then
      ok "A real completion came back through the proxy"
    else
      bad "The proxy did not return a completion"
      echo "      $(echo "$REPLY" | head -c 200)"
    fi
  else
    bad "The proxy has no key — set OPENROUTER_API_KEY as a server secret"
  fi
else
  note "No /api/ai. The assistant will only work if each person pastes their own"
  echo "      key into Settings → AI router, which is per-browser."
fi

echo
echo "Shared record"
ST=$(get /api/state || true)
if echo "$ST" | grep -q '"rev"'; then
  ok "/api/state is live — everyone sees the same data"
  W=$(status "/api/state/watch?rev=999999")
  { [ "$W" = "200" ] || [ "$W" = "204" ]; } && ok "/api/state/watch answers ($W)" || bad "watch returned $W"
elif echo "$ST" | grep -q "KV namespace"; then
  bad "No storage bound. Bind a KV namespace called LAUNCHPAD in Pages settings."
else
  note "No /api/state. The app still works, but each browser keeps its own copy"
  echo "      and nothing is shared between people."
fi

echo
echo "Caching"
CC=$(header /src/office/App.js | grep -i '^cache-control' || true)
case "$CC" in
  *no-cache*|*no-store*|*must-revalidate*) ok "JavaScript is revalidated ($CC)" ;;
  "") note "No Cache-Control on JS — a deploy may serve stale modules to returning users" ;;
  *) note "JS cache header is '$CC'; prefer no-cache so deploys take effect" ;;
esac

echo
echo "$pass passed, $fail failed, $warn to look at"
[ "$fail" -gt 0 ] && exit 1
exit 0
