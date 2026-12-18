import io, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fastapi.testclient import TestClient
from PIL import Image
import numpy as np
from app.main import app, search_policies, validate_card

c = TestClient(app)

def test_health_and_knowledge_base():
    j = c.get("/api/health").json()
    assert j["ok"] and j["knowledge_chunks"] >= 5

def test_rag_search_finds_policy():
    assert search_policies("lost ID card report")[0]["source"] == "policies.md"

def test_validate_card():
    good = {"phone": "6300556301", "email": "a@b.co", "empId": "KVD-MGR-001", "issued": "15/12/2026", "valid": "14/12/2027", "name": "N"}
    assert validate_card(good)["ok"]
    assert len(validate_card({"phone": "1", "email": "x", "empId": "b", "name": ""})["issues"]) >= 4

def test_chat_and_extract_need_a_key(monkeypatch):
    for k in ("GROQ_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY"):
        monkeypatch.delenv(k, raising=False)
    assert c.post("/api/chat", json={"message": "hi"}).status_code == 503
    assert c.post("/api/extract", json={"text": "Ravi Kumar"}).status_code == 503

def test_chat_rejects_empty_message():
    assert c.post("/api/chat", json={"message": ""}).status_code == 422

def test_photo_check_scores_an_image_and_rejects_junk():
    rng = np.random.default_rng(1)
    img = Image.fromarray((rng.random((600, 600)) * 255).astype("uint8")).convert("RGB")
    buf = io.BytesIO(); img.save(buf, "JPEG")
    r = c.post("/api/photo-check", files={"file": ("p.jpg", buf.getvalue(), "image/jpeg")})
    assert r.status_code == 200 and len(r.json()["checks"]) == 5
    assert c.post("/api/photo-check", files={"file": ("x.txt", b"not an image", "text/plain")}).status_code == 400
