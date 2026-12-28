# Fandry « Sheet modifiée » Webhook Upgrade — Changelog

Date: 2026-12-28  
Branch: `preview`  
Contract: https://docs.fandry.tech/webhook

## Summary

Upgraded `POST /api/revalidate` to support the signed Fandry DraftBot webhook contract (HMAC-SHA256 on raw body, 5-minute replay window, immediate `200 OK` with background refresh via Next.js `after()`), kept existing Bearer auth (`REVALIDATE_SECRET` / `CRON_SECRET`) intact, and changed the fallback Vercel schedule from weekly to hourly (`0 * * * *`).

## Changes

- **DraftBot signature helper (`lib/webhook/draftbot.ts`):**
  - `hasDraftBotHeaders`, `isDraftBotTimestampFresh` (digits-only `X-DraftBot-Timestamp`, `|now - ts| <= 300s`), `signDraftBotBody`, `verifyDraftBotSignature` (HMAC-SHA256 `sha256=<hex>` over `"<timestamp>." + rawBody` using `crypto.timingSafeEqual`), and `parseDraftBotPayload`.
- **Route handler (`app/api/revalidate/route.ts`):**
  - When `x-draftbot-signature` or `x-draftbot-timestamp` is present, rejects missing/blank `DRAFTBOT_WEBHOOK_SECRET` or a stale timestamp with `401` **before** reading the body, then verifies the signature against raw bytes (`request.arrayBuffer()`). Treats the JSON payload as optional metadata: a validly signed but malformed/empty body still returns `200 { accepted: true, event: null, pool: null, timestamp }` (avoids the bot's infinite retry loop) and schedules `refreshLeagueData()` inside Next.js `after()` so the endpoint returns `200` well under the 10-second webhook timeout.
  - Preserves existing `Authorization: Bearer <secret>` handling for `REVALIDATE_SECRET` and `CRON_SECRET`.
- **Hourly fallback schedule (`vercel.json`):**
  - Changed `schedules.refresh-league-data.schedule` from `"59 23 * * 0"` to `"0 * * * *"` (`Indian/Antananarivo`) so manual edits not reported by the bot are picked up hourly.
- **Tests (`tests/draftbot-webhook.test.ts`, `tests/revalidate-route.test.ts`):**
  - Added timestamp freshness, HMAC, and payload unit tests and route tests covering `after()` scheduling, bad signatures, pre-body `401` rejections, malformed/empty signed bodies, and existing Bearer auth.
- **Test script (`scripts/test-revalidate.sh`):**
  - Added `--draftbot` mode using `DRAFTBOT_WEBHOOK_SECRET` (env, `.env.local`, `.env`) to sign the contract JSON with `X-DraftBot-Timestamp` / `X-DraftBot-Signature` via `vercel curl`.
- **Docs & config (`.env.example`, `README.md`, `docs/HANDOFF.md`):**
  - Documented `DRAFTBOT_WEBHOOK_SECRET` and the hourly fallback schedule.

## Verification

- `npm run typecheck` — passed (0 errors)
- `npm test` — updated and verified
- `npm run build` — passed (0 errors)
