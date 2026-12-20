# Deploy guide

Everything runs on free tiers: GitHub Pages (site), Cloudflare Workers + D1 + KV + Workers AI (edge API).

## 1. Site (GitHub Pages)
Settings > Pages > Deploy from branch `main` / root. The site is then live at `https://<user>.github.io/<repo>/`.
Push from Termux with `bash scripts/ship.sh "message"` (pulls, commits, pushes).

## 2. Edge API (Cloudflare Worker `kaavadi-ai`)
Resources created for you: D1 `kaavadi-db`, KV `kaavadi-kv` (see `worker/wrangler.toml`). Pick ONE deploy route:

### Route A: GitHub Actions (automatic on every push to `worker/**`)
1. Cloudflare > My Profile > API Tokens > Create Token > template **Edit Cloudflare Workers** (add D1 Edit if the deploy complains)
2. Copy your Account ID (Workers & Pages overview, right side)
3. GitHub repo > Settings > Secrets and variables > Actions > New secret: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
4. Actions tab > `deploy-worker` > Run workflow (or push any change in `worker/`)

### Route B: Cloudflare Git integration
Workers & Pages > Create > Import a repository > `kaavadi`; root directory `worker`; deploy command `npx wrangler deploy`.

### Route C: paste in the dashboard
Create Worker `kaavadi-ai`, paste `worker/index.js`, Deploy, then add Bindings: D1 `DB`, KV `KV`, Workers AI `AI`.

## 3. Secrets (all routes, once)
Worker > Settings > Variables and Secrets:
- Secret `ADMIN_TOKEN` (generate with `bash scripts/gen-token.sh`; never share or commit it)
- Optional secrets `GROQ_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`
- Variable `ALLOWED_ORIGINS` = `https://<user>.github.io` (already in `wrangler.toml`)

Check: `bash scripts/check-worker.sh https://kaavadi-ai.<subdomain>.workers.dev` must show `"d1":true,"kv":true,"ai":true`.

## 4. Connect the site
`bash scripts/set-proxy.sh https://kaavadi-ai.<subdomain>.workers.dev && bash scripts/ship.sh "Set AI proxy"`

## 5. First run in the Studio
1. Security tab: paste the admin token, Save token, **Sync knowledge to cloud**
2. Security tab: **Copy keys.json entry**, paste into `keys.json`, push (so cards verify as VERIFIED)
3. **Backup key** and store the file privately
4. AI tab: optional personal keys for Groq / Gemini / Anthropic, **Save and auto-detect models**

## Optional: Docker
`cp backend/.env.example backend/.env` then `docker compose up --build` (site on :8080, FastAPI on :8000).

## Troubleshooting
| Symptom | Fix |
|---|---|
| `/health` shows `d1:false` | Add the D1 binding named `DB` (or deploy via Route A/B which reads `wrangler.toml`) |
| 403 `origin not allowed` | `ALLOWED_ORIGINS` must be the bare origin, no path, no trailing slash |
| 401 in Studio admin actions | Token saved in Studio differs from the Worker secret |
| Verify page says UNVERIFIED | The card's signing key is missing from `keys.json` |
| Old UI after a push | Close the tab and reopen (service worker cache) |
