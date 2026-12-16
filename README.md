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
studio.html     ID Studio: generator, roster, AI assistant, photo check
verify.html     public verification page + camera scanner
assets/         app.js (studio), idcore.js (crypto, QR payload, barcode), site.js/css (landing)
backend/        FastAPI: /api/chat (agent + RAG), /api/extract, /api/photo-check, /api/health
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

## Make QR verification trusted (one-time)
1. Open the Studio. A signing key is created in your browser
2. **Copy keys.json entry**, paste it into `keys.json`, push
3. **Backup key** and keep the file private
Unknown key = UNVERIFIED. Edited data = TAMPERED.

## Landing page notes
Spline scene is lazy-loaded after page load, skipped on Save-Data or reduced motion, and has a 3D on/off toggle. Pinned `@splinetool/viewer@2.0.225` from jsDelivr.

## AI backend (optional)
- Agentic AI: ReAct-style loop (max 4 steps) with `search_policies` and `validate_card`
- RAG: TF-IDF retrieval over `backend/data/*.md` (SAMPLE policies, edit them)
- Photo check: 3x3 Laplacian and Sobel convolutions (not a trained network)
- LLMs: Groq, Gemini or Anthropic from your keys, with fallback. Groq and Gemini have free tiers

Local: `cp backend/.env.example backend/.env`, add a key, `docker compose up --build` (web :8080, API :8000).
Deploy: Render > New > Blueprint (`render.yaml`), then set the API URL in `config.js`.

## Security
Keys stay on the server. The signing key stays in your browser. Rate limit and upload caps protect the API. All user data is rendered with escaping.

## License
MIT
