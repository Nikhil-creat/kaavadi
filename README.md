# Kaavadi ID Studio

Employee ID card generator for Kaavadi Quick Express Delivery, upgraded into a small full-stack platform: **AI assistant, agentic AI, RAG, CNN-style photo check, Docker**.

**Live demo:** https://nikhil-creat.github.io/kaavadi-id-card/
**Application Link:** https://play.google.com/store/apps/details?id=com.rupeecom_yrvfwnqa.fresh
![Front and back preview](preview.png)

## Architecture
```
index.html + config.js + assets/     frontend (header, generator, AI assistant, photo check, features, hiring, footer)
backend/app/main.py                  FastAPI: /api/chat, /api/photo-check, /api/health
backend/data/*.md                    RAG knowledge base (SAMPLE policies, edit them)
backend/Dockerfile, docker-compose.yml, .env.example
sample/                              example PDF
```
- **Agentic AI:** ReAct-style loop (max 4 steps) with tools `search_policies` and `validate_card`
- **RAG:** TF-IDF retrieval over markdown chunks, answers cite the source file
- **CNN-style vision:** 3x3 Laplacian and Sobel convolutions score the photo (not a trained network; swap `photo_check` for a PyTorch/ONNX model to upgrade)
- **LLMs:** Groq, Gemini or Anthropic, auto-detected from keys, with fallback. Groq and Gemini have free tiers; Anthropic API needs paid credits
- **Security:** keys only on the server, rate limit, 6 MB upload cap, tool output treated as data

## Run locally with Docker
```
cp backend/.env.example backend/.env   # add at least one API key
docker compose up --build
```
Web: http://localhost:8080  API: http://localhost:8000/api/health

## Deploy
1. Frontend: GitHub Pages (Settings > Pages > `main` / root)
2. Backend: Render > New > Blueprint, pick this repo (it reads `render.yaml`), paste your API keys when asked
3. Put the backend URL in `config.js` and push

## Without the backend
The ID card generator works offline; AI sections show "offline".

## License
MIT
