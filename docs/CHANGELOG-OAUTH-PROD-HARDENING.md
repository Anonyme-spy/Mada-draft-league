# OAuth & Production Hardening Merge Log

Date: 2026-12-21
Source branch: `v0/oauth-prod-hardening` (GitHub `Anonyme-spy/Mada-draft-league`)
Merged into: `preview`
Merge commit: `7b4f93c`

## Source Commits

- `0deda3d` — Harden Discord OAuth handling
- `7fe5472` — Redirect new signups to editable profile

Base commit: `f013f3c` (previous `preview` tip). Merge was clean, no conflicts.

## Changes (compared against `preview`)

### New files
- `lib/auth/config.ts` — `getNeonAuthConfig(env)`: validates `NEON_AUTH_BASE_URL` (absolute HTTPS URL, no credentials/query/hash; HTTP allowed only for localhost in development) and `NEON_AUTH_COOKIE_SECRET` (required, ≥32 chars, never echoed in errors); sets `sameSite` to `none` in development and `lax` otherwise.
- `lib/auth/discord.ts` — `buildDiscordCallbackUrl(origin, mode, redirectTo)` validates the origin, always builds `origin/compte`, and only includes a sanitized `redirectTo` for sign-in; `getDiscordAuthErrorMessage(error, mode)` maps `access_denied` to a cancel message and known link conflicts to the already-linked message without leaking provider details.

### Modified files
- `lib/auth/server.ts` — builds `createNeonAuth` from `getNeonAuthConfig()` and passes `cookies.sameSite`.
- `components/auth/DiscordButton.tsx` — uses the new helpers instead of inline callback/error logic.
- `lib/i18n/fr.ts` — added `discordCancelled` and `discordLinkFailed` French error messages.
- `app/actions/auth.ts` — `signUpEmailAction` now always returns `redirectTo: "/compte"` (new users land on their editable profile).
- `app/inscription/page.tsx` — Discord sign-up button redirects to `/compte`.
- `components/layout/AppShell.tsx` — adds `/compte` to desktop and mobile-secondary navigation when a user is signed in.
- `app/compte/page.tsx` — redesigned profile card layout (header with display name, email, bio hint, approved-coach badge; responsive grid with `ProfileForm`).
- `tests/auth-helpers.test.ts` — +146 lines: tests for `getNeonAuthConfig`, `buildDiscordCallbackUrl`, `getDiscordAuthErrorMessage` (including secret non-disclosure).
- `tests/auth-actions.test.ts` — updated sign-up test to assert redirect to `/compte` even when `redirectTo` is supplied.

## Verification

- `npm run typecheck` — pass
- `npm test` — 8 files, 67/67 pass
- `npm run build` — pass

## Notes

- `lib/auth/server.ts` now validates auth env vars at module load, so a missing/short `NEON_AUTH_COOKIE_SECRET` fails at build time (this is what previously caused the `Missing required config: cookies.secret` preview build failure).
- New hardcoded French copy in `app/compte/page.tsx` (`Personnalisez votre profil public…`, `Le nom affiché et la bio sont modifiables.`) was not moved to `lib/i18n/fr.ts` in this branch.
