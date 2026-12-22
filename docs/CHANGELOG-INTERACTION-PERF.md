# Interaction Performance — `/classement` → "Matchs"

Date: 2026-12-22
Branch: `preview`

## Problem

Vercel Toolbar Interaction Timing reported a 200 ms interaction when clicking "Matchs" from `/classement`:

- Input delay: 182 ms (91% of total)
- Click: 7 ms
- Render: 10 ms

## Root causes

- `HeaderAuthControl` imported `authClient` from `@neon/auth`, loading a 257 KB JS chunk on every page and calling `/api/auth/get-session` after render.
- Under 4× CPU throttling, module evaluation took ~108 ms and hydration produced 120–130 ms long tasks.
- `/classement` prefetched every coach link (14 rows, 28 `_rsc` requests) on load, on top of 18 nav prefetches.

## Changes

- `components/auth/HeaderAuthControl.tsx`
  - Removed `authClient.useSession()`, the Neon auth client import, and the `/api/me` fetch.
  - Uses server-rendered `initialUser` and `initialIsAdmin` props directly.
  - Sign-out still refreshes the server layout through `router.refresh()`.
- `components/league/StandingsTable.tsx`
  - Disabled automatic prefetch on coach row links.
- `components/league/WeekSelector.tsx`
  - Disabled automatic prefetch on week links.

## Results (local production build)

- `/classement` no longer loads the 257 KB auth chunk or calls `/api/auth/get-session`.
- Initial `_rsc` prefetch requests: 46 → 18.
- Module evaluation under 4× CPU throttling: ~108 ms → ~70 ms.
- Click test input delay after load: ~2–4 ms.
- `/classement` → `/matchs` client navigation: ~94 ms, no console errors.

## Verification

- `npm run typecheck` — pass
- `npm test` — 84/84 pass
- `npm run build` — pass (existing non-fatal warnings: `metadataBase`, `xlsx-fixture` trace)

## Tradeoff

Live cross-tab session sync in the header was removed. Sign-in/out still updates after navigation or `router.refresh()`.
