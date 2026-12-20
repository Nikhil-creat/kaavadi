#!/usr/bin/env bash
# Usage: bash scripts/ship.sh "commit message"   (pull, commit, push in one go)
set -e
msg="${1:-Update}"
git pull --rebase --autostash
git add -A
if git diff --cached --quiet; then echo "Nothing to commit"; else git commit -m "$msg"; fi
git push
