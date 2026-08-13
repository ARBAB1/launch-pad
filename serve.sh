#!/bin/sh
# Serve the app on http://localhost:8000
# ES modules need a real origin, so opening the HTML via file:// will not work.
set -e
cd "$(dirname "$0")"
exec python3 server.py "${1:-8000}"
