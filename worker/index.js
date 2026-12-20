// Kaavadi edge API for Cloudflare Workers.
// LLM proxy (Groq, Gemini, Anthropic, Workers AI), card revocation + scan log (D1), semantic RAG (Workers AI embeddings + D1),
// CNN photo check (Workers AI), KV rate limiting. Secrets and bindings are configured in the dashboard, never in the browser.
const DEF = { groq: "llama-3.3-70b-versatile", gemini: "gemini-2.5-flash", anthropic: "claude-haiku-5-5" };
const ORDER = ["groq", "gemini", "anthropic", "cloudflare"];
const EMB = "@cf/baai/bge-base-en-v1.5";
const mem = new Map();
const auto = {};
const nums = (id) => (id.replace(/-\d{8}$/, "").match(/\d+/g) || []).map(Number);
const desc = (a, b) => { const x = nums(a), y = nums(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (y[i] || 0) - (x[i] || 0); if (d) return d; } return 0; };
const json = (o, h, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
const have = (env) => ORDER.filter((p) => (p === "cloudflare" ? env.AI : env[p.toUpperCase() + "_API_KEY"]));

async function detect(p, env) {
  const key = env[p.toUpperCase() + "_API_KEY"]; let ids;
  if (p === "groq") ids = (await (await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + key } })).json()).data.map((m) => m.id).filter((i) => !/whisper|tts|guard|embed|distil|compound|orpheus|prompt/i.test(i));
  else if (p === "gemini") ids = (await (await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } })).json()).models.filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => m.name.replace(/^models\//, ""));
  else ids = (await (await fetch("https://api.anthropic.com/v1/models?limit=100", { headers: { "x-api-key": key, "anthropic-version": "2023-06-01" } })).json()).data.map((m) => m.id);
  const pref = { groq: [/llama-3\.3-70b/, /llama-4-(maverick|scout)/, /gpt-oss-120b/, /llama-3\.1-70b/, /qwen/, /llama-3\.1-8b/], gemini: [/^gemini-\d+(\.\d+)?-flash$/, /flash/], anthropic: [/haiku/, /sonnet/] }[p];
  for (const re of pref) { const f = ids.filter((i) => re.test(i) && !/lite|image|tts|live|thinking|exp|audio/.test(i)).sort(desc); if (f.length) return (auto[p] = f[0]); }
  return (auto[p] = ids[0]);
}
async function call(p, env, system, msgs, image, retried) {
  try { return await call1(p, env, system, msgs, image); }
  catch (e) { if (!retried && p !== "cloudflare" && /(400|404)$/.test(e.message)) { await detect(p, env); return call(p, env, system, msgs, image, true); } throw e; }
}
async function call1(p, env, system, msgs, image) {
  if (p === "cloudflare") {
    if (image) throw new Error("no vision");
    const r = await env.AI.run(env.CF_LLM_MODEL || "@cf/meta/llama-3.1-8b-instruct", { messages: [{ role: "system", content: system }, ...msgs] });
    const t = r && (r.response || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content));
    if (!t) throw new Error("cloudflare empty"); return String(t);
  }
  const key = env[p.toUpperCase() + "_API_KEY"], model = env[p.toUpperCase() + "_MODEL"] || auto[p] || DEF[p], last = msgs.length - 1;
  let r, j;
  if (p === "groq") {
    if (image) throw new Error("no vision");
    r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key }, body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: "system", content: system }, ...msgs] }) });
    if (!r.ok) throw new Error("groq " + r.status); j = await r.json(); return j.choices[0].message.content;
  }
  if (p === "gemini") {
    const contents = msgs.map((x, i) => ({ role: x.role === "user" ? "user" : "model", parts: [{ text: x.content }, ...(image && i === last && x.role === "user" ? [{ inline_data: { mime_type: image.mime, data: image.b64 } }] : [])] }));
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }) });
    if (!r.ok) throw new Error("gemini " + r.status); j = await r.json(); return j.candidates[0].content.parts[0].text;
  }
  r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 700, system, messages: msgs.map((x, i) => image && i === last && x.role === "user" ? { role: "user", content: [{ type: "image", source: { type: "base64", media_type: image.mime, data: image.b64 } }, { type: "text", text: x.content }] } : x) }) });
  if (!r.ok) throw new Error("anthropic " + r.status); j = await r.json(); return j.content[0].text;
}
async function limited(env, ip, bucket, max) {
  const k = "rl:" + bucket + ":" + ip + ":" + Math.floor(Date.now() / 60000);
  if (env.KV) { const n = Number(await env.KV.get(k)) || 0; if (n >= max) return true; await env.KV.put(k, String(n + 1), { expirationTtl: 120 }); return false; }
  const now = Date.now(), arr = (mem.get(k.slice(0, -String(Math.floor(now / 60000)).length)) || []).filter((t) => now - t < 60000);
  const key = "rl:" + bucket + ":" + ip; const a2 = (mem.get(key) || []).filter((t) => now - t < 60000);
  if (a2.length >= max) return true; mem.set(key, [...a2, now]); return false;
}
const same = (a, b) => { a = String(a || ""); b = String(b || ""); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };
const dot = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / (Math.sqrt(x * y) || 1); };
async function embed(env, texts) { const r = await env.AI.run(EMB, { text: texts }); if (!r || !r.data || r.data.length !== texts.length) throw new Error("embedding failed"); return r.data; }
const EMP = /^[A-Z0-9][A-Z0-9-]{2,24}$/;

export default {
  async fetch(req, env) {
    const allowed = (env.ALLOWED_ORIGINS || "https://nikhil-creat.github.io").split(",").map((s) => s.trim());
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0], "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type,Authorization", Vary: "Origin" };
    const url = new URL(req.url), path = url.pathname, ip = req.headers.get("CF-Connecting-IP") || "x";
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (path === "/health") return json({ ok: true, providers: have(env), d1: !!env.DB, kv: !!env.KV, ai: !!env.AI }, cors);
    if (!allowed.includes(origin)) return json({ error: "origin not allowed" }, cors, 403);
    const per = Number(env.RATE_LIMIT_PER_MIN || 20);
    const body = async () => { try { return await req.json(); } catch { return null; } };
    const admin = async () => { if (await limited(env, ip, "adm", 10)) return json({ error: "Too many attempts" }, cors, 429); const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""); return env.ADMIN_TOKEN && same(t, env.ADMIN_TOKEN) ? null : json({ error: "unauthorized" }, cors, 401); };

    /* --- public: revocation status and scan log --- */
    let m;
    if (req.method === "GET" && (m = path.match(/^\/status\/([A-Za-z0-9-]{3,25})$/))) {
      if (!env.DB) return json({ revoked: false, available: false }, cors);
      if (await limited(env, ip, "st", 60)) return json({ error: "Too many requests" }, cors, 429);
      const id = m[1].toUpperCase(), r = await env.DB.prepare("SELECT 1 AS x FROM revocations WHERE emp_id = ?").bind(id).first();
      return json({ id, revoked: !!r, available: true }, cors);
    }
    if (req.method === "POST" && path === "/scan") {
      if (!env.DB) return json({ ok: false }, cors);
      if (await limited(env, ip, "sc", 60)) return json({ error: "Too many requests" }, cors, 429);
      const b = await body(), id = String((b && b.id) || "").toUpperCase();
      if (!EMP.test(id) || !["VERIFIED", "EXPIRED", "UNVERIFIED", "TAMPERED", "REVOKED"].includes(b.result)) return json({ error: "invalid" }, cors, 400);
      await env.DB.prepare("INSERT INTO scans (emp_id, result, ts) VALUES (?, ?, ?)").bind(id, b.result, new Date().toISOString()).run();
      if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM scans WHERE id < (SELECT MAX(id) - 5000 FROM scans)").run();
      return json({ ok: true }, cors);
    }
    /* --- admin: revoke, restore, list, scan stats, knowledge base --- */
    if (path.startsWith("/admin/")) {
      const bad = await admin(); if (bad) return bad;
      if (!env.DB) return json({ error: "D1 not bound" }, cors, 503);
      if (req.method === "GET" && path === "/admin/revoked") return json({ revoked: (await env.DB.prepare("SELECT emp_id, reason, revoked_at FROM revocations ORDER BY revoked_at DESC LIMIT 200").all()).results }, cors);
      if (req.method === "GET" && path === "/admin/scans") {
        const recent = (await env.DB.prepare("SELECT emp_id, result, ts FROM scans ORDER BY id DESC LIMIT 25").all()).results;
        const stats = (await env.DB.prepare("SELECT result, COUNT(*) AS n FROM scans GROUP BY result").all()).results;
        return json({ recent, stats }, cors);
      }
      if (req.method === "POST" && (path === "/admin/revoke" || path === "/admin/restore")) {
        const b = await body(), id = String((b && b.id) || "").toUpperCase();
        if (!EMP.test(id)) return json({ error: "invalid id" }, cors, 400);
        if (path === "/admin/revoke") await env.DB.prepare("INSERT OR REPLACE INTO revocations (emp_id, reason, revoked_at) VALUES (?, ?, ?)").bind(id, String(b.reason || "").slice(0, 120), new Date().toISOString()).run();
        else await env.DB.prepare("DELETE FROM revocations WHERE emp_id = ?").bind(id).run();
        return json({ ok: true, id, revoked: path === "/admin/revoke" }, cors);
      }
      if (req.method === "POST" && path === "/admin/kb") {
        if (!env.AI) return json({ error: "AI not bound" }, cors, 503);
        const b = await body(), ch = Array.isArray(b && b.chunks) ? b.chunks.slice(0, 60).filter((c) => c && typeof c.text === "string" && c.text.length > 20 && c.text.length < 3000) : [];
        if (!ch.length) return json({ error: "no chunks" }, cors, 400);
        const vec = await embed(env, ch.map((c) => c.text.slice(0, 2000)));
        await env.DB.prepare("DELETE FROM kb_chunks").run();
        const ts = new Date().toISOString();
        await env.DB.batch(ch.map((c, i) => env.DB.prepare("INSERT INTO kb_chunks (source, text, embedding, updated_at) VALUES (?, ?, ?, ?)").bind(String(c.source || "notes").slice(0, 60), c.text, JSON.stringify(vec[i]), ts)));
        return json({ ok: true, chunks: ch.length }, cors);
      }
      return json({ error: "not found" }, cors, 404);
    }
    /* --- semantic RAG search --- */
    if (req.method === "GET" && path === "/kb/search") {
      if (!env.DB || !env.AI) return json({ results: [], available: false }, cors);
      if (await limited(env, ip, "kb", per)) return json({ error: "Too many requests" }, cors, 429);
      const q = (url.searchParams.get("q") || "").slice(0, 300); if (q.length < 2) return json({ results: [] }, cors);
      const rows = (await env.DB.prepare("SELECT source, text, embedding FROM kb_chunks").all()).results;
      if (!rows.length) return json({ results: [], available: true }, cors);
      const qv = (await embed(env, [q]))[0];
      const res = rows.map((r) => ({ source: r.source, text: r.text.slice(0, 700), score: Math.round(dot(qv, JSON.parse(r.embedding)) * 1000) / 1000 })).filter((r) => r.score > 0.45).sort((a, b) => b.score - a.score).slice(0, 3);
      return json({ results: res, available: true }, cors);
    }
    /* --- CNN photo check (Workers AI) --- */
    if (req.method === "POST" && path === "/vision/check") {
      if (!env.AI) return json({ available: false }, cors);
      if (await limited(env, ip, "vi", per)) return json({ error: "Too many requests" }, cors, 429);
      const b = await body(), im = b && b.image;
      if (!im || !/^image\/(jpeg|png|webp)$/.test(im.mime) || typeof im.b64 !== "string" || im.b64.length > 1500000) return json({ error: "invalid image" }, cors, 400);
      const bytes = Uint8Array.from(atob(im.b64), (c) => c.charCodeAt(0));
      const out = { available: true };
      try {
        let det = null;
        for (const input of [bytes, { image: Array.from(bytes) }]) { try { const r = await env.AI.run(env.CF_DETECT_MODEL || "@cf/facebook/detr-resnet-50", input); if (Array.isArray(r)) { det = r; break; } } catch (e) { /* try next input shape */ } }
        if (det) { const people = det.filter((d) => d.label === "person" && d.score > 0.6); out.persons = people.length; out.box = people[0] && people[0].box ? people[0].box : null; out.objects = [...new Set(det.filter((d) => d.score > 0.6).map((d) => d.label))].slice(0, 8); }
        else out.detector = "unavailable";
      } catch (e) { out.detector = "error"; }
      try { const c = await env.AI.run("@cf/microsoft/resnet-50", bytes); if (Array.isArray(c)) out.classes = c.slice(0, 3).map((x) => ({ label: x.label, score: Math.round(x.score * 1000) / 1000 })); } catch (e) { /* optional */ }
      return json(out, cors);
    }
    /* --- LLM proxy --- */
    if (req.method !== "POST" || path !== "/llm") return json({ error: "not found" }, cors, 404);
    if (await limited(env, ip, "llm", per)) return json({ error: "Too many requests, try again in a minute" }, cors, 429);
    const b = await body(); if (!b) return json({ error: "bad json" }, cors, 400);
    const msgs = Array.isArray(b.messages) ? b.messages.slice(-12) : [];
    if (!msgs.length || typeof b.system !== "string" || b.system.length > 4000 || msgs.some((x) => !["user", "assistant"].includes(x.role) || typeof x.content !== "string" || x.content.length > 3000)) return json({ error: "invalid request" }, cors, 400);
    const img = b.image && typeof b.image.b64 === "string" && b.image.b64.length < 1500000 && /^image\/(jpeg|png|webp)$/.test(b.image.mime) ? b.image : null;
    const avail = have(env);
    if (!avail.length) return json({ error: "No AI provider configured on the Worker" }, cors, 503);
    const order = avail.includes(b.provider) ? [b.provider, ...avail.filter((p) => p !== b.provider)] : avail;
    for (const p of order) { try { return json({ text: await call(p, env, b.system, msgs, img), provider: p }, cors); } catch (e) { /* try next */ } }
    return json({ error: "All AI providers failed" }, cors, 502);
  },
};
