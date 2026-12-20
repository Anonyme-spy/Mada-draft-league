# Mada Draft League - Phase 2 Handoff (Agent Guide)

This document provides a technical handoff and operational guide for agents and developers working on Phase 2 of the Mada Draft League website.

---

## Architecture & Stack Overview

- **Framework:** Next.js 16.5.3 (App Router) with React 19.
- **Styling:** Tailwind CSS with custom design tokens (`globals.css`).
- **Database & Auth:** 
  - Neon Managed Better Auth (`@neon/auth` 0.9.x) providing email/password and Discord authentication.
  - PostgreSQL via `pg` pool (`lib/db/pool.ts`).
- **Data Source:** Google Sheets / local XLSX fixture parser (`lib/sheet/`).
- **Language:** French (`lib/i18n/fr.ts`).

---

## Core Features Implemented in Phase 2

1. **Authentication & Session Management**
   - Dual login/signup paths (`/connexion`, `/inscription`) sharing a single Better Auth instance (`app/api/auth/[...path]/route.ts`).
   - Secure session helpers (`lib/auth/session.ts`) and path sanitization (`lib/auth/redirect.ts`).
   - Persistent header auth control (`components/auth/HeaderAuthControl.tsx`) with immediate navigation on sign-in/up.

2. **User Profiles & Account (`/compte`)**
   - Editable display name and bio (`lib/profiles/repository.ts`, `components/profile/ProfileForm.tsx`).
   - Discord account linking status (`getLinkedDiscordAccountId`).

3. **Coach-Link Requests & Admin Approval**
   - Users with a linked Discord account can request linking their account to a league coach (`lib/coach-links/repository.ts`, `components/profile/CoachLinkRequestForm.tsx`).
   - Admin dashboard (`/admin`) allows authorized admins (listed in `ADMIN_EMAILS`) to approve, reject, or revoke coach links with transactional concurrency safety (`FOR UPDATE`, unique conflict checks, auto-rejection of competing pending requests).
   - Fixed database bigint ID mapping (`Number(row.id)`) across repositories and actions.

4. **Match Predictions & Kickoffs (`/pronostics`)**
   - Admin management of match kickoff times (`lib/predictions/repository.ts`).
   - Prediction submission locked server-side once kickoff time has passed or match status is played/completed.

5. **Cache Revalidation**
   - Protected revalidation endpoint (`POST /api/revalidate?secret=...` or `Authorization: Bearer <secret>`) using `lib/league/revalidate.ts`.

---

## Key Files & Directory Structure

- **Database:** `migrations/001_phase2.sql`, `scripts/db-migrate.mts`, `lib/db/pool.ts`
- **Auth & Security:** `lib/auth/session.ts`, `lib/auth/redirect.ts`, `lib/admin/emails.ts`
- **Repositories:** `lib/profiles/repository.ts`, `lib/coach-links/repository.ts`, `lib/predictions/repository.ts`
- **Server Actions:** `app/actions/auth.ts`, `app/actions/account.ts`, `app/pronostics/actions.ts`, `app/admin/actions.ts`
- **Pages & UI:** `app/compte/`, `app/pronostics/`, `app/admin/`, `app/connexion/`, `app/inscription/`, `components/`
- **Tests:** `tests/` (7 test suites, 57 tests passing via Vitest)

---

## Operational Guidelines for Next Agent

1. **Type Checking & Testing:**
   Always run verification before claiming completion:
   ```bash
   npm run typecheck
   npm test
   ```
2. **Environment Variables:**
   Keep `.env` synchronized with `.env.example`. Never commit `.env`.
3. **Database Rules:**
   Use transactions (`BEGIN`/`COMMIT`/`ROLLBACK`) for multi-step mutations. Numeric IDs retrieved from Postgres int8 columns must be cast via `Number()`.
