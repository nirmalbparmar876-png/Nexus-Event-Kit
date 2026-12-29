#!/bin/bash
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "Install Node.js 20 or newer from https://nodejs.org or open your Node terminal here and run node server.cjs"
  exit 1
fi
exec node server.cjs
