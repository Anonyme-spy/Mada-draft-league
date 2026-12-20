# Phase 2 Implementation & Changelog Log

This document logs all changes, design decisions, bug fixes, and verification steps performed during Phase 2 development.

---

## Summary of Changes

### 1. Database Schema & Migration (`migrations/001_phase2.sql`)
- Created tables:
  - `user_profiles`: stores `user_id`, `display_name`, `bio`, timestamps.
  - `coach_links`: stores `user_id`, `coach_id`, `discord_account_id`, `status` (`pending`, `approved`, `rejected`), timestamps.
  - `match_kickoffs`: stores `match_key`, `kickoff_at`, `updated_by`, timestamps.
  - `predictions`: stores `user_id`, `match_key`, `pick_coach_id`, timestamps.
- Added partial unique indexes ensuring one approved link per user and one approved link per coach.

### 2. Repositories & Database Pool
- `lib/db/pool.ts`: Configured robust connection pooling via `pg` singleton (`globalThis.__mdgPool`), fixing premature production pool exhaustion.
- `lib/profiles/repository.ts`: Profile upsert and retrieval helpers.
- `lib/coach-links/repository.ts`: Transactional coach-link creation, approval, rejection, and revocation. Fixed bigint `id` string casting (`Number(row.id)`) to resolve admin action failures.
- `lib/predictions/repository.ts`: Kickoff time storage and prediction save logic with strict time/status validation.

### 3. Authentication & Sessions
- `app/api/auth/[...path]/route.ts`: Neon Managed Better Auth handler routing.
- `lib/auth/session.ts`: Server session extraction and account inspection (`getSessionUser`, `getLinkedDiscordAccountId`).
- `lib/auth/redirect.ts`: Strict internal redirect path sanitizer preventing open redirects.
- `components/auth/EmailAuthForm.tsx`: Updated post-auth submission handling to use `window.location.assign()` ensuring immediate header state refresh.

### 4. Pages & Server Actions
- `/compte`: Profile editing, Discord linking, coach-link request form with graceful fallback for stale coach IDs.
- `/pronostics`: Match prediction interface with kickoff countdowns and server-side lock enforcement.
- `/admin`: Admin dashboard for kickoff management, coach-link approvals/rejections, and data revalidation.
- Revalidation endpoint: `POST /api/revalidate`.

### 5. Internationalization & Localization (`lib/i18n/fr.ts`)
- Added comprehensive French copy groups for `auth`, `account`, `predictions`, and `admin`.

### 6. Tests
- 7 test files (`tests/`), 57 tests covering time helpers, standings, spreadsheet parsing, predictions, coach links, auth sanitization, and sprite utilities.

---

## Verification History

- **Typecheck:** `npm run typecheck` — PASS
- **Tests:** `npm test` — 57/57 PASS
- **Build:** `npm run build` — PASS (with standard xlsx-fixture Turbopack warning)
- **Database Sanity Check:** Tables and constraints verified against Neon database.
