# Fandry « Sheet modifiée » Webhook Upgrade Plan

**Date:** 2026-12-28  
**Source contract:** https://docs.fandry.tech/webhook  
**Goal:** Align `POST /api/revalidate` with the signed Fandry DraftBot webhook contract (`X-DraftBot-Timestamp`, `X-DraftBot-Signature`, raw-body HMAC-SHA256, 5-minute replay window, fast `2xx` via `after()`), keep existing `CRON_SECRET` / `REVALIDATE_SECRET` Bearer auth working, and add an hourly fallback schedule in `vercel.json`.

---

## Contract Summary (from `docs.fandry.tech/webhook`)

- Method & content: `POST` with `Content-Type: application/json`.
- Body: `{"version": 1, "event": "sheet_changed", "pool": "A", "sent_at": "2026-12-28T06:00:10Z"}` (contains no sheet data).
- Headers:
  - `X-DraftBot-Timestamp`: Unix timestamp in seconds (digits only).
  - `X-DraftBot-Signature`: `sha256=<hex>` of `HMAC-SHA256(secret, "<timestamp>." + rawBody)`.
- Required behavior:
  1. Verify signature on **raw body bytes** before JSON parsing.
  2. Reject stale/future timestamps (`|now - timestamp| > 300s`).
  3. Respond `2xx` in **< 10 seconds** and re-read the sheet **after** responding. No redirects.
  4. Re-read everything displayed (formulas propagate changes across tabs).
  5. Handle duplicate deliveries safely (idempotent refresh).
  6. Keep a periodic fallback refresh (e.g. hourly) for manual edits not triggered by the bot.

---

## Implementation Plan

### 1. HMAC Signature Verification Helper (`lib/webhook/draftbot.ts`)
- Pure helper `isDraftBotTimestampFresh(headers, nowSeconds?)`: rejects missing/non-digit `x-draftbot-timestamp` or `Math.abs(nowSeconds - Number(timestamp)) > 300`.
- Pure helper `verifyDraftBotSignature(secret, headers, rawBody, nowSeconds?)`:
  - Rejects empty secret or stale timestamp via `isDraftBotTimestampFresh`.
  - Computes `sha256=` + hex `HMAC-SHA256(secret, timestamp + "." + rawBody)`.
  - Compares with `crypto.timingSafeEqual` after checking byte lengths.
- Helper `parseDraftBotPayload(rawBody)`: safely parses JSON after signature verification and extracts `{ version, event, pool, sent_at }` if present.

### 2. Update `app/api/revalidate/route.ts`
- Detect DraftBot requests when `x-draftbot-signature` or `x-draftbot-timestamp` header is present:
  - Fail closed `401` before reading the body if `DRAFTBOT_WEBHOOK_SECRET` is unset/blank or the timestamp is stale.
  - Read raw bytes (`Buffer.from(await request.arrayBuffer())`) and verify the HMAC signature (`401` on mismatch).
  - Treat the JSON payload as optional metadata (no `400` branch): malformed/empty signed bodies still return `200 { accepted: true, event: null, pool: null, timestamp }` to avoid the bot's infinite retry loop.
  - Schedule `refreshLeagueData()` inside Next.js `after()` so the route returns `200` immediately (< 1s, never hitting the 10s webhook timeout).
  - Duplicate deliveries stay completely safe because `refreshLeagueData()` is idempotent.
- Keep Bearer auth (`Authorization: Bearer <secret>`) for `CRON_SECRET` (Vercel schedule) and `REVALIDATE_SECRET` (manual/legacy trigger), awaiting `refreshLeagueData()` and returning `{ revalidated: true, source, updatedAt, timestamp }`.

### 3. Hourly Fallback Schedule (`vercel.json`)
- Update `schedules.refresh-league-data.schedule` from `"59 23 * * 0"` (weekly) to `"0 * * * *"` (hourly) in `Indian/Antananarivo` timezone so manual edits not reported by the bot are picked up within an hour.

### 4. Tests, Scripts & Docs
- Add `tests/draftbot-webhook.test.ts` testing valid signatures, wrong secret, tampered body, missing/non-digit timestamp, stale timestamp (> 300s), and future timestamp (> 300s).
- Update `tests/revalidate-route.test.ts` to cover both DraftBot signed webhook (verifying `after()` schedules `refreshLeagueData()` and returns immediate `200`) and existing Bearer auth.
- Update `scripts/test-revalidate.sh` with a `--draftbot` flag that signs the contract JSON with `DRAFTBOT_WEBHOOK_SECRET` and sends it via `vercel curl`.
- Update `.env.example`, `README.md`, `docs/HANDOFF.md`, and create `docs/CHANGELOG-FANDRY-WEBHOOK.md`.

### 5. Verification
- Run `npm run typecheck && npm test && npm run build`.
