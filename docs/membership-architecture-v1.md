# Membership / Preview Architecture v1 — daddymi777.com

Status: **Phase 1 built 2026-12-15 (Worker 432). Wall switch defaults OFF.
Nothing is live-gated; no charge can occur.** Boss order 2026-12-15:
once songs are live on streaming platforms, the public site stops giving
full songs away — public visitors get a 40–50 s preview, the full version
is members-only (paid membership on our own site).

## 0. Decision record

- **Model (boss, 2026-12-15):** public = 45 s preview (within the
  ordered 40–50 s band); members (paid, our own site) = full version.
- **No conflict with DistroKid:** distribution there is non-exclusive;
  the artist keeps 100% of rights. Selling membership on our own site
  alongside platform streaming is permitted. (Settled — no research
  needed.)
- **Gospel is NEVER paywalled.** Daily Verse, Gospel Wisdom, Come
  Follow Me and all devotional material are free ministry, permanently
  outside the wall. The wall applies ONLY to commercial singer content:
  米悠 Mi Yo, 米曦 Mi Xi, 米初 Mi Chu song pages under `/music/` and
  their related MV pages.
- **Stripe clarification (boss, 2026-12-15):** the existing Stripe
  account was set up for a DIFFERENT service, not for music. The music
  membership gets **its own Stripe setup at flip time — its own
  product/price configuration, kept separate from the other service's
  Stripe usage.** Do not reuse the other service's products, prices,
  webhooks or keys for music membership. (Whether that means a separate
  Stripe account or strictly separated products/keys inside one account
  is a flip-time decision — §7. A separate account keeps the books
  cleanest; the minimum acceptable separation is dedicated products,
  dedicated restricted API keys and a dedicated webhook endpoint.)
  Phase 1 designs this only: nothing is wired, no live keys, no charges.

## 1. Wall boundary (scope)

In scope — a player is walled ONLY when it carries the explicit
`data-memberwall` attribute (opt-in per player, per page):

- `/music/<id>/` release pages for the three singers (audio + MV).
- Singer pages under `/music/miyo/`, `/music/mixi/`, `/music/michu/`
  and their MV pages, at rollout time.

Never in scope (must never carry `data-memberwall`):

- `/gospel-wisdom/**`, Daily Verse / Daily Prayer pages, CFM pages,
  `/books/**` （听你号令 is free ministry), motivational and all other
  devotional material.
- Archive pages (`/music/<id>/archive/`) keep their existing preview
  function; the archive-first rule is unchanged.

Enforcement of the boundary is by construction: no attribute → no wall,
and the flip checklist (§6) includes a grep audit proving zero
`data-memberwall` outside `/music/`.

## 2. Membership model

- **Account:** the member's email is the account identity. Sign-up and
  sign-in converge on the membership service (§4); no passwords stored
  by us in the production design (magic-link / OAuth via the service).
- **Entitlement:** one boolean fact per account — `music_member`
  active or not — plus `current_period_end`. Everything else (what a
  member may play) derives from it.
- **Checkout (flip time, Stripe, music's own setup per §0):**
  1. Member clicks Join on `/members/` → membership service creates a
     Stripe **Checkout** session (hosted page; card data never touches
     our site) for the music membership product/price.
  2. Success returns to `/members/?joined=1`; the entitlement is
     granted ONLY by the Stripe webhook (`checkout.session.completed`
     / `invoice.paid`), never by the return URL.
  3. Renewal is automatic via Stripe Billing; failed payment follows
     Stripe's retry/dunning, and `invoice.payment_failed` +
     subscription status changes update the entitlement.
  4. Cancellation happens in the Stripe **Customer Portal** (linked
     from `/members/`); access continues to `current_period_end`,
     then the wall returns for that account. No partial-refund logic
     of our own — Stripe is the ledger.
- **Pricing:** decided by the boss at flip time; stored ONLY in Stripe
  (site rule: variable facts like prices are never hardcoded into page
  copy).
- **Member terms page:** required before live charges (§6) — what
  membership includes, renewal/cancel terms, refund stance, and the
  note that gospel content is always free.

## 3. Gating model (as built in Phase 1)

- **One switch:** `window.DADDYMI_MEMBER.wallEnabled` in
  `/assets/member-config-v1.js`. Default `false`. With it false, the
  wall engine returns immediately — public pages behave exactly as
  before Phase 1.
- **Page contract:** a walled player carries `data-memberwall` plus
  `data-preview-overseas`, `data-preview-china` (and optionally
  `data-preview-cn-hls`) alongside its existing
  `data-overseas` / `data-china` / `data-cn-hls`.
- **Engine:** `/assets/member-wall-v1.js` (+ `member-wall-v1.css`),
  loaded with `defer` AFTER the config and BEFORE
  `region-media-v1.js`. When the wall applies to a public visitor, it
  rewrites the player's `data-*` source attributes to the preview
  variants *before* the region engine wires the element — so region
  detection, the 海外/中国 selector, fallback order and no-download
  treatment all keep working unchanged, on the preview files. Members
  see untouched players plus a member badge; public visitors see the
  preview plus a localized notice and a link to `/members/`.
- **Demonstration (Phase 1):** `?wall=on` on any wired page forces the
  wall for that session (`?wall=off` clears it); member state is
  `localStorage "daddymi-member" = "active"`, set from the demo
  sign-in on `/members/`. This demonstrates every UX state without
  touching the global switch.
- **Preview generation standard:** first **45 s** of the final master,
  3 s fade-out at the end, cache-bust filename
  `<name>-preview-v<N>.<ext>`; audio MP3 192 kbps; MV preview 854 px
  H.264 + AAC. Every preview is mirrored to the Tencent COS Guangzhou
  bucket at the same key pattern as its full version and verified at
  the destination (ETag == MD5) before the page wiring ships. A China
  HLS preview pack is optional; without it the engine drops
  `data-cn-hls` in preview state and the region engine serves the COS
  progressive preview file.
- **Homepage teasers** already follow the 30–60 s pattern
  (`/assets/teasers/`) and are unchanged by the wall.

## 4. Member auth — choice and reasoning

**Cloudflare Access (the manage-portal pattern) does NOT fit public
members.** Access gates whole paths by identity and knows nothing
about payment or entitlement; there is no self-serve paid sign-up, no
renewal state, and per-seat Access pricing/UX is built for internal
teams. It stays exactly where it belongs: the private manage portal.

**Phase 1 (built):** the lightest workable thing for a static site —
a client-side demo state (above). Its limit is stated plainly: a
static page cannot protect a fetchable media URL (the same honest
limit as the site's no-download treatment). Phase 1 therefore gates
*presentation*, not *access*, and is safe only because the switch is
OFF and the demo is opt-in by URL.

**Production (flip time, required before `wallEnabled: true`):** a
small membership service on Cloudflare (Pages Functions / Worker):

- `POST /api/checkout` → creates the Stripe Checkout session (music
  Stripe setup, §0) and returns its URL.
- `POST /api/stripe-webhook` → verifies the Stripe signature; writes
  entitlement (`email → active, current_period_end, stripe_customer,
  stripe_subscription`) to D1 (or KV).
- `POST /api/signin` → magic-link email; link redemption sets a
  signed, httpOnly cookie (JWT, 30 days, signed with a server secret).
- **Media enforcement:** at flip, full-track files on walled pages
  move behind the Worker route `/full/<song-id>/…`, which checks the
  cookie + entitlement before streaming the object (from COS/R2);
  public pages then reference only preview files statically. Until
  this route exists, the wall must NOT be flipped on — presentation
  gating alone is not a paywall.
- Sign-in UX on `/members/` stays as built in Phase 1 (email in →
  member state), with the demo localStorage state replaced by the
  cookie.

## 5. Phase 1 implementation record (2026-12-15, Worker 432)

- Config: `/assets/member-config-v1.js` (switch OFF, preview 45 s,
  localized wall strings for the five locales, checkout disabled).
- Engine: `/assets/member-wall-v1.js`, `/assets/member-wall-v1.css`.
- Pattern page: **`/music/mx012/`** （你留下的光， Mi Xi) in all five
  locales (`/music/mx012/`, `en/`, `tc/`, `ja/`, `ko/`) — both the
  soundtrack `<audio class="song">` and the MV `<video class="mv">`
  carry the wall contract. Previews:
  `/music/mx012/song-preview-v1.mp3` and
  `/music/mx012/mtv-preview-v1.mp4` (both exactly 45.00 s), mirrored
  to COS Guangzhou (`music/mx012/song-preview-v1.mp3`,
  `mx012/mtv-preview-v1.mp4`, ETag-verified).
- Member home: `/members/` + `en/ tc/ ja/ ko/` — unlisted (no nav
  links), `noindex`, demo sign-in, Join button disabled with a
  "coming soon" note. No Stripe anything is wired.
- Rollout to the remaining `/music/` pages is mechanical: generate
  the two preview files per song, mirror + verify, add the four
  attributes to each player, add the CSS link and the two script tags
  before the region engine tag — the exact edits scripted for mx012
  in this phase.
- **Open flip-time question (boss decision):** walled song pages also
  embed the full MV from YouTube. Whether the embed stays (discovery)
  or is removed on walled pages when the wall flips is a business
  call, not made in Phase 1.

## 6. Flip procedure (when the first DistroKid releases are live)

1. Boss approves: pricing, Stripe account structure (§0/§7), member
   terms page copy.
2. Create the music Stripe setup (own products/prices, restricted
   keys, webhook endpoint) — test mode first, end-to-end test with a
   test card, then live keys into the Worker secrets (never in repo).
3. Deploy the membership service (§4) incl. `/full/` media route;
   move full-track files of walled songs behind it; pages keep
   referencing previews statically.
4. Publish the member terms page; enable the Join button
   (`checkoutEnabled: true` in config — display state only; the
   service enforces the rest).
5. Boundary audit: grep `data-memberwall` — only under `/music/`;
   zero hits in gospel paths.
6. Set `wallEnabled: true`; run the link audit gate; end-user check
   (public preview + member full, phone size, five locales) by the
   boss-facing reviewer before announcing.
7. `publications.yaml` / index sync only if a page's public content
   actually changed (the flip changes playback, not the index).

## 7. Open decisions for the boss

- Membership price and period (monthly / yearly / both) — in Stripe
  only, at flip.
- Stripe structure: separate Stripe account for music (cleanest
  books) vs separated products/keys in the existing account (§0
  records the requirement; the account choice is his).
- YouTube embed on walled pages: keep or remove (§5).
- Member terms: refund stance and the exact wording of the
  gospel-always-free note.
