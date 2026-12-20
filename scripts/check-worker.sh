#!/usr/bin/env bash
# Usage: bash scripts/check-worker.sh https://kaavadi-ai.23641a05k6.workers.dev
url="${1%/}"; [ -n "$url" ] || { echo "Usage: $0 <worker url>"; exit 1; }
echo "GET $url/health"; curl -s -m 15 "$url/health"; echo
