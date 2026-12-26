# Audit Upgrade & Optimization — Changelog

Date: 2026-12-26  
Branch: `preview`

## Summary

Implemented the 4-phase audit upgrade covering standings parity with the official Google Sheet, unified match overrides, ISR + Postgres caching, Neon Fluid Compute pooling, security/validation hardening, UI/UX motion cleanup, and repository hygiene.

---

## Phase 1 — Data Parity & Correctness

- **BO3 Standings & Strength of Schedule (`lib/league/standings.ts`, `lib/sheet/schemas.ts`):**
  - Added `points` (`2-0` = 3 pts, `2-1` = 2 pts / 1 pt, `0-2` = 0 pts), `gamesWon`, `gamesLost`, and `sos` to `StandingRowSchema`.
  - Updated `compareStandingRows()` to rank by `points → wins → diff → H2H → sos → coachId`.
- **Override-Aware Data Loader (`lib/league/data.ts`):**
  - Added `getEffectiveLeagueData()` combining `getLeagueData()` with cached `listMatchResultOverrides()` and recomputed `weeklyStandings`.
  - Wired `getEffectiveLeagueData()` into `/`, `/classement`, `/matchs`, `/matchs/[week]/[id]`, `/coachs`, `/coachs/[slug]`, `/pronostics`, and both OpenGraph image routes.
- **Sheet Logo, Discord ID & Draft Pool Parsing (`lib/sheet/google-api.ts`, `lib/sheet/parser.ts`):**
  - Removed `"Setup"` from `CORE_TABS` so `batchGet` no longer overwrites `Setup` `=IMAGE()` logo formulas; fetches the full `Setup!A1:Z1000` range so the draft pool is not truncated.
  - Fetches `Data` separately with `FORMATTED_VALUE` to preserve 18-digit Discord IDs, and parses coach Discord IDs from `Data` rows 23–37 (`B:D`) plus official draft pool/ban prices from `Setup!O5:P` (`draftPool`).
- **Tests (`tests/standings.test.ts`, `tests/parser.test.ts`, `tests/google-api.test.ts`):**
  - Updated unit tests to verify BO3 points, GW/GL, SoS, `discordId`, `draftPool`, and the keyed Sheets request ranges/render options.

## Phase 2 — Performance, ISR & Neon Optimization

- **ISR Unlocked (`app/layout.tsx`, `components/layout/AppShell.tsx`, `components/auth/HeaderAuthControl.tsx`, `app/api/me/route.ts`, `app/page.tsx`, `app/api/data-status/route.ts`):**
  - Removed `await getSessionUser()` from `RootLayout` (made `initialUser`/`initialIsAdmin` optional in `AppShell`), keeping public routes cookie-free.
  - `HeaderAuthControl` hydrates client-side via a lightweight `/api/me` fetch without loading the Neon auth client chunk.
  - Replaced `export const dynamic = "force-dynamic"` with `export const revalidate = 60` on `/` and `/api/data-status`.
- **Cached Postgres Reads (`lib/league/match-overrides.ts`, `lib/league/announcements.ts`, `lib/league/draft-state.ts`, `lib/predictions/repository.ts`):**
  - Wrapped `listMatchResultOverrides`, `listAnnouncements`, `getDraftState`, and `listKickoffs` in `unstable_cache` (`revalidate: 60`) with dedicated tags (`overrides`, `announcements`, `draft-state`, `kickoffs`) and `revalidateTag(..., { expire: 0 })` on mutations.
- **Fluid Compute Pool & Indexes (`lib/db/pool.ts`, `migrations/004_indexes.sql`):**
  - Added `@vercel/functions` and attached `attachDatabasePool(pool)` with `max: 10`, `idleTimeoutMillis: 15_000`, and `connectionTimeoutMillis: 5_000`.
  - Created `migrations/004_indexes.sql` adding indexes on `predictions(match_key)`, `coach_links(status)`, `transaction_proposals(status, created_at DESC)`, `transaction_proposals(coach_id)`, and `league_announcements(created_at DESC, id DESC)`.

## Phase 3 — Security, Validation & Auth UX

- **`/api/revalidate` Hardening (`app/api/revalidate/route.ts`):**
  - Restricted secret input to the `Authorization: Bearer <secret>` header (removed `?secret=` query parameter) and compared with `crypto.timingSafeEqual`.
- **Discord Coach-Link Auto-Verification (`app/actions/account.ts`):**
  - `requestCoachLinkAction` now auto-approves when the user's linked Discord ID matches `coach.discordId` from the sheet, and logs if auto-approval fails so the pending request remains visible.
- **Transaction Proposal Validation (`app/transactions/actions.ts`):**
  - Fail-closed validation of `pokemonOut` on the coach's active roster, `faRemaining > 0`, `pokemonIn` in `draftPool` (not banned at cost `99`, not already drafted), budget `≤ 100`, and trade partner roster ownership; covered by `tests/transaction-actions.test.ts` and `tests/account-actions.test.ts`.

## Phase 4 — UI/UX Polish & Repo Hygiene

- **Standings & Avatars (`components/league/StandingsTable.tsx`, `components/league/CoachAvatar.tsx`):**
  - Added `Pts` and `G` (`GW-GL`) columns, `scope="col"`, and `<caption className="sr-only">` to `StandingsTable`.
  - Added `width`/`height` attributes and `onError` initials fallback to `CoachAvatar`.
- **Motion & Navigation (`app/globals.css`, `components/layout/AppShell.tsx`):**
  - Removed the infinite `.scoreboard::after` sweep animation, blanket grid stagger, `box-shadow` hover transitions, and dead keyframes.
  - Lowered desktop navigation breakpoint from `xl` to `lg`.
- **Repo Hygiene (`package.json`, `neon.ts`, `.gitignore`):**
  - Moved `@openrouter/sdk` to `devDependencies`, removed unused `buckets` from `neon.ts`, and added `.idea/` to `.gitignore`.

---

## Verification

- `npm run typecheck`: **PASS** (0 errors)
- `npm test`: **PASS** (14 test files, 90/90 tests)
- `npm run build`: **PASS** (`next build` on Next.js 16.5.3 Turbopack; `/`, `/api/data-status`, `/coachs`, `/coachs/[slug]`, `/draft`, `/pokemon`, `/regles`, `/transactions` built as ISR/SSG `1m 1y`)
