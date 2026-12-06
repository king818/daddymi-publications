// Zanguang member message board — Cloudflare Worker + KV
// Binding: MESSAGES (KV namespace). Key "messages" holds a JSON array, newest first.
// GET  /messages -> latest 50 messages as JSON
// POST /messages {name, text, i18n?} -> appends; name <= 30 chars, text <= 300 chars.
// An optional i18n object ({zh-Hant, zh-Hans, en, ja, ko} translations of text)
// is preserved when supplied; GET returns it with the message.
// Messages are stored raw; the page escapes HTML on render.

const ALLOWED_ORIGIN = "https://daddymi777.com";
const MAX_NAME = 30;
const MAX_TEXT = 300;
const KEEP = 200;   // stored cap
const RETURN = 50;  // GET returns the latest 50

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(),
    },
  });
}

async function readMessages(env) {
  const raw = await env.MESSAGES.get("messages");
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (!url.pathname.endsWith("/messages")) {
      return json({ error: "not found" }, 404);
    }

    if (request.method === "GET") {
      const all = await readMessages(env);
      return json(all.slice(0, RETURN));
    }

    if (request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "bad json" }, 400);
      }
      const name = String(body && body.name != null ? body.name : "").trim().slice(0, MAX_NAME);
      const text = String(body && body.text != null ? body.text : "").trim().slice(0, MAX_TEXT);
      if (!name || !text) {
        return json({ error: "name and text are required" }, 400);
      }
      const msg = { name: name, text: text, ts: Date.now() };
      if (body && body.i18n && typeof body.i18n === "object") {
        const cleaned = {};
        for (const k of ["zh-Hant", "zh-Hans", "en", "ja", "ko"]) {
          const v = body.i18n[k];
          if (typeof v === "string" && v.trim()) {
            cleaned[k] = v.trim().slice(0, 1000);
          }
        }
        if (Object.keys(cleaned).length) msg.i18n = cleaned;
      }
      const all = await readMessages(env);
      all.unshift(msg);
      await env.MESSAGES.put("messages", JSON.stringify(all.slice(0, KEEP)));
      return json({ ok: true, message: msg }, 201);
    }

    return json({ error: "method not allowed" }, 405);
  },
};
