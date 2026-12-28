# Ponytail Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix every finding in `docs/HANDOFF-PONYTAIL-AUDIT.md` without changing unrelated behavior or disturbing unrelated uncommitted work.

**Architecture:** Keep the existing Next.js App Router, `unstable_cache` repositories, Neon Postgres, and Sheet parser. Tighten correctness at action boundaries, prevent fallback data from entering the permanent league cache, deduplicate duplicated security/DB helpers, cache the public transactions list, and finish build/hygiene cleanup.

**Tech Stack:** Next.js 16, TypeScript, Vitest, Neon Postgres (`pg`), SheetJS `xlsx`, Vercel Schedules.

**Spec:** `docs/HANDOFF-PONYTAIL-AUDIT.md`

## Global Constraints

- Branch is `preview`; preserve all unrelated modified/untracked files. Do not revert, stage, or commit anything while executing this plan.
- Do not change French copy, visual style, prediction rules, auth, or unrelated data fetching.
- Do not add new libraries or layers except replacing `xlsx@0.18.5` with the official patched `xlsx-0.20.3` tarball.
- Do not set or request Vercel secrets; `DRAFTBOT_WEBHOOK_SECRET` is added by the user at production time.
- Use existing patterns from `lib/league/announcements.ts` and `lib/league/match-overrides.ts` for cached DB reads and tag invalidation.
- Baseline verification before the first task: 18 test files / 129 passing tests.
- After each phase run: `npm run typecheck`, `npm test`, `npm run build`.
- Known baseline build warnings before this plan: missing `metadataBase` and Turbopack dynamic `fs.readFileSync` in `lib/sheet/xlsx-fixture.ts`. Both must be gone after Phase C.

## Review Focus

- **Cold-start live failure:** production with no `lastGoodData` must throw, not serve/cache the pre-season fixture; a failure must not poison the next request.
- **Overridden matches:** prediction writes and kickoff edits must use `getEffectiveLeagueData()` so admin overrides lock/play matches correctly.
- **Signed invalid webhook bodies:** valid HMAC + malformed/empty JSON must return `200`, schedule `after()`, and not retry-loop.
- **Partial logo fetch:** non-2xx `Setup!M5:M...` response must reject instead of caching logoless data.
- **Transactions cache freshness:** proposal creation/review must invalidate the public cached list.

---

## Phase A — Must-Fix Correctness & Security

### Task A0: Verify existing DraftBot route hardening

**Files:**
- Verify only: `app/api/revalidate/route.ts`, `tests/revalidate-route.test.ts`

- [ ] **Step 1: Confirm** the working tree already (a) checks `DRAFTBOT_WEBHOOK_SECRET` and timestamp freshness before `request.arrayBuffer()`, and (b) returns `200` with best-effort `event`/`pool` metadata plus `after()` refresh for validly signed malformed/empty JSON bodies. Run `npx vitest run tests/revalidate-route.test.ts`. Expected: all 8 route tests pass; only adjust if a regression is found, otherwise no change.

### Task A1: Prediction action uses effective league data

**Files:**
- Modify: `app/pronostics/actions.ts`
- Create: `tests/prediction-actions.test.ts`

**Interfaces:**
- Consumes: `getEffectiveLeagueData(): Promise<LeagueData>`, `getSessionUser()`, `getKickoff(matchKey)`, `savePrediction(userId, matchKey, pickCoachId)`.
- Produces: unchanged `savePredictionAction(matchKey: string, pickCoachId: number): Promise<ActionResult>`.

- [ ] **Step 1: Write failing tests** in `tests/prediction-actions.test.ts`. Mock `@/lib/auth/session`, `@/lib/league/data` (`getEffectiveLeagueData`), `@/lib/predictions/repository` (`getKickoff`, `savePrediction`), and `next/cache` (`revalidatePath`). Cover:
  1. unauthenticated (`getSessionUser` -> `null`) returns `{ ok: false, error: "Connectez-vous pour pronostiquer." }` and does not load league data.
  2. invalid pick and unknown match return the exact French errors from `fr.predictions.errors`.
  3. scheduled match with past kickoff returns locked error and does not call `savePrediction`.
  4. admin-overridden played match (`status: "played"`) returns locked error and does not call `savePrediction`; assert `getEffectiveLeagueData` was used.
  5. open scheduled match saves prediction and calls `revalidatePath("/pronostics")`.
- [ ] **Step 2: Run `npx vitest run tests/prediction-actions.test.ts`.** Expected: the played-match test fails because the action still calls `getLeagueData()`/returns undefined mock.
- [ ] **Step 3: Implement** by replacing `getLeagueData` import/call with `getEffectiveLeagueData` in `app/pronostics/actions.ts`. No other action behavior changes.
- [ ] **Step 4: Run test file again.** Expected: all pass.
- [ ] **Step 5: Do not commit.**

### Task A2: Kickoff action uses effective league data

**Files:**
- Modify: `app/admin/actions.ts`
- Modify: `tests/admin-actions.test.ts`

**Interfaces:**
- Consumes: `getEffectiveLeagueData()` from `@/lib/league/data`.
- Produces: unchanged `saveKickoffAction(matchKey: string, kickoffLocal: string): Promise<ActionResult>`.

- [ ] **Step 1: Add failing test** in `tests/admin-actions.test.ts` (update the module mock to export both `getLeagueData` and `getEffectiveLeagueData`). Test that `saveKickoffAction` rejects an overridden `status: "played"` match with `"Seuls les matchs programmés peuvent recevoir un horaire."` and never calls `upsertKickoff`; also keep/add a passing scheduled-match case if needed.
- [ ] **Step 2: Run `npx vitest run tests/admin-actions.test.ts`.** Expected: new test fails.
- [ ] **Step 3: Implement** by importing/using `getEffectiveLeagueData()` only in `saveKickoffAction`. Leave other raw `getLeagueData()` existence checks unchanged.
- [ ] **Step 4: Run test file again.** Expected: all pass.
- [ ] **Step 5: Do not commit.**

### Task A3: Deduplicate webhook `safeEqual`

**Files:**
- Modify: `lib/webhook/draftbot.ts`
- Modify: `app/api/revalidate/route.ts`
- Modify: `tests/draftbot-webhook.test.ts`

**Interfaces:**
- Produces: `export function safeEqual(a: string, b: string): boolean` in `lib/webhook/draftbot.ts`.
- Consumes: route.ts and `verifyDraftBotSignature` import that shared helper.

- [ ] **Step 1: Add failing/coverage test** in `tests/draftbot-webhook.test.ts` for `safeEqual`: equal strings true, different same-length false, different length false, empty strings true.
- [ ] **Step 2: Implement** `safeEqual` in `lib/webhook/draftbot.ts` using byte-length check + `crypto.timingSafeEqual`; replace the length check in `verifyDraftBotSignature` with `safeEqual(expected.toString(), received.toString())` or equivalent comparing the same hex strings. Remove local `safeEqual` and unused `node:crypto` import from `app/api/revalidate/route.ts`; import shared `safeEqual`.
- [ ] **Step 3: Verify** `npx vitest run tests/draftbot-webhook.test.ts tests/revalidate-route.test.ts`. Expected: pass.
- [ ] **Step 4: Do not commit.**

### Task A4: Prevent cold-start fixture poisoning of league cache

**Files:**
- Modify: `lib/league/data.ts`
- Create: `tests/league-data.test.ts`

**Interfaces:**
- Produces: `export async function getLeagueData(): Promise<LeagueData>` (wraps private `unstable_cache` fetcher).
- Consumes: `fetchGoogleSheetGrid`, `fetchPublicXlsxGrid`, `parseSheetGrid`, `loadXlsxFixture`, `unstable_cache`.

- [ ] **Step 1: Write failing tests** in `tests/league-data.test.ts` with `vi.resetModules()` per test, mock `next/cache` `unstable_cache` as a real value-only cache that does NOT cache rejected promises, and mock sheet modules. Cover:
  1. production (`vi.stubEnv("NODE_ENV", "production")`), live fetch fails with no previous data -> `getLeagueData()` rejects and `loadXlsxFixture` was not called; then live fetch succeeds -> next `getLeagueData()` resolves live data (failure was not cached).
  2. non-production/test live fetch fails -> falls back to fixture parsed with source `"fixture"`.
  3. production live success then a later cache miss with live failure -> returns last good live data without calling fixture.
- [ ] **Step 2: Run `npx vitest run tests/league-data.test.ts`.** Expected: production cold-start test fails under current implementation.
- [ ] **Step 3: Implement**:
  - Make `fetchAndParseLeagueData()` strictly try live fetch/parse, set module `lastGoodData` on success, and throw live errors (log then rethrow).
  - Create private `const getCachedLeagueData = unstable_cache(fetchAndParseLeagueData, ["mdg-dl-season-3-data"], { revalidate: false, tags: ["league-data"] })`.
  - Export `async function getLeagueData()` that tries `getCachedLeagueData()`, on error logs, returns `lastGoodData` if present, throws when `process.env.NODE_ENV === "production"`, otherwise loads/parses/caches fixture in memory and returns it.
  - `refreshLeagueData()` continues to call exported `getLeagueData()`.
- [ ] **Step 4: Run test file + related tests** (`tests/league-data.test.ts`, `tests/revalidate.test.ts`, `tests/revalidate-route.test.ts`). Expected: pass.
- [ ] **Step 5: Do not commit.**

**Phase A verification:** `npm run typecheck && npm test && npm run build`.

---

## Phase B — Reliability, Scale & Deduplication

### Task B1: Fail on non-2xx logo response

**Files:**
- Modify: `lib/sheet/google-api.ts`
- Modify: `tests/google-api.test.ts`

**Interfaces:**
- Produces: unchanged `fetchGoogleSheetGrid(sheetId, apiKey): Promise<SheetGrid>` now throws on logo request failure.

- [ ] **Step 1: Add failing test** in `tests/google-api.test.ts`: FORMULA request returns status 500 -> `fetchGoogleSheetGrid` rejects with `"Google Sheets Setup logo fetch failed (500)"`; assert no `batchGet` request is made.
- [ ] **Step 2: Run `npx vitest run tests/google-api.test.ts`.** Expected: fails because failure is swallowed.
- [ ] **Step 3: Implement**: replace `if (logoRes.ok) { ... }` with an explicit `if (!logoRes.ok) { console.warn(...); throw new Error(\`Google Sheets Setup logo fetch failed (${logoRes.status})\`); }` then always parse/merge logos.
- [ ] **Step 4: Run test file.** Expected: pass (existing test still passes).
- [ ] **Step 5: Do not commit.**

### Task B2: Merge coach-link reject/revoke and type rows

**Files:**
- Modify: `lib/coach-links/repository.ts`
- Create: `tests/coach-links-repository.test.ts`

**Interfaces:**
- Produces internal `transitionCoachLinkToRejected(linkId: number, adminEmail: string, expectedStatus: "pending" | "approved"): Promise<CoachLinkMutationResult>`.
- Produces `type CoachLinkDbRow` matching `SELECT` columns; exported `rejectCoachLink` / `revokeCoachLink` signatures unchanged.

- [ ] **Step 1: Add tests** in `tests/coach-links-repository.test.ts` mocking `@/lib/db/pool` `getDb()` with a fake client that records queries. Cover:
  - `rejectCoachLink` succeeds for `pending` and returns `invalid_state` for `approved` without commit.
  - `revokeCoachLink` succeeds for `approved` and returns `invalid_state` for `pending`.
  - Shared transaction issues `BEGIN`, `SELECT ... FOR UPDATE`, `UPDATE coach_links SET status = 'rejected'...`, `COMMIT`.
- [ ] **Step 2: Run `npx vitest run tests/coach-links-repository.test.ts`.** Expected: pass or adapt mock to capture current query behavior; keep tests as regression.
- [ ] **Step 3: Implement**:
  - Replace every `any` in repository with typed row types (`CoachLinkDbRow` plus small typed query generics for subset selects); use `SELECT 1 AS found` if needed.
  - Replace `catch (e: any)` with unknown narrowing (`typeof e === "object" && e !== null && "code" in e && e.code === "23505"`).
  - Merge reject/revoke transaction body into `transitionCoachLinkToRejected`; `rejectCoachLink` calls with `"pending"`, `revokeCoachLink` calls with `"approved"`.
- [ ] **Step 4: Run test file + `tests/coach-links.test.ts`.** Expected: pass.
- [ ] **Step 5: Do not commit.**

### Task B3: Cache transaction proposals with invalidation

**Files:**
- Modify: `lib/league/transactions-repo.ts`
- Create: `tests/transactions-repo.test.ts`

**Interfaces:**
- Produces: unchanged exports `listTransactionProposals`, `createTransactionProposal`, `reviewTransactionProposal`.
- Adds cache tag `"proposals"`.

- [ ] **Step 1: Add tests** in `tests/transactions-repo.test.ts` mocking `next/cache` (`unstable_cache` identity wrapper, `revalidateTag` spy) and `@/lib/db/pool`. Cover:
  - `listTransactionProposals` queries Postgres and maps rows.
  - `createTransactionProposal` calls `revalidateTag("proposals", { expire: 0 })` after insert.
  - `reviewTransactionProposal` calls it after successful update and does not call it when update returns no row.
  - Missing `DATABASE_URL` returns `[]` from cached list without calling `getDb`.
- [ ] **Step 2: Run `npx vitest run tests/transactions-repo.test.ts`.** Expected: invalidation tests fail.
- [ ] **Step 3: Implement** in `lib/league/transactions-repo.ts` modeled on `lib/league/announcements.ts`:
  - import `{ revalidateTag, unstable_cache } from "next/cache"`.
  - wrap select query in `const fetchProposalsCached = unstable_cache(async (): Promise<TransactionProposal[]> => { ... }, ["mdg-dl-transaction-proposals"], { revalidate: false, tags: ["proposals"] })`.
  - `listTransactionProposals()` returns `fetchProposalsCached()`.
  - after successful insert and successful update, call `try { revalidateTag("proposals", { expire: 0 }); } catch {}` (matching announcements style).
- [ ] **Step 4: Run test file + `tests/transaction-actions.test.ts`.** Expected: pass.
- [ ] **Step 5: Do not commit.**

### Task B4: Confirm DraftBot test script mode

**Files:**
- Verify only: `scripts/test-revalidate.sh`

- [ ] **Step 1: Run `bash -n scripts/test-revalidate.sh`** and inspect `--draftbot` branch signs timestamp + body with HMAC-SHA256 and sends `X-DraftBot-Timestamp`/`X-DraftBot-Signature`. No code change if already correct (it is in working tree).
- [ ] **Step 2: Do not commit.**

**Phase B verification:** `npm run typecheck && npm test && npm run build`.

---

## Phase C — Polish & Hygiene

### Task C1: Add `metadataBase`

**Files:**
- Modify: `app/layout.tsx`

- [ ] **Step 1: Implement** `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://mdg-draft-league.anonymespy.tech")` inside `export const metadata: Metadata`.
- [ ] **Step 2: Verify later with build** that metadataBase warning is gone. Do not add env secret/config.

### Task C2: Remove Turbopack fixture path warning

**Files:**
- Modify: `lib/sheet/xlsx-fixture.ts`
- Verify callers (currently `lib/league/data.ts`, `tests/parser.test.ts` call with no arguments).

- [ ] **Step 1: Implement** by removing the `fixturePath` parameter from `loadXlsxFixture()` and resolving the fixture with a static asset reference, e.g. `fileURLToPath(new URL("../../fixtures/MDG_DL_Saison_3_-_Official.xlsx", import.meta.url))` (or equivalent static path that Turbopack traces only that one file). Keep `gridFromWorkbook` unchanged.
- [ ] **Step 2: Run `npx vitest run tests/parser.test.ts tests/league-data.test.ts`.** Expected: pass.
- [ ] **Step 3: Verify with `npm run build`** that the dynamic filesystem tracing warning is gone. If the chosen static form still warns, adjust only this file until the warning is gone; do not silence warnings globally.

### Task C3: Upgrade SheetJS to patched 0.20.3

**Files:**
- Modify: `package.json`, `package-lock.json` (via npm install)
- Verify: `lib/sheet/google-api.ts`, `lib/sheet/xlsx-fixture.ts`, `tests/parser.test.ts`, `tests/google-api.test.ts`

- [ ] **Step 1: Run** `npm install --save https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`. Confirm `node_modules/xlsx/package.json` version is `0.20.3`.
- [ ] **Step 2: Run** `npm test` and `npm run build`; confirm XLSX parsing tests and build pass. Run `npm audit --json` and confirm no `xlsx` advisory remains (other unrelated advisories may exist).
- [ ] **Step 3: Do not commit.**

### Task C4: Deduplicate agent skill directories

**Files:**
- Modify: `.agent/skills/impeccable` -> symlink to `../../.opencode/skills/impeccable`
- Modify: `.gemini/skills/impeccable` -> symlink to `../../.opencode/skills/impeccable`
- Keep distinct configs: `.agents/hooks.json`, `.gemini/settings.json`, `.opencode/commands/impeccable.md`, `.opencode/skills/impeccable`.

- [ ] **Step 1: Replace duplicate directories with relative symlinks** to the canonical `.opencode/skills/impeccable` tree, preserving `.agent` and `.gemini` hook config paths (they follow symlinks). Verify `test -f .agent/skills/impeccable/scripts/impeccable`, `test -f .gemini/skills/impeccable/scripts/impeccable`, and both `readlink` targets resolve.
- [ ] **Step 2: Do not stage/commit.** Note the diff will show deleted duplicate files and new symlink entries; that is expected.

### Task C5: Documentation and final audit checklist

**Files:**
- Modify: `docs/HANDOFF.md`
- Modify: `docs/HANDOFF-PONYTAIL-AUDIT.md`

- [ ] **Step 1: Update `docs/HANDOFF.md`** cache/security/verification notes:
  - `listTransactionProposals()` cached with tag `"proposals"` and invalidated on create/review.
  - `getLeagueData()` does not cache fixture fallback; production cold-start failure throws, last-good in-memory data may be served outside cache.
  - SheetJS version is 0.20.3 from official tarball.
  - metadataBase set in `app/layout.tsx`.
  - New test baseline (run `npm test` and record exact files/tests).
- [ ] **Step 2: Mark audit execution-plan checkboxes complete** in `docs/HANDOFF-PONYTAIL-AUDIT.md` except any item intentionally deferred (there should be none; note `DRAFTBOT_WEBHOOK_SECRET` production live test remains user-owned).
- [ ] **Step 3: Final verification**:
  `npm run typecheck && npm test && npm run build && bash -n scripts/test-revalidate.sh && git diff --check`.
  Expected: all pass; build shows neither `metadataBase` nor xlsx-fixture tracing warning.
- [ ] **Step 4: Do not commit.**
