# Mada Draft League - Technical Handoff (Agent Guide)

This document provides the current operational and architectural handoff for agents and developers working on the Mada Draft League website (`preview` branch).

---

## Architecture & Stack Overview

- **Framework:** Next.js 16.5.3 (App Router, Turbopack) with React 19.
- **Styling:** Tailwind CSS v4 with custom design tokens (`app/globals.css`).
- **Database & Auth:**
  - Neon Managed Better Auth (`@neon/auth` 0.9.x) providing email/password and Discord OAuth.
  - PostgreSQL via `pg` pool (`lib/db/pool.ts`), attached to Vercel Fluid Compute via `@vercel/functions` (`attachDatabasePool`).
- **Data Source:** Google Sheets API v4 / public XLSX fallback (`lib/sheet/google-api.ts`, `lib/sheet/parser.ts`), unified with DB overrides via `getEffectiveLeagueData()` (`lib/league/data.ts`).
- **Language:** French (`lib/i18n/fr.ts`).

---

## Key Architecture & Caching Rules

1. **Unified League Data & BO3 Standings**
   - Always use `getEffectiveLeagueData()` (not raw `getLeagueData()`) in public pages so admin match overrides and recomputed BO3 standings (`points`, `wins`, `losses`, `gamesWon`, `gamesLost`, `diff`, `sos`) stay consistent.
   - `fetchGoogleSheetGrid()` must **not** include `"Setup"` in `CORE_TABS`, otherwise `batchGet` overwrites the `=IMAGE()` logo formulas fetched separately.
   - Coach Discord IDs are parsed from `Data` rows 23–37 (`B:D`), and the official draft/ban pool is parsed from `Setup!O5:P`.

2. **ISR & Postgres Caching (Scale-to-Zero Friendly)**
   - `app/layout.tsx` (`RootLayout`) is cookie-free — do **not** call `getSessionUser()` in `RootLayout`, or all public routes opt out of ISR. `HeaderAuthControl` hydrates client-side.
   - Hot Postgres reads (`listMatchResultOverrides`, `listAnnouncements`, `getDraftState`, `listKickoffs`) are cached for 60s via `unstable_cache` with tags `overrides`, `announcements`, `draft-state`, and `kickoffs`. Mutations invalidate them with `revalidateTag(<tag>, { expire: 0 })`.

3. **Security & Server Validation**
   - `POST /api/revalidate` requires `Authorization: Bearer <REVALIDATE_SECRET>` compared with `crypto.timingSafeEqual` (no query-string secret).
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

Current baseline: `tsc --noEmit` (0 errors), `vitest run` (14 files, 90/90 passing), `next build` (0 errors).

## Operational Follow-ups

1. `migrations/004_indexes.sql` is applied and verified on Neon `preview` and `production`; apply it to any new branch with `npm run db:migrate`.
2. `.idea/` is ignored in `.gitignore` and untracked from Git.
