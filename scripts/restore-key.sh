#!/bin/sh
# Put your local development key back after a deploy.
#
#   ./scripts/restore-key.sh              # from .ai.key.backup
#   ./scripts/restore-key.sh sk-or-v1-…   # or paste one

set -e
cd "$(dirname "$0")/.."

FILE="src/office/ai.local.js"
KEY="$1"

if [ -z "$KEY" ] && [ -f .ai.key.backup ]; then
  KEY=$(cat .ai.key.backup)
fi

if [ -z "$KEY" ]; then
  echo "No key given and no .ai.key.backup found."
  echo "Usage: ./scripts/restore-key.sh sk-or-v1-…"
  exit 1
fi

sed -i.bak "s|export const OPENROUTER_KEY = '.*';|export const OPENROUTER_KEY = '$KEY';|" "$FILE"
rm -f "$FILE.bak"
echo "✓ Local key restored in $FILE"
echo "  Remember to run ./scripts/predeploy.sh again before your next deploy."
