# Thinking seats — design and live-model bridge (Dec 11, 2026)

Gregory: "Make our apps able to think. If you gotta add your seat or seats
to it to do that, we need that on both mine and hers."

## Seats built

- **Pamela's catalog app** (`index.html`): "Catalog Helper" seat panel.
  In-app only. Missy link stays cut — this helper has no line to JJ/Gee
  and does not reconnect Missy.
- **Gregory's access switch** (`admin.html`): "JJ" seat panel. Read-only
  over catalog data via the `gregory_read_items` SELECT policy (Gregory's
  store email only, added Dec 11, 2026). The access switch still governs
  Pamela's app; admin remains Gregory-only.

## What thinks now ($0, in-page, no secret shipped)

`seat.js` reasons over live app data already loaded under the signed-in
user's RLS:

- Counts: live / sold / taken down / total.
- Price build-ups: market-bear base + channel fees + $3 handling shown
  separately (eBay handling field; folded line elsewhere), never below
  floor; TikTok Shop fee stays unknown, never invented.
- Shipping: calculated-shipping rule, estimator method, dimensional
  weight, too-big = pickup-only channels named; per-item packed data.
- Checks: duplicates among live items; missing photo/floor/description/
  shipping estimate lists.
- vidIQ-emulator SEO scoring in-page (our rubric: title 35 / description
  35 / tags 30, bar 90) with suggested title, description, and tags from
  item facts only. Apply button fills Pamela's edit form; she still taps
  Save. Suggestions only — the seat never changes prices, floors,
  statuses, or items by itself.

## Why no live model call from the page

Static GitHub Pages has no server. Calling FreeLLMAPI (Oracle) or any
model API from page code would ship the API key in public JavaScript —
anyone could lift it. That is not done, ever.

## Bridge to live JJ/G-Monet thinking (remaining wire-up)

1. Small HTTPS endpoint on Oracle (existing backend host) —
   `POST /seat/ask` — holding the FreeLLMAPI key server-side only.
2. Auth: the app sends the user's Supabase JWT; the endpoint verifies it
   against Supabase JWKS and checks the email is Pamela's (helper seat)
   or Gregory's store email (JJ seat). No JWT, no answer. Pamela's seat
   also checks `pamela_access_enabled()` so the switch governs thinking
   too.
3. Context: endpoint receives the question plus a compact catalog
   snapshot the client already may read (counts + matched items), never
   floors to any customer surface. Model chain = existing FreeLLMAPI
   free tiers (executor family), $0.
4. Reply returns text + optional suggested edits; the app renders them
   as suggestions with the same Apply-then-Save gate. The endpoint never
   writes catalog data.
5. Rate limit per user; log question/answer hashes only.

Exact unblocker: an Oracle endpoint deploy + a public HTTPS route to it
(Worker relay already exists for backend/voice — add a `/seat/ask`
route). No new account, no paid service, no key in the page. Until that
route exists, the in-page seat above is the thinking that ships.
