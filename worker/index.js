// Kaavadi AI proxy for Cloudflare Workers (free tier). Keys live in Worker secrets, never in the browser.
const DEF = { groq: "llama-3.3-70b-versatile", gemini: "gemini-2.5-flash", anthropic: "claude-haiku-5-5" };
const ORDER = ["groq", "gemini", "anthropic"];
const hits = new Map();
const auto = {};
const nums = (id) => (id.replace(/-\d{8}$/, "").match(/\d+/g) || []).map(Number);
const desc = (a, b) => { const x = nums(a), y = nums(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (y[i] || 0) - (x[i] || 0); if (d) return d; } return 0; };
async function detect(p, env) {
  const key = env[p.toUpperCase() + "_API_KEY"]; let ids;
  if (p === "groq") ids = (await (await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: "Bearer " + key } })).json()).data.map((m) => m.id).filter((i) => !/whisper|tts|guard|embed|distil|compound|orpheus|prompt/i.test(i));
  else if (p === "gemini") ids = (await (await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": key } })).json()).models.filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => m.name.replace(/^models\//, ""));
  else ids = (await (await fetch("https://api.anthropic.com/v1/models?limit=100", { headers: { "x-api-key": key, "anthropic-version": "2023-06-01" } })).json()).data.map((m) => m.id);
  const pref = { groq: [/llama-3\.3-70b/, /llama-4-(maverick|scout)/, /gpt-oss-120b/, /llama-3\.1-70b/, /qwen/, /llama-3\.1-8b/], gemini: [/^gemini-\d+(\.\d+)?-flash$/, /flash/], anthropic: [/haiku/, /sonnet/] }[p];
  for (const re of pref) { const f = ids.filter((i) => re.test(i) && !/lite|image|tts|live|thinking|exp|audio/.test(i)).sort(desc); if (f.length) return (auto[p] = f[0]); }
  return (auto[p] = ids[0]);
}

const json = (o, h, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json" } });
const have = (env) => ORDER.filter((p) => env[p.toUpperCase() + "_API_KEY"]);

async function call(p, env, system, msgs, image, retried) {
  try { return await call1(p, env, system, msgs, image); }
  catch (e) { if (!retried && /(400|404)$/.test(e.message)) { await detect(p, env); return call(p, env, system, msgs, image, true); } throw e; }
}
async function call1(p, env, system, msgs, image) {
  const key = env[p.toUpperCase() + "_API_KEY"], model = env[p.toUpperCase() + "_MODEL"] || auto[p] || DEF[p], last = msgs.length - 1;
  let r, j;
  if (p === "groq") {
    if (image) throw new Error("no vision");
    r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ model, temperature: 0.2, messages: [{ role: "system", content: system }, ...msgs] }) });
    if (!r.ok) throw new Error("groq " + r.status); j = await r.json(); return j.choices[0].message.content;
  }
  if (p === "gemini") {
    const contents = msgs.map((x, i) => ({ role: x.role === "user" ? "user" : "model",
      parts: [{ text: x.content }, ...(image && i === last && x.role === "user" ? [{ inline_data: { mime_type: image.mime, data: image.b64 } }] : [])] }));
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents }) });
    if (!r.ok) throw new Error("gemini " + r.status); j = await r.json(); return j.candidates[0].content.parts[0].text;
  }
  r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 700, system, messages: msgs.map((x, i) => image && i === last && x.role === "user"
      ? { role: "user", content: [{ type: "image", source: { type: "base64", media_type: image.mime, data: image.b64 } }, { type: "text", text: x.content }] } : x) }) });
  if (!r.ok) throw new Error("anthropic " + r.status); j = await r.json(); return j.content[0].text;
}

export default {
  async fetch(req, env) {
    const allowed = (env.ALLOWED_ORIGINS || "https://nikhil-creat.github.io").split(",").map((s) => s.trim());
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0], "Access-Control-Allow-Methods": "POST,GET,OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" };
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (url.pathname === "/health") return json({ ok: true, providers: have(env) }, cors);
    if (req.method !== "POST" || url.pathname !== "/llm") return json({ error: "not found" }, cors, 404);
    if (!allowed.includes(origin)) return json({ error: "origin not allowed" }, cors, 403);
    const ip = req.headers.get("CF-Connecting-IP") || "x", now = Date.now();
    const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
    if (arr.length >= Number(env.RATE_LIMIT_PER_MIN || 20)) return json({ error: "Too many requests, try again in a minute" }, cors, 429);
    hits.set(ip, [...arr, now]);
    let b; try { b = await req.json(); } catch { return json({ error: "bad json" }, cors, 400); }
    const msgs = Array.isArray(b.messages) ? b.messages.slice(-12) : [];
    if (!msgs.length || typeof b.system !== "string" || b.system.length > 4000 ||
        msgs.some((m) => !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 3000)) return json({ error: "invalid request" }, cors, 400);
    const img = b.image && typeof b.image.b64 === "string" && b.image.b64.length < 1500000 && /^image\/(jpeg|png|webp)$/.test(b.image.mime) ? b.image : null;
    const avail = have(env);
    if (!avail.length) return json({ error: "No API key configured on the Worker" }, cors, 503);
    const order = avail.includes(b.provider) ? [b.provider, ...avail.filter((p) => p !== b.provider)] : avail;
    for (const p of order) { try { return json({ text: await call(p, env, b.system, msgs, img), provider: p }, cors); } catch (e) { /* try next */ } }
    return json({ error: "All AI providers failed" }, cors, 502);
  },
};
