# Kaavadi ID Studio

Verifiable employee ID cards for Kaavadi Quick Express Delivery: full-data signed QR, numeric Code 128 barcode, role presets, employee roster with batch printing, a public verification page with camera scanner, an installable PWA and an optional AI backend (agent, RAG, photo check, Docker). Wrapped in a Spline 3D landing page.

**Live:** https://nikhil-creat.github.io/kaavadi/
**ID Studio:** https://nikhil-creat.github.io/kaavadi/studio.html
**Verify:** https://nikhil-creat.github.io/kaavadi/verify.html
**Application Link:** https://play.google.com/store/apps/details?id=com.rupeecom_yrvfwnqa.fresh

![Front and back preview](preview.png)

## Pages
```
index.html      landing page (Spline 3D hero, platform, credentials, projects, FAQ, WhatsApp contact)
studio.html     ID Studio dashboard: Card, Team, Design, AI, Security tabs + sticky live preview
verify.html     public verification page + camera scanner
assets/         app.js (studio), idcore.js (crypto, QR payload, barcode), site.js/css (landing)
assets/ai.js    browser AI engine (agent, RAG, providers, model auto-detect)
worker/         Cloudflare Worker AI proxy
backend/        optional FastAPI version of the agent
```

## How a card works
- **QR** opens `verify.html#<payload>`. The payload holds the full record (name, ID, role, level, phone, email, branch, dates), deflate-compressed and signed with ECDSA P-256. Scanning shows every detail and a status: VERIFIED, EXPIRED, UNVERIFIED or TAMPERED. No server involved.
- **QR auto-fit:** the smallest scannable QR is chosen. Dense data drops email/branch first, then phone/dates.
- **Barcode:** Code 128 numeric: ID serial, level, joined date, valid month/year, Luhn check digit.
- **NFC:** Chrome on Android can write the verify link to an NTAG215+ tag.

## Add a new employee
1. **New employee**: next ID, today's dates and one-year validity are filled automatically
2. Pick the **Designation**: level and ID code (MGR, SUP, DLP, SPT, ADM) follow. Typing the code does the reverse
3. Or paste their details into **Auto-fill**
4. Upload a photo (auto square crop), **Save**, then **Print or save as PDF**. **Print all** exports the whole roster
5. Bulk: **Import CSV** (`name,role,phone,email,branch`). Voice: say the details in English, Telugu or Hindi. **Roster insights** lists cards expiring in 30 days

## Make QR verification trusted (one-time)
1. Open the Studio. A signing key is created in your browser
2. **Copy keys.json entry**, paste it into `keys.json`, push
3. **Backup key** and keep the file private
Unknown key = UNVERIFIED. Edited data = TAMPERED.

## Landing page notes
Spline scene is lazy-loaded after page load, skipped on Save-Data or reduced motion, and has a 3D on/off toggle. Pinned `@splinetool/viewer@2.0.225` from jsDelivr.

## AI: free keys, auto-detected models
Open **ID Studio > AI assistant > AI settings** and paste any free key: [Groq](https://console.groq.com/keys), [Gemini](https://aistudio.google.com/apikey) or Anthropic (needs paid credits). Press **Save and auto-detect models**: the app asks each provider which models your key can use and picks the best one. If a model is retired later it re-detects by itself and retries. Keys stay in your browser (localStorage), so only add them on your own device.

What the AI does: tool-using agent with RAG over `backend/data/policies.md` plus your own notes (AI settings > Custom knowledge), card validation, auto-fill of new joiners from text or voice, and an optional vision review of ID photos (Gemini or Claude). Providers fall back to each other automatically.

### Public AI for visitors without exposing keys (free)
Deploy `worker/index.js` as a Cloudflare Worker, add your keys as secrets, and set `KAAVADI_PROXY` in `config.js`. Visitors then get the landing-page "Ask AI" assistant while the keys stay on Cloudflare. Origin check, input limits and rate limiting are built in.
1. dash.cloudflare.com > Workers & Pages > Create > Hello World > Deploy, then Edit code, paste `worker/index.js`, Deploy
2. Settings > Variables and Secrets: add secrets `GROQ_API_KEY`, `GEMINI_API_KEY` (and `ANTHROPIC_API_KEY`), plus variable `ALLOWED_ORIGINS` = `https://nikhil-creat.github.io`
3. Copy the `*.workers.dev` URL into `config.js` as `KAAVADI_PROXY`, push

### Optional self-hosted backend
`backend/` is a FastAPI version of the same agent (Docker, Render blueprint). Set `KAAVADI_API` in `config.js` to use it.

## Role templates
Each role has its own colours and footer tag (Manager slate, Supervisor teal, Delivery Partner green and orange, Support indigo, Admin crimson). Edit them in **Card templates by role**: pick a role, change colours or tag, or apply a preset. Add custom roles with their own ID code and level. Templates and roles travel with **Export roster**.

## Tests
```
node tests/unit.js                 # idcore, AI engine, Worker (no dependencies)
pytest backend -q                  # FastAPI backend
npm i --no-save puppeteer-core @sparticuz/chromium
python3 -m http.server 8765 &      # then:
node tests/e2e.js                  # 55 real-browser checks: forms, templates, roster, CSV, AI (mocked), print PDFs, verify flow, responsive
```
GitHub Actions runs these on every push (`.github/workflows/test.yml`).

## Security
Keys stay on the server. The signing key stays in your browser. Rate limit and upload caps protect the API. All user data is rendered with escaping.

## License
MIT
