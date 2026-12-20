# Architecture

```
Browser (GitHub Pages)                                  Cloudflare (free tier)
  index.html  landing + Spline 3D + Ask AI               Worker kaavadi-ai
  studio.html ID Studio (Card, Team, Design, AI, Security)   /llm            LLM proxy (Groq, Gemini, Anthropic, Workers AI)
  verify.html public verification + scanner                 /status/:id, /scan  revocation check + scan log   -> D1
  assets/idcore.js  payload, ECDSA, Code 128                /kb/search, /admin/kb  semantic RAG (bge embeddings) -> D1
  assets/ai.js      agent loop, RAG, model auto-detect      /vision/check    CNN (detr-resnet-50, resnet-50)
  sw.js             offline PWA                             KV: rate limiting
```

**Card data flow:** Studio builds a compact record, deflate-compresses it, signs it with an ECDSA P-256 key kept in the browser, and encodes `verify.html#<payload>` in the QR. The verify page decodes and checks the signature against `keys.json` entirely on the device. With a Worker configured it also asks `/status/:id` (revoked?) and logs the result.

**Barcode:** Code 128 (subset C) of 18 digits: serial(6) level(1) joined DDMMYY(6) valid MMYY(4) Luhn(1).

**QR auto-fit:** three payload tiers (full, no email/branch, minimal); the first tier whose QR is at most version 15 is used.

**AI:** one agent (ReAct loop, max 4 steps, tools `search_policies` and `validate_card`) with three transports: personal keys in the browser, the Worker proxy, or the optional FastAPI backend. Models are auto-detected per provider and self-heal when a model is retired.

**Optional backend:** `backend/` (FastAPI + Docker) mirrors the agent for self-hosting.
