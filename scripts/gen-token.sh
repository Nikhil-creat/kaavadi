#!/usr/bin/env bash
# Prints a strong random ADMIN_TOKEN. Paste it into Cloudflare (Worker > Settings > Secrets). Do not share it or commit it.
openssl rand -hex 24
