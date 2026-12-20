# Phase 2 — Auth, Predictions, Profiles & Admin Dashboard (Design)

Date: 2026-12-18
Status: Draft — awaiting approval (revised)
Branch: `preview`

## Goal

Add accounts and match predictions to the MDG Draft League site, with two sign-in paths that create the **same** Neon Managed Better Auth account:

1. Email + password (Neon Better Auth)
2. Discord OAuth

Discord-first signup creates a Better Auth user. Email-first signup can link Discord later from `/compte`.

Every signed-in user has an editable profile. Coach status is **not self-assigned**: a user requests a link between their account/Discord and a coach from the league sheet, and an admin confirms or rejects it.

The organizer gets an admin-only dashboard to set match kickoff times (predictions end at that time or when the result appears in the sheet) and to confirm Discord/coach links. The dashboard also has an immediate data-refresh action backed by the existing revalidation webhook.

League data stays in the Google Sheet. Neon stores only accounts (managed by Neon Auth), profiles, coach-link requests, kickoff times, and predictions.

## Decisions (confirmed)

- Auth provider: **Neon Managed Better Auth** with email/password and Discord OAuth.
- One identity: both login methods resolve to one Better Auth user; predictions, profiles, and admin checks use the Better Auth user ID/email.
- Upgrade Next.js **15.5.29 → 16.5.3** to use the official `@neon/auth` SDK (`@neon/auth@0.9.0` requires Next ≥ 16).
- Predictions are open by default for scheduled matches. They are **never disabled merely because no kickoff time is set**.
- Prediction ends at the earliest of:
  - the result appearing in the sheet, or
  - the date/time added by the admin (kickoff/kickoff deadline).
- Match schedule comes from the sheet; all matches of a week are normally known by Monday, and week breaks are possible. No automatic weekly deadline or 7-day cadence is assumed; admin enters actual dates/times.
- Both regular users and coaches can predict (coaches are users with approved coach status).
- Every user can edit their own profile; coach status is granted only by admin approval of a coach link.
- Admin data-refresh hook: reuse existing `POST /api/revalidate` webhook + add an admin-only refresh button in `/admin` calling the same revalidation.

## 1. Authentication

### Setup

- Upgrade Next.js to 16.x and adapt the app (including `middleware.ts` → `proxy.ts`); run typecheck, tests, build.
- Install `@neon/auth`; add:
  - `lib/auth/server.ts` — `createNeonAuth`
  - `lib/auth/client.ts` — `createAuthClient` (`@neon/auth/next`)
  - `app/api/auth/[...path]/route.ts` — `auth.handler()`
  - `proxy.ts` — protect `/compte` and `/admin` (and redirect unauthenticated users when needed)
- New env var: `NEON_AUTH_COOKIE_SECRET` (random, ≥ 32 chars). Add to `.env` and Vercel (preview + production); never commit. Existing `NEON_AUTH_BASE_URL` is already set.
- Configure Neon Auth trusted domains for local and Vercel origins.
- Register Discord as a Neon Auth OAuth provider using our own Discord application:
  - Redirect URI: `{NEON_AUTH_BASE_URL}/callback/discord` (currently `https://ep-billowing-moon-bhfvn8ar.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/callback/discord`)
  - Client ID/secret go into Neon via `neon neon-auth oauth-provider add discord ...`; they do **not** live in app env or the repo.

### Flows

- **Email + password**
  - `/inscription`: create account with name + email + password (`auth.signUp.email`).
  - `/connexion`: sign in with email + password (`auth.signIn.email`).
- **Discord**
  - Button on both `/connexion` and `/inscription`: `authClient.signIn.social({ provider: "discord", callbackURL })`.
  - First-time Discord sign-in creates the Better Auth account automatically (no separate Discord-only table).
- **Linking Discord**
  - `/compte`: shows account email/name, linked providers, sign out.
  - If Discord is not linked: "Lier Discord" calls `authClient.linkSocial({ provider: "discord", callbackURL: "/compte" })`.
  - If the Discord account is already linked to another user, show an error; do not merge accounts automatically.
- **Redirect safety**: only allow internal relative `redirectTo` paths; reject external / protocol-relative URLs.
- **Out of scope for this slice**: Discord-first user adding a password, password reset/magic links/email OTP, tokens/bets (Phase 3).

### Header

- Add "Pronostics" link in navigation.
- Add a small auth control in the header: "Connexion" when signed out; "Compte" (and "Admin" for admins) when signed in.

## 2. Prediction window

Match key stays the existing stable parser ID: `${season}-${week}-${coachAId}-${coachBId}`.

A prediction can be created or updated only when:

1. User is authenticated.
2. Match exists in current league data and has `status === "scheduled"` (no result in the sheet).
3. If the admin has set a kickoff date/time for the match, current server time is before that time. If no date/time is set, predictions remain open.

Ending/locking behavior:

- The moment a result appears in the sheet (`status === "played"`), the match is locked — even if the admin's date/time is in the future or unset.
- If the admin sets a date/time, the match locks automatically once that time passes.
- Setting a past date/time locks immediately.
- Clearing an admin date/time opens predictions again **only** if no result exists in the sheet.
- The UI shows "Horaire non défini" when no time is set, but the prediction buttons remain available.
- The server re-checks these rules on every write (not just in the UI).

Both regular users and coaches predict with the same account/profile. There is no separate coach-only prediction flow.

## 3. Profiles, coach requests & coach status

### User profile

- Every signed-in user has a profile (created lazily on first profile access if absent).
- Editable fields:
  - `display_name` (public name used in the app)
  - `bio` (short text, optional)
- Email stays private (from Better Auth account) and is not publicly displayed.
- UI on `/compte`: edit display name/bio, see linked Discord status, link Discord, request coach link, sign out.
- Avatar: use Discord/Better Auth image if available; no upload system in this slice.

### Coach link request / admin confirmation

- A signed-in user with Discord linked can request to be linked to a coach from the league sheet (select from the list of coaches in current league data).
- Submitting a request stores:
  - Better Auth `user_id`
  - target `coach_id`
  - linked Discord account ID (read from Neon Auth account list) so the admin can verify it
  - `status = "pending"`
- Admin reviews pending requests in `/admin` and sees user's email/name, linked Discord ID, and requested coach.
- Admin actions: **approve** or **reject**; approved links can be revoked later.
- Approving a link:
  - grants coach status to that user (badge on `/compte`, and coach identity shown from the sheet team),
  - rejects any other pending requests for the same coach (one coach ↔ one user, one approved link per user).
- Users cannot self-assign coach status; only an approved admin action sets it.

## 4. Data model (Neon Postgres)

Application tables (one SQL migration in the repo; applied to the Neon branch):

```sql
create table if not exists match_kickoffs (
  match_key text primary key,
  kickoff_at timestamptz not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

create table if not exists predictions (
  id bigserial primary key,
  user_id text not null,
  match_key text not null,
  pick_coach_id integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, match_key)
);

create table if not exists user_profiles (
  user_id text primary key,
  display_name text not null,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists coach_links (
  id bigserial primary key,
  user_id text not null,
  coach_id integer not null,
  discord_account_id text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_by text,
  reviewed_at timestamptz
);

create unique index if not exists coach_links_one_approved_per_user
  on coach_links (user_id) where status = 'approved';

create unique index if not exists coach_links_one_approved_per_coach
  on coach_links (coach_id) where status = 'approved';
```

- `user_id` is the Better Auth user ID (no foreign key to managed Auth tables).
- `pick_coach_id` must be one of the two coaches in that match.
- One prediction per user per match; users may change their pick until the prediction ends.
- Kickoff times are stored in UTC; admin input/display uses **Africa/Antananarivo (UTC+3, no DST)** with the timezone labelled in the UI.

## 5. Pages

| Route | Access | Purpose |
|---|---|---|
| `/connexion` | Public | Email/password sign-in + Discord button |
| `/inscription` | Public | Email/password sign-up + Discord button |
| `/compte` | Signed in | Editable profile, link Discord, request coach link, coach status, sign out |
| `/pronostics` | Public view; login required to pick | Predictions for all scheduled matches; locked matches; after result show winner, user's pick, and % of voters who picked the winner |
| `/admin` | Admin only | Kickoff times, coach-link approval/rejection/revocation, refresh league data |

### `/pronostics`

- Lists matches by week from the sheet (no assumptions about consecutive weeks or fixed deadlines).
- Scheduled match: two coach buttons; selected pick saved via server action and validated server-side.
- No admin time: show "Horaire non défini" and keep prediction open.
- Locked (admin time passed or result entered): pick disabled; show user's pick if any.
- Played (score in sheet): show winner and the percentage of voters who picked the winner (`correct predictions / total predictions`). If no predictions, show "Aucun pronostic".

### `/compte`

- Protected profile editor.
- Sections: profile (display name, bio), account (email, linked Discord, link/unlink? — link Discord only; sign out), coach link (request form if Discord linked and no approved link; pending/rejected/approved status display).
- If approved, show coach status badge and linked coach/team name from the sheet.

### `/admin`

- Admin identification: `ADMIN_EMAILS` env var (comma-separated, case-insensitive). Works for both email and Discord sign-in because Better Auth/Discord provides the user's email. Add to `.env` and Vercel.
- Non-signed-in user → redirect to `/connexion?redirectTo=/admin`.
- Signed-in non-admin → 403/not-found view.
- Authorization is re-checked server-side in every admin action.
- **Kickoff times**: lists scheduled matches with current kickoff time and a form to save/clear it (Antananarivo time input, converted to UTC).
- **Coach links**: pending requests with user email/name, Discord account ID, requested coach; approve/reject; list approved links with revoke.
- **Refresh data**: button calling the same revalidation as the webhook (`revalidateTag("league-data")` + `revalidatePath("/", "layout")`).

## 6. Data-refresh webhook

Keep the existing `POST /api/revalidate`:

- Requires `Authorization: Bearer $REVALIDATE_SECRET` (or `?secret=`).
- Invalidates cached league data so sheet updates appear immediately instead of waiting for the 60-second ISR window.
- The admin dashboard button provides the same action without exposing the secret in the browser.
- Document an example external call (e.g. Google Apps Script trigger) for the organizer. `REVALIDATE_SECRET` is already optional; set it in Vercel if the external webhook is used.

## 7. Config / env additions

- `NEON_AUTH_COOKIE_SECRET=` — generated random string (≥ 32 chars).
- `ADMIN_EMAILS=` — comma-separated organizer emails.
- `.env.example` updated with placeholders; real values only in gitignored `.env` and Vercel.
- Discord OAuth credentials are stored in Neon via CLI, not in app env.

## 8. Testing & verification

- Unit tests for pure helpers:
  - prediction end logic (open if scheduled and no result; closed if result; closed if kickoff time passed; open if no kickoff time)
  - safe redirect sanitization
  - Antananarivo ↔ UTC conversion
  - winner/percentage calculation
  - admin email allowlist check
  - coach link state transitions (pending → approved/rejected; one approved per user/coach)
- Manual end-to-end checks:
  - email/password signup, sign out, sign in
  - Discord signup creates Better Auth user
  - email-first account links Discord from `/compte`
  - every user can edit their own profile; cannot edit another user's
  - user requests coach link; admin approves/rejects/revokes; only admin can do so
  - non-admin blocked from `/admin` and admin actions
  - predictions work without kickoff time; lock when admin time passes; lock immediately when result appears
  - sheet result → percentage displayed
  - refresh button and webhook both invalidate cached league data
- `npm run typecheck`, `npm test`, `npm run build` on Next 16.

## Assumptions to confirm

1. Prediction window is open until result OR admin date/time (no disabled state when no time is set).
2. Admin allowlist is by email (`ADMIN_EMAILS`) for both login methods.
3. User profile fields are display name + short bio (editable), with Discord/Better Auth avatar if available.
4. Coach-link flow: user requests link to a sheet coach after linking Discord; admin approves/rejects/revokes.
5. Discord-first users are not given a password in this slice; only email-first accounts link Discord here.
6. Data-refresh hook reuses the existing `/api/revalidate` endpoint plus the admin button.
