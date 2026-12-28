# Sheet Webhook & Weekly Refresh — Changelog

Date: 2026-12-26  
Branch: `preview`

## Summary

Replaced time-based sheet refresh with an authenticated on-demand webhook and a weekly Vercel schedule (Sunday 23:59, `Indian/Antananarivo`).

## Changes

- **Immediate sheet refresh (`lib/league/revalidate.ts`, `app/api/revalidate/route.ts`):**
  - `POST /api/revalidate` now calls `refreshLeagueData()`, which expires the `league-data` cache, revalidates the root layout and `/api/data-status`, then immediately awaits `getLeagueData()` so the fresh sheet data is fetched and cached.
  - Response includes `revalidated`, `source`, `updatedAt`, and `timestamp`.
- **Webhook auth (`app/api/revalidate/route.ts`):**
  - Accepts `Authorization: Bearer <secret>` when the secret matches `REVALIDATE_SECRET` (sheet updater) or `CRON_SECRET` (Vercel schedule); constant-time comparison, fails closed when unset, no query-string secrets.
- **No automatic refresh (`lib/league/data.ts`, `lib/league/announcements.ts`, `lib/league/draft-state.ts`, `lib/league/match-overrides.ts`, `lib/predictions/repository.ts`, `app/page.tsx`, `app/api/data-status/route.ts`):**
  - Sheet data and Postgres caches use `revalidate: false`; public pages and `/api/data-status` use `revalidate = false` with tags.
  - Admin mutations explicitly revalidate affected paths, including `/` for kickoff changes and `/coachs`, `/coachs/[slug]` for match results.
- **Admin refresh (`app/admin/actions.ts`):**
  - Refresh button awaits `refreshLeagueData()` so the response reflects freshly fetched data.
- **Weekly schedule (`vercel.json`):**
  - Vercel Schedules path schedule `refresh-league-data`: cron `59 23 * * 0`, timezone `Indian/Antananarivo`, `POST /api/revalidate` authenticated with `CRON_SECRET`.
- **Local test helper (`scripts/test-revalidate.sh`):**
  - Reads `REVALIDATE_SECRET` from env / `.env.local` / `.env`, calls preview `/api/revalidate` via `vercel curl` with Deployment Protection bypass, prints status/body, and exits non-zero on failure.
- **Docs/config (`.env.example`, `README.md`, `docs/HANDOFF.md`):**
  - Documented `REVALIDATE_SECRET` / `CRON_SECRET`, Apps Script webhook example, and weekly schedule setup.

## Operational Notes

- Set `REVALIDATE_SECRET` and `CRON_SECRET` in Vercel (Preview + Production); env changes only reach new deployments, so redeploy after changing them.
- `REVALIDATE_SECRET` is sensitive in Vercel: preview/production `vercel env pull` writes `[SENSITIVE]`; read it via Development pull or password manager.
- Preview path schedules start inactive by default; enable in Vercel dashboard if preview scheduled runs are needed.
- Vercel may start the schedule inside its jitter window (up to 15 minutes on Hobby).

## Verification

- `npm run typecheck` — passed
- `npm test` — 16 files, 95/95 tests
- `npm run build` — passed
- Manual preview webhook check via `scripts/test-revalidate.sh`: 401 until preview is redeployed after `REVALIDATE_SECRET` update; production POST returned 200 with fresh `source`/`updatedAt`.
