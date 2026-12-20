#!/usr/bin/env bash
# Usage: bash scripts/set-proxy.sh https://kaavadi-ai.23641a05k6.workers.dev
set -e
url="${1%/}"
case "$url" in https://*.*) ;; *) echo "Give a full https URL"; exit 1;; esac
case "$url" in *[\"\ \'\\]*) echo "Invalid characters in URL"; exit 1;; esac
cat > config.js <<CFG
// Optional AI transports. Leave empty to use keys saved in the browser (Studio > AI settings).
window.KAAVADI_PROXY = "$url";
window.KAAVADI_API = "";
CFG
echo "config.js now points to $url"
cat config.js
