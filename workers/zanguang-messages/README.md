# Zanguang Messages — Worker + KV backend for the 讚光 page member message board

Status (2026-12-03): code complete and logic-tested locally (mock KV: GET/POST,
30/300-char truncation, empty-field 400, newest-first, CORS, 404, OPTIONS all pass).
**Not yet deployed** — deployment needs Cloudflare account auth (see below).

## Deploy (one time, ~5 minutes)

Requires the saved cloudflare.com login. Either route works:

**Route A — dashboard (browser):**
1. Sign in at https://dash.cloudflare.com (saved login).
2. Workers & Pages → Create → Worker → name it `zanguang-messages` → Deploy the default, then Edit code and paste `worker.js` in full → Save and deploy.
3. Workers & Pages → KV → Create namespace `ZANGUANG_MESSAGES`.
4. Worker → Settings → Bindings → Add → KV namespace: variable name `MESSAGES`, namespace `ZANGUANG_MESSAGES`.
5. Note the Worker URL (e.g. `https://zanguang-messages.<account>.workers.dev`).
   Optional nicer route: Worker → Settings → Triggers → Custom Domain/Route `api.daddymi777.com/zanguang-messages*`.

**Route B — wrangler (terminal):**
```
npm install -g wrangler
cd workers/zanguang-messages
wrangler login
wrangler kv namespace create ZANGUANG_MESSAGES   # paste the id into wrangler.toml, uncomment the block
wrangler deploy
```

## Finish the frontend (after deploy)

1. In `zanguang/zanguang-messages-v1.js`, set `API_BASE` (top of file) to the Worker base URL, no trailing slash.
2. From the mini (login shell): `git add -A && git commit && git push origin main`; verify `git log --oneline -1 origin/main` equals HEAD.
3. Wait for the GitHub Pages build to reach `built`, then check all five live pages show the 留言 section and the JS loads.
4. POST one test message (name: Amani） from a live page, GET the list and confirm it reads back.

## API

- `GET  /messages` → JSON array, latest 50, newest first: `[{name, text, ts}]`
- `POST /messages` `{name, text}` → 201 `{ok:true, message}`; name ≤ 30 chars, text ≤ 300 chars (trimmed + truncated server-side); empty → 400.
- CORS: only `https://daddymi777.com`. Messages are stored raw; the page renders with `textContent`, so HTML in a message displays as plain text.
