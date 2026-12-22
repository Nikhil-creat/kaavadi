# Changelog

## 9.0
- Light / Dark / System theme on every page (matches the Kaavadi app), brand presets Kaavadi Red and Brand Green
- Optional vehicle number: validated, printed on the card instead of branch, signed into the QR, shown on the verify page
- Verify page in English or Telugu (status, labels and report link)
- Landing: "The Kaavadi app" section (services and app features), palette entry, nav link
- 81 real-browser checks, 38 unit tests, link and asset integrity test

## 8.0 master
- GitHub Actions auto-deploy for the Cloudflare Worker, Termux helper scripts, deploy/architecture/security docs
- Verify page: "Report this card" link for any non-verified result
- PWA shortcuts (New card, Team, Verify), minimal CSP, link and asset integrity test

## 7.0
- Cloudflare edge: revocation, scan log, semantic RAG (embeddings in D1), CNN photo check, Workers AI fallback, KV rate limiting

## 6.0
- Premium Studio dashboard (tabs, sticky preview), roster list, A4 sheet print, toasts, QR scan self-test, e2e suite

## 5.0
- Browser AI engine (Groq, Gemini, Anthropic) with model auto-detect, role templates, custom roles, CSV import

## 4.0 and earlier
- Spline landing page, signed full-data QR, Code 128 barcode, roster, verify page, PWA
