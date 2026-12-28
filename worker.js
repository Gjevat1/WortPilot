// WortPilot V004 – Cloudflare Worker (Server-Proxy)
// 1) In Cloudflare Workers -> Settings -> Variables and Secrets:
//    Secret GEMINI_API_KEY = dein Gemini-Schlüssel
//    Variable GEMINI_MODEL = gemini-flash-lite-latest
// 2) Deploy this Worker and set the WortPilot endpoint to:
//    https://DEIN-WORKER.workers.dev/api/generate
// 3) Do not put GEMINI_API_KEY in index.html, app.js or GitHub.
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Admin-Password",
      "Content-Type": "application/json"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/api/generate") {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: cors });
    }
    if (!env.GEMINI_API_KEY) return new Response(JSON.stringify({ error: "Server key is not configured" }), { status: 503, headers: cors });
    try {
      const body = await request.json();
      const prompt = String(body.prompt || "").slice(0, 30000);
      const model = String(env.GEMINI_MODEL || "gemini-flash-lite-latest");
      if (!prompt) return new Response(JSON.stringify({ error: "Prompt is required" }), { status: 400, headers: cors });
      const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.65 } })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return new Response(JSON.stringify({ error: data?.error?.message || "Gemini request failed" }), { status: upstream.status, headers: cors });
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim() || "";
      return new Response(JSON.stringify({ text }), { status: 200, headers: cors });
    } catch (error) {
      return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400, headers: cors });
    }
  }
};
