# MDG Draft League S3 — Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and verify the Phase 1 public mobile-first Next.js website for **MDG Draft League Saison 3** using the Stitch design system (`#0B1020`, `#151B2E`, `#FFC933`, `#E5334B`), real-time Google Sheets API v4 ingestion (with local `.xlsx` fixture fallback and last-good-data fail-safe), animated Pokémon Showdown sprites, and all 10 French-first routes.

**Architecture:** A unified `SheetGrid` abstraction (`Record<string, (string | number | null)[][]>`) decouples data fetching from parsing: `lib/sheet/google-api.ts` fetches all relevant tabs in one `spreadsheets.values.batchGet` call, while `lib/sheet/xlsx-fixture.ts` reads `fixtures/MDG_DL_Saison_3_-_Official.xlsx` for local dev and unit tests. Pure parsers (`lib/sheet/parser.ts`) validate with Zod (`lib/sheet/schemas.ts`), normalize Pokémon names/forms to Showdown sprite IDs (`lib/pokemon/sprites.ts`), and recompute weekly standings history from `Schedule` (`lib/league/standings.ts`). UI components follow the Stitch design tokens and HTML screens (`accueil`, `classement`, `profil_d_un_coach`).

**Tech Stack:** Next.js 15/16 (App Router), TypeScript (strict), Tailwind CSS v4, Lucide icons, Zod, Vitest, `xlsx` (SheetJS) for fixture reading, `next/og` for dynamic share cards.

**Spec:** `PROJECT_SPEC.md` + Stitch Design System (`mdg_draft_league_design_system.md`).

## Global Constraints
- Primary language: **French** (`fr`), all user-visible strings through `lib/i18n/fr.ts`.
- Mobile-first (`360px`+ safe), bottom tab bar on mobile (`Accueil`, `Classement`, `Matchs`, `Coachs`, `Plus`), sticky top nav on desktop.
- Google Sheets API key stays **server-side only**; never expose `GOOGLE_SHEETS_API_KEY` to client components.
- Standings and week-by-week history are **recomputed from `Schedule`**, not copied from the `Standings` tab.
- Fail-safe: if live sheet fetch/parse fails, serve last-good cached data (or fixture fallback in dev) and log the error.
- Never use the official Pokémon logo; display original MDG Draft League crest + fan-project disclaimer in footer.

## Review Focus
1. Empty/unplayed matches in `Schedule` (`vs.` rows without scores or coaches) must cleanly map to `status: "scheduled"` without `NaN` scores or crashing standings computation.
2. Diacritics and special characters in coach names (`Emperør9`, `Giovanni`, `Deus Bidoof`) must produce clean URL slugs (`emperor9`, `giovanni`, `deus-bidoof`).
3. Special Pokémon forms (`Mega Charizard Y (M)`, `Mega Froslass (M)`, `Indeedee-F`, `Basculegion-Male`, `Hisuian Decidueye`, `Galarian Slowking`, `Alolan Ninetales`, `Rotom-Heat`, `Mr. Rime`, `Sirfetch'd`) must normalize deterministically to Showdown sprite IDs with an `onError` static/placeholder fallback.
4. Coach tabs (`<Coach Name>`) and `Draft` 2-band layout (coaches 1–10 in rows 5–15, coaches 11–14 in rows 20–30) must parse all 14 coaches without truncating coaches 11–14.
5. Mobile viewport (`360px`) must have zero horizontal overflow on standings tables, match cards, and bottom nav clearance.

---

### Task 1: Scaffold Next.js App, Design Tokens, and Test Runner
- [ ] **Step 1:** Initialize `package.json`, Next.js (App Router, TypeScript strict), Tailwind CSS, `zod`, `lucide-react`, `xlsx`, and `vitest`.
- [ ] **Step 2:** Configure Google Fonts (`Space Grotesk`, `Inter`, `Space Mono`) in `app/layout.tsx` and Stitch color/radius/motion tokens in `app/globals.css`.
- [ ] **Step 3:** Create `lib/i18n/fr.ts` with all French UI labels, navigation items, and disclaimer copy.
- [ ] **Step 4:** Verify `npm run typecheck` and `npm test` run cleanly.

### Task 2: Sprite Normalization, Types, Zod Schemas & Fixture Reader
- [ ] **Step 1:** Write unit tests (`tests/sprites.test.ts`) covering all Pokémon forms in the Season 3 fixture (Megas, `(M)` Mega Captain tag, Regional forms, Gendered forms, Rotom, punctuation like `Sirfetch'd` / `Mr. Rime`).
- [ ] **Step 2:** Implement `lib/pokemon/sprites.ts` (`stripMegaCaptainTag`, `normalizePokemonSpriteId`, `getShowdownSpriteUrl`, `getFallbackSpriteUrl`) and verify tests pass.
- [ ] **Step 3:** Create `lib/sheet/schemas.ts` (Zod schemas & strict TypeScript types for `LeagueData`, `League`, `Coach`, `Pick`, `Match`, `Transaction`, `PokemonStat`, `StandingRow`, `MatchDetail`).
- [ ] **Step 4:** Create `lib/sheet/xlsx-fixture.ts` to read `fixtures/MDG_DL_Saison_3_-_Official.xlsx` into `SheetGrid`.

### Task 3: Sheet Parser, Standings Recomputer & Live API Loader
- [ ] **Step 1:** Write unit tests (`tests/parser.test.ts` and `tests/standings.test.ts`) verifying all 14 coaches, 140 draft picks, Mega Captains, 7-week schedule, transactions, coach rosters/types/base stats, and synthetic multi-week standings + tie-breakers + streaks.
- [ ] **Step 2:** Implement `lib/sheet/parser.ts` (parsing `Setup`, `Draft` 2-band, `Schedule`, `Transactions`, `Pokémon Stats`, `MVP Race`, `Match Stats`, and individual `<Coach>` tabs) and `lib/league/standings.ts` (recomputing `WeeklyStandings` per week).
- [ ] **Step 3:** Implement `lib/sheet/google-api.ts` (`spreadsheets.values.batchGet` with `GOOGLE_SHEETS_API_KEY` + `GOOGLE_SHEET_ID`) and `lib/league/data.ts` (Next.js `unstable_cache` / ISR + last-good-data fallback + fixture fallback when env vars are unset) + `app/api/revalidate/route.ts`.
- [ ] **Step 4:** Run `npm test` and confirm all parser, sprite, and standings tests pass.

### Task 4: Shared Design System Components & App Shell
- [ ] **Step 1:** Create `components/layout/AppShell.tsx` (desktop sticky top nav with MDG crest, season badge, Discord CTA; mobile top bar + fixed bottom 5-tab bar `Accueil`, `Classement`, `Matchs`, `Coachs`, `Plus` with drawer/sheet for `Pokémon`, `Draft`, `Transactions`, `Règles`; footer with fan-project disclaimer).
- [ ] **Step 2:** Create reusable UI components matching Stitch: `components/league/CoachAvatar.tsx`, `components/league/TypeChip.tsx`, `components/league/PokemonSprite.tsx` (with `onError` fallback), `components/league/MatchCard.tsx`, `components/league/WeekSelector.tsx`, `components/league/StandingsTable.tsx`.

### Task 5: Phase 1 Pages & Dynamic OG Share Cards
- [ ] **Step 1:** Build `/` (`app/page.tsx` — Home: Season hero banner, Discord CTA, current week upcoming matches, Top 3 standings, latest transactions).
- [ ] **Step 2:** Build `/classement` (`app/classement/page.tsx` — Standings with `?week=N` history selector, rank badges, record, diff, streak).
- [ ] **Step 3:** Build `/matchs` (`app/matchs/page.tsx` — Week tabs + match cards) and `/matchs/[week]/[id]` (`app/matchs/[week]/[id]/page.tsx` — Match detail with both rosters and per-Pokémon K/D when available).
- [ ] **Step 4:** Build `/coachs` (`app/coachs/page.tsx` — 14-coach grid) and `/coachs/[slug]` (`app/coachs/[slug]/page.tsx` — Coach profile with roster, Mega Captain badge, types, base stats, schedule, dropped Pokémon, transactions).
- [ ] **Step 5:** Build `/pokemon` (`app/pokemon/page.tsx` — Drafted Pokémon explorer + type filter + MVP Race), `/draft` (`app/draft/page.tsx` — Draft recap board by round/coach), `/transactions` (`app/transactions/page.tsx` — Free agency feed + remaining F/A), and `/regles` (`app/regles/page.tsx` — League rules & about).
- [ ] **Step 6:** Add dynamic `next/og` share images (`app/opengraph-image.tsx`, `app/coachs/[slug]/opengraph-image.tsx`, `app/matchs/[week]/[id]/opengraph-image.tsx`).

### Task 6: Verification & Build Check
- [ ] **Step 1:** Run `npm test`, `npm run typecheck`, and `npm run build` to verify zero TypeScript, lint, or Next.js build errors.
- [ ] **Step 2:** Start dev/prod server and verify rendered HTML/HTTP 200 across all 10 routes + `/api/revalidate`.
