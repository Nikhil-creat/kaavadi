# Kaavadi 

Employee ID card generator for Kaavadi Quick Express Delivery: signed full-data QR, numeric Code 128 barcode, role presets, employee roster with batch printing, a public verification page with camera scanner, installable PWA, plus an optional AI backend (agent, RAG, photo check, Docker).

**Live:** https://nikhil-creat.github.io/kaavadi-id-card/  |  **Verify page:** `/verify.html`

**Application Link:** https://play.google.com/store/apps/details?id=com.rupeecom_yrvfwnqa.fresh

![Front and back preview](preview.png)

## How a card works
- **QR** opens `verify.html#<payload>`. The payload holds the full employee record (name, ID, role, level, phone, email, branch, dates), compressed with deflate and signed with ECDSA P-256. Scanning shows every detail plus a status: VERIFIED, EXPIRED, UNVERIFIED or TAMPERED. No server, nothing leaves the phone.
- **QR auto-fit:** the generator picks the smallest QR that still scans. If the data is too dense it drops email/branch first, then phone/dates, and tells you which tier it used.
- **Barcode** is Code 128 (numeric, compact): ID serial, level, joined date, valid month/year and a Luhn check digit. Scan it with the verify page to decode.
- **NFC:** on Chrome for Android the "Write NFC tag" button writes the verify link to a tag (NTAG215 or larger).

## Add a new employee (30 seconds)
1. Press **New employee**: the next ID, today's dates and a one-year validity are filled automatically
2. Pick the **Designation**: level and the ID code (MGR, SUP, DLP, SPT, ADM) change by themselves. Typing a code in the ID does the reverse
3. Or paste their details in **Auto-fill** (name, role, phone, email, branch are detected)
4. Upload a photo (auto square crop), press **Save**, then **Print or save as PDF**
5. **Print all** makes a PDF of every saved employee. **Export roster** backs everything up as JSON

## Make QR verification trusted (one-time)
The first time you open the generator it creates a signing key in your browser.
1. Press **Copy keys.json entry** and paste it inside `keys.json` in this repo (keep valid JSON), push
2. Press **Backup key** and keep that file private. It is the only way to sign cards from another device
Cards signed by a key that is not in `keys.json` show "UNVERIFIED". Edited QR data shows "TAMPERED".

## Edit the look
Card layout and colours: `.card`, `.front`, `.back` CSS in `index.html`. Card text: `cardsHTML()` in `assets/app.js`. Roles: `ROLES` in `assets/app.js`.

## Optional AI backend
```
index.html + verify.html + assets/      frontend (works without the backend)
backend/app/main.py                     FastAPI: /api/chat (agent + RAG), /api/extract, /api/photo-check, /api/health
backend/data/*.md                       RAG knowledge base (SAMPLE policies, edit them)
```
- Agentic AI: ReAct-style loop (max 4 steps) with tools `search_policies` and `validate_card`
- RAG: TF-IDF retrieval over markdown, answers cite the file
- Photo check: 3x3 Laplacian and Sobel convolutions (not a trained network; swap in a PyTorch/ONNX model to upgrade)
- LLMs: Groq, Gemini or Anthropic from your keys, with fallback. Groq and Gemini have free tiers; Anthropic needs paid credits

Local: `cp backend/.env.example backend/.env`, add a key, `docker compose up --build` (web :8080, API :8000).
Deploy: Render > New > Blueprint (reads `render.yaml`), then put the API URL in `config.js`.

## Security notes
API keys stay on the server. The signing key stays in your browser (back it up). Rate limit and upload caps protect the API.

## License
MIT
