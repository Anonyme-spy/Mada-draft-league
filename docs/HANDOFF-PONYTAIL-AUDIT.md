# MDG Draft League — Ponytail Audit & Remediation Plan Handoff

**Date:** 2026-12-28  
**Branch:** `preview`  
**Assumed Load:** Small community draft league (14 coaches, ~50–200 visitors, occasional match-day spikes, serverless on Vercel Hobby + Neon Postgres free/scale-to-zero).

> **For the next agent:** Execute the phases in order, run `npm run typecheck && npm test && npm run build` after each phase, and update `docs/HANDOFF.md` when finished. Do not add new libraries or layers.

---

## 1. Full Ponytail Audit Report

**What this repo does:** A French-first Next.js 16 web app for the Madagascar Pokémon Draft League (Season 3). Public pages read league data from a Google Sheet (cached with `unstable_cache` and refreshed by a signed Fandry DraftBot webhook, an hourly Vercel schedule, or an admin button), while Neon Postgres stores user accounts (Managed Better Auth), profiles, coach links, match overrides, kickoffs, predictions, announcements, draft state, and transaction proposals.

### Must fix

1. **Predictions can still be submitted after an admin publishes a match result** (`app/pronostics/actions.ts:23`)
   - **What this is:** Server Action that saves or updates a user's prediction on a match.
   - **Problem:** It reads raw `getLeagueData()` instead of `getEffectiveLeagueData()`. When an admin records a result via `match_result_overrides`, `/pronostics` displays the match as finished, yet a direct call to `savePredictionAction` still sees `status: "scheduled"` and lets a user change their pick after the match ended.
   - **Fix:** Replace `getLeagueData()` with `getEffectiveLeagueData()` on line 23 (and add a test covering an overridden played match).
   - **If we skip it:** Users can cheat on prediction leaderboard points whenever results are entered in `/admin` before the Google Sheet updates.

2. **Cold-start Google Sheet error locks the empty pre-season fixture into cache indefinitely** (`lib/league/data.ts:36-49`)
   - **What this is:** `getLeagueData()` wraps `fetchAndParseLeagueData()` in `unstable_cache` with `revalidate: false`.
   - **Problem:** If Google Sheets times out or rate-limits on a fresh Vercel instance (`lastGoodData === null`), the catch block returns the local Season 3 pre-season `.xlsx` fixture (0 played matches) instead of throwing — and Next.js caches that empty fixture with `revalidate: false` until the next hourly cron or webhook.
   - **Fix:** Throw on live fetch failure inside `unstable_cache` when `GOOGLE_SHEET_ID` is live (only fall back to the local fixture in dev/no-network tests or serve `lastGoodData` outside the cache), so Next.js never persists fallback fixture data as the canonical cache entry.
   - **If we skip it:** One brief Google Sheets hiccup replaces the whole live season with Week 1 empty scores for up to an hour.

3. **Kickoffs can be edited on matches already finished via admin override** (`app/admin/actions.ts:54`)
   - **What this is:** `saveKickoffAction` blocks setting kickoff times on matches that are not `"scheduled"`.
   - **Problem:** It checks raw `getLeagueData()` instead of `getEffectiveLeagueData()`, so it misses matches marked `"played"` by `match_result_overrides`.
   - **Fix:** Replace `getLeagueData()` with `getEffectiveLeagueData()` in `saveKickoffAction` (line 54).
   - **If we skip it:** Admins can accidentally save kickoff times on already-decided matches, disagreeing with `/pronostics`.

4. **Validly signed DraftBot webhooks with unexpected JSON trigger infinite retries** (`app/api/revalidate/route.ts:44-47`)
   - **What this is:** After HMAC signature verification passes, `POST /api/revalidate` parses JSON and returns `400` if parsing fails.
   - **Problem:** Fandry's contract states the payload carries no sheet data and the bot retries every non-2xx forever (5s–5m backoff, never stops). An empty body or minor payload change causes endless retries instead of refreshing.
   - **Fix:** Treat `parseDraftBotPayload(rawBody)` as optional metadata (`event: payload?.event ?? null, pool: payload?.pool ?? null`) and always return `200` + run `after(refreshLeagueData)` once the signature is valid.
   - **If we skip it:** A harmless payload change on the bot creates permanent retry traffic.

5. **Unauthenticated webhook requests buffer an unbounded request body** (`app/api/revalidate/route.ts:32-42`)
   - **What this is:** When `x-draftbot-signature` or `x-draftbot-timestamp` is present, the route calls `await request.arrayBuffer()` before checking the secret or timestamp.
   - **Problem:** Anyone can send a fake `X-DraftBot-Timestamp` header with a huge POST body and force the serverless function to buffer it in memory before returning `401`.
   - **Fix:** Verify `process.env.DRAFTBOT_WEBHOOK_SECRET?.trim()` is set and `x-draftbot-timestamp` is valid digits within `300s` *before* calling `await request.arrayBuffer()`.
   - **If we skip it:** Trivial spam requests waste serverless memory and CPU.

### Should fix

6. **Duplicate `safeEqual` helper** (`app/api/revalidate/route.ts:10-15`, `lib/webhook/draftbot.ts:53-55`)
   - **What this is:** Two files implement identical byte-length check + `crypto.timingSafeEqual`.
   - **Problem:** Duplicating a security primitive risks future drift.
   - **Fix:** Export `safeEqual(a, b)` from `lib/webhook/draftbot.ts` and import it in `app/api/revalidate/route.ts`.
   - **If we skip it:** Minor maintenance drift (~6 redundant lines).

7. **Near-identical `rejectCoachLink` and `revokeCoachLink` transactions** (`lib/coach-links/repository.ts:221-313`)
   - **What this is:** Two 45-line Postgres transaction functions that lock a row, check its status, set `status = 'rejected'`, and commit.
   - **Problem:** The only difference is the required current status (`'pending'` vs `'approved'`).
   - **Fix:** Extract one internal helper `transitionCoachLinkToRejected(linkId, adminEmail, expectedStatus)` and call it from both (or pass `expectedStatus`).
   - **If we skip it:** ~40 extra lines of duplicated SQL transaction boilerplate.

8. **No test covering `savePredictionAction` against overridden matches or `fetchGoogleSheetGrid` missing logo response** (`tests/predictions.test.ts`, `tests/google-api.test.ts`)
   - **What this is:** Critical correctness paths around predictions locking and silent logo wipe.
   - **Problem:** `savePredictionAction` itself has no unit test (only pure helpers in `lib/league/predictions.ts` are tested), which is why bug #1 slipped past 125 tests.
   - **Fix:** Add `tests/prediction-actions.test.ts` testing unauthenticated, invalid pick, locked kickoff, and admin-overridden played matches.
   - **If we skip it:** Future refactors can silently reopen locked prediction writes.

9. **Unnecessary dynamic Postgres hit on `/transactions` and missing `transactions` cache tag** (`app/transactions/page.tsx:10-22`, `lib/league/transactions-repo.ts:54`)
   - **What this is:** `/transactions` is `force-dynamic` and queries `transaction_proposals` directly on every visit.
   - **Problem:** On a scale-to-zero Neon database, every public visitor browsing `/transactions` wakes Postgres compute even when proposals rarely change.
   - **Fix:** Wrap `listTransactionProposals()` in `unstable_cache` (`revalidate: false`, tag `"proposals"`), invalidate it on `createTransactionProposal` and `reviewTransactionProposal`, and keep only the user's `approvedCoachId` lookup dynamic (or fetch it client-side when signed in).
   - **If we skip it:** Slightly higher Neon wakeups and CU-hour usage on `/transactions`.

10. **Silent swallow when `Setup!M5:M18` logo request fails** (`lib/sheet/google-api.ts:60-67`)
    - **What this is:** Fetches `=IMAGE()` logo formulas separately from `Setup`.
    - **Problem:** If that single sub-request returns non-2xx (e.g. HTTP 429/500), it silently leaves `logoUrl` blank and caches the logoless data under `revalidate: false`.
    - **Fix:** Log a warning and throw (or retry once) when `!logoRes.ok` so bad partial fetches are not cached indefinitely.
    - **If we skip it:** All 14 team logos can vanish silently until the next refresh.

11. **Four duplicate agent skill folders and root `xlsx` CVE/bundle weight** (`.agent/`, `.agents/`, `.gemini/`, `.opencode/`, `package.json:28`)
    - **What this is:** Repo hygiene and dependency footprint.
    - **Problem:** `xlsx@0.18.5` (npm SheetJS) has known CVEs and pulls a large parser into serverless traces (causing the Turbopack tracing warning in `lib/sheet/xlsx-fixture.ts:53`). Four separate agent folders duplicate skill files.
    - **Fix:** When ready, keep only the active agent folder (or gitignore local tool caches) and consider replacing `xlsx` with either a CSV/GViz-only fetch or pinning SheetJS's patched tarball (`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`).
    - **If we skip it:** Larger serverless bundles, Turbopack warning noise, and lingering audit warnings.

12. **`scripts/test-revalidate.sh` never tests the DraftBot HMAC path** (`scripts/test-revalidate.sh:46`)
    - **What this is:** Helper script to test `POST /api/revalidate` against Vercel Preview.
    - **Problem:** Only tests Bearer `REVALIDATE_SECRET`; never signs and sends `X-DraftBot-Timestamp` + `X-DraftBot-Signature`.
    - **Fix:** Add an optional `--draftbot` flag using `DRAFTBOT_WEBHOOK_SECRET` and Node's `crypto` HMAC.
    - **If we skip it:** First live DraftBot test happens only when Fandry calls production.

### Nice to have

13. **Remove `metadataBase` Next.js build warning** (`app/layout.tsx:14`)
    - **What this is:** Build logs warn twice that `metadataBase` is unset, defaulting OpenGraph image URLs to `http://localhost:3000`.
    - **Problem:** Shared OG image links on Discord/WhatsApp/Facebook can resolve against the wrong base URL if unset.
    - **Fix:** Add `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://mdg-draft-league.anonymespy.tech")` to `metadata` in `app/layout.tsx`.
    - **If we skip it:** Harmless at build time, suboptimal OG links in edge cases.

14. **Turbopack dynamic `fs.readFileSync` tracing warning** (`lib/sheet/xlsx-fixture.ts:53`)
    - **What this is:** `loadXlsxFixture(fixturePath = DEFAULT_FIXTURE_PATH)` takes an arbitrary path parameter, so Turbopack traces the whole project into server bundles.
    - **Problem:** Bloats deployed serverless function size and adds warning noise on every build.
    - **Fix:** Add `/* turbopackIgnore: true */` only if needed, or default to a static `path.join(process.cwd(), "fixtures", "MDG_DL_Saison_3_-_Official.xlsx")` directly without exposing a dynamic path in production code.
    - **If we skip it:** Larger deployment trace and build warning on every deploy.

15. **Avoid `any` casts in `lib/coach-links/repository.ts`** (`lib/coach-links/repository.ts:25,42,106,116,126,153,170,194,209,230,277`)
    - **What this is:** Database query rows in `coach-links/repository.ts` use `any`, unlike the other repositories (`match-overrides.ts`, `announcements.ts`, `transactions-repo.ts`).
    - **Problem:** Hides column rename typos at compile time.
    - **Fix:** Replace `any` with a small `CoachLinkDbRow` type matching the `SELECT` columns.
    - **If we skip it:** Lower type safety inside coach-link DB queries.

*Verdict:* Fix **1–5** first (prediction integrity on overridden matches, cold-start fixture poisoning, and DraftBot webhook retry/DoS edge cases).  
*Lean:* ~55 lines removable (`safeEqual` dedupe, `400` branch removal, merged `rejectCoachLink`/`revokeCoachLink`), plus optional `xlsx` replacement.  
*Not checked:* Live runtime behavior on Vercel Preview/Production (no live traffic/logs inspected), real Fandry DraftBot delivery, and visual browser testing of `NavigationProgress` / skeleton loading states (`playwright` is not installed in this workspace).

---

## 2. Prioritized Execution Plan

### Phase A — Must-Fix Correctness & Security (Do First)
- [ ] **1.** `app/pronostics/actions.ts`: Switch `getLeagueData()` → `getEffectiveLeagueData()`.
- [ ] **2.** `app/admin/actions.ts`: Switch `saveKickoffAction` from `getLeagueData()` → `getEffectiveLeagueData()`.
- [ ] **3.** `app/api/revalidate/route.ts` + `lib/webhook/draftbot.ts`:
  - Export `safeEqual` from `lib/webhook/draftbot.ts` and reuse in `route.ts`.
  - Check `DRAFTBOT_WEBHOOK_SECRET` and `x-draftbot-timestamp` validity/freshness *before* reading `await request.arrayBuffer()`.
  - Remove the `if (!payload) return 400` rejection on validly signed requests; return `200` with best-effort metadata and still schedule `refreshLeagueData()` via `after()`.
- [ ] **4.** `lib/league/data.ts`: Do not cache `loadXlsxFixture()` inside `unstable_cache(..., { revalidate: false })` on live fetch errors; throw inside the cached fetcher (or return `lastGoodData` outside cache only if available) when live Google Sheets fails so an empty pre-season fixture never sticks for an hour.
- [ ] **5.** `tests/prediction-actions.test.ts` + `tests/revalidate-route.test.ts`:
  - Add unit tests for `savePredictionAction` blocking picks on admin-overridden played matches.
  - Update `tests/revalidate-route.test.ts` to assert validly signed non-JSON returns `200` and schedules `after()`, and stale timestamps fail `401` before consuming the body.

### Phase B — Reliability, Scale & Deduplication
- [ ] **6.** `lib/sheet/google-api.ts`: Throw (don't silently swallow) when `Setup!M5:M18` logo request returns non-2xx so partial logoless snapshots aren't cached forever.
- [ ] **7.** `lib/coach-links/repository.ts`: Merge `rejectCoachLink` and `revokeCoachLink` into one shared helper `transitionCoachLinkToRejected(linkId, adminEmail, expectedStatus)` and replace `any` with `CoachLinkDbRow`.
- [ ] **8.** `lib/league/transactions-repo.ts`: Wrap `listTransactionProposals()` in `unstable_cache` (`revalidate: false`, tag `"proposals"`), invalidating in `createTransactionProposal` and `reviewTransactionProposal`.
- [ ] **9.** `scripts/test-revalidate.sh`: Add `--draftbot` mode to sign and verify the HMAC webhook path against Preview.

### Phase C — Polish & Hygiene
- [ ] **10.** `app/layout.tsx`: Add `metadataBase` so OG share images resolve to the real domain.
- [ ] **11.** `lib/sheet/xlsx-fixture.ts`: Eliminate Turbopack dynamic `fs.readFileSync` warning.
- [ ] **12.** Decide on `.agent`/`.agents`/`.gemini`/`.opencode` cleanup and patched `xlsx` (`0.20.3` tarball or CSV-only fetch).

### Verification After Each Phase
```bash
npm run typecheck
npm test
npm run build
```
