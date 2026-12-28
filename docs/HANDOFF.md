# Mada Draft League - Technical Handoff (Agent Guide)

This document provides the current operational and architectural handoff for agents and developers working on the Mada Draft League website (`preview` branch).

---

## Architecture & Stack Overview

- **Framework:** Next.js 16.5.3 (App Router, Turbopack) with React 19.
- **Styling:** Tailwind CSS v4 with custom design tokens (`app/globals.css`).
- **Database & Auth:**
  - Neon Managed Better Auth (`@neon/auth` 0.9.x) with Discord (recommended) and Google OAuth; email/password disabled.
  - PostgreSQL via `pg` pool (`lib/db/pool.ts`), attached to Vercel Fluid Compute via `@vercel/functions` (`attachDatabasePool`).
- **Data Source:** Google Sheets API v4 / public XLSX fallback (`lib/sheet/google-api.ts`, `lib/sheet/parser.ts`), unified with DB overrides via `getEffectiveLeagueData()` (`lib/league/data.ts`).
- **Language:** French (`lib/i18n/fr.ts`).
- **Navigation & Loading UX:** Top `2px` progress bar via `NavigationProgress` (`components/layout/NavigationProgress.tsx`, wrapped in `<Suspense fallback={null}>` in `AppShell.tsx`, route helpers in `lib/navigation.ts`, timer controller in `lib/navigation-progress.ts`) starts only for accepted client-side same-origin navigation through `NavigationLink` (`Link.onNavigate`, so canceled clicks never flash or announce loading) and Back/Forward (`popstate`), with a 120 ms flicker guard, a 400 ms delayed `Chargement…` live status, a 12 s safety timeout, bfcache cleanup, and fake-timer regression coverage in `tests/navigation-progress.test.ts`; accessible focus-trapped mobile "Plus" drawer with `inert` on header/main/footer/bottom nav and focus restored to "Plus" only after `inert` is removed on explicit close (route changes do not steal focus); reusable skeleton primitives (`components/ui/Skeleton.tsx`) and layout-matched `loading.tsx` boundaries across all 13 routes, including 7 section placeholders in `app/admin/loading.tsx` matching `app/admin/page.tsx`. Global smooth scrolling is intentionally not applied so Next.js route scroll resets stay instant. See [CHANGELOG-SMOOTH-UX.md](CHANGELOG-SMOOTH-UX.md).

---

## Key Architecture & Caching Rules

1. **Unified League Data & BO3 Standings**
   - Always use `getEffectiveLeagueData()` (not raw `getLeagueData()`) in public pages so admin match overrides and recomputed BO3 standings (`points`, `wins`, `losses`, `gamesWon`, `gamesLost`, `diff`, `sos`) stay consistent.
   - `fetchGoogleSheetGrid()` must **not** include `"Setup"` in `CORE_TABS`, otherwise `batchGet` overwrites the `=IMAGE()` logo formulas fetched separately.
   - Coach Discord IDs are parsed from `Data` rows 23–37 (`B:D`), and the official draft/ban pool is parsed from `Setup!O5:P`.

2. **ISR & Postgres Caching (Scale-to-Zero Friendly)**
   - `app/layout.tsx` (`RootLayout`) is cookie-free — do **not** call `getSessionUser()` in `RootLayout`, or all public routes opt out of ISR. `HeaderAuthControl` hydrates client-side.
   - `getLeagueData()` (`unstable_cache`, tag `league-data`) has **no time-based revalidation** (`revalidate: false`); public pages and `/api/data-status` also use `revalidate = false`. League data only refreshes on `POST /api/revalidate` (Fandry DraftBot signed webhook via `DRAFTBOT_WEBHOOK_SECRET`, manual Bearer webhook via `REVALIDATE_SECRET`), the **hourly** `Indian/Antananarivo` Vercel schedule in `vercel.json` (`0 * * * *`, authenticated with `CRON_SECRET`), or the admin refresh button. `refreshLeagueData()` expires the cache, invalidates the root layout and `/api/data-status`, then immediately calls `getLeagueData()` so the fresh fetch populates the cache.
   - Hot Postgres reads (`listMatchResultOverrides`, `listAnnouncements`, `getDraftState`, `listKickoffs`) use `unstable_cache` with `revalidate: false` and tags `overrides`, `announcements`, `draft-state`, and `kickoffs`. Mutations invalidate them with `revalidateTag(<tag>, { expire: 0 })` and revalidate the affected pages, so there is no time-based automatic refresh.

3. **Security & Server Validation**
   - `POST /api/revalidate` supports two auth modes:
     - **Fandry DraftBot webhook** (`https://docs.fandry.tech/webhook`): when `X-DraftBot-Signature` or `X-DraftBot-Timestamp` is present, verifies HMAC-SHA256 (`sha256=<hex>` over `"<timestamp>." + rawBody`) with `DRAFTBOT_WEBHOOK_SECRET` (`lib/webhook/draftbot.ts`) and a 5-minute replay window before JSON parsing; responds `200` immediately and runs `refreshLeagueData()` inside Next.js `after()`.
     - **Bearer auth**: accepts `Authorization: Bearer <secret>` matching `REVALIDATE_SECRET` or `CRON_SECRET` (trimmed, `crypto.timingSafeEqual`, no query-string secret).
   - `requestCoachLinkAction` (`app/actions/account.ts`) auto-approves coach links when the user's linked Discord ID matches `coach.discordId` from the sheet.
   - `proposeTransactionAction` (`app/transactions/actions.ts`) validates active roster ownership, `faRemaining`, `draftPool` availability/bans (`cost !== 99`), 100-pt budget, and trade partner roster ownership.

4. **Database Rules & Migrations**
   - Migrations live in `migrations/001_phase2.sql` through `migrations/004_indexes.sql`.
   - Apply pending migrations with `npm run db:migrate`.
   - Numeric IDs from Postgres `int8` columns must be cast via `Number()`.

---

## Verification Commands

Always run before committing or claiming completion:

```bash
npm run typecheck
npm test
npm run build
```

Current baseline: `tsc --noEmit` (0 errors), `vitest run` (18 files, 129/129 passing), `next build` (0 errors).

## Operational Follow-ups

1. `migrations/004_indexes.sql` is applied and verified on Neon `preview` and `production`; apply it to any new branch with `npm run db:migrate`.
2. `.idea/` is ignored in `.gitignore` and untracked from Git.
3. Set `DRAFTBOT_WEBHOOK_SECRET` (private secret shared with the Fandry DraftBot), `CRON_SECRET` (hourly fallback schedule), and `REVALIDATE_SECRET` (manual trigger) in Vercel (`preview` + `production`). Static schedules on Preview start inactive by default and must be enabled in Vercel if preview cron runs are wanted.
