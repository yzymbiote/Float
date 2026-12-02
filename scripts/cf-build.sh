#!/usr/bin/env bash
# Cloudflare Pages build step (Build command: bash scripts/cf-build.sh, output directory: site).
# Scrambles the site's JavaScript before it is published: comments removed, names shortened, whitespace
# squeezed. The site works exactly the same; the published code is just very hard to read or reuse.
# Runs on Cloudflare's throwaway copy of the repo, so the readable source in git is untouched.
set -euo pipefail
cd "$(dirname "$0")/../site"
TERSER="npx --yes terser@5.31.6"
n=0
for f in assets/*.js; do
  $TERSER "$f" --compress passes=2 --mangle --toplevel --comments false --output "$f"
  n=$((n + 1))
done
echo "Scrambled $n JavaScript files."
