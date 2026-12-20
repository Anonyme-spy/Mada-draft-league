# Neon Auth, User Creation & Session Persistence Plan

**Date:** 2026-12-20  
**Branch:** `preview` (`357a812`)  
**Scope:** Close the remaining auth-persistence gaps found in the review of `docs/CHANGELOG-VERCEL-PREVIEW.md`, the Neon project (`lively-sound-93978574`), Vercel (`mdg-draft-league`), and the Next.js auth code.

---

## 1. Findings (verified)

### A. Neon (`lively-sound-93978574`)
- **Preview branch** (`preview` / `br-fancy-math-bhed6851`, compute `ep-noisy-butterfly-bhs8r4nj`):
  - Migrated: `public.user_profiles`, `public.coach_links`, `public.match_kickoffs`, `public.predictions`, `neon_auth.*`.
  - Live counts: `neon_auth.user = 0`, `neon_auth.session = 0`, `public.user_profiles = 0`.
  - `email_and_password` enabled (`requireEmailVerification: false`, `disableSignUp: false`).
  - `trusted_origins`: `https://mdg-draft-league-git-preview-anonyme-spys-projects.vercel.app`, `http://localhost:3000`.
  - Discord OAuth registered (client ID `1584209751384784968`); callback accepted by Discord.
- **Production branch** (`production` / `br-ancient-rice-bh7jl6sa`, compute `ep-billowing-moon-bhfvn8ar`):
  - Custom domain `https://mdg-draft-league.anonymespy.tech`; Discord OAuth registered.
- **Local `.env` mismatch:** `.neon` points at `preview`, but local `.env` still points `DATABASE_URL` and `NEON_AUTH_BASE_URL` at **production**.

### B. Vercel (`anonyme-spys-projects/mdg-draft-league`)
- Latest `preview` deployment on `357a812` is `READY`.
- Branch-scoped env vars (`target=preview`, `gitBranch=preview`) point at the Neon `preview` branch.
- `ADMIN_EMAILS` and `REVALIDATE_SECRET` exist on `preview` (added 2026-12-20).
- **Stale duplicates:** generic `preview` env vars (`gitBranch=None`) still point at `production`. They are shadowed by the branch-scoped vars for branch `preview`, but any other preview branch would hit production data.
- **Cleanup gap:** `ADMIN_EMAILS` / `REVALIDATE_SECRET` are not set on `production`.
- Preview deployments are protected by Vercel Authentication; use `vercel curl` (or the browser) to hit them. Always use the branch alias URL, not per-deployment hash URLs.

### C. Auth & persistence code
1. `components/auth/EmailAuthForm.tsx` calls Server Actions (`signInEmailAction`, `signUpEmailAction`) in `app/actions/auth.ts`.
   - `@neon/auth/next/server` writes cookies via `next/headers` `cookieStore.set`, which **is** allowed inside Server Actions, so the cookie itself should stick. Root cause of stale UI is the client transition after auth (already mitigated with `window.location.assign`).
   - `signUpEmailAction` does **not** create the `public.user_profiles` row; the row only appears when the user visits `/compte`.
2. `components/auth/HeaderAuthControl.tsx` is client-only: `authClient.useSession()` returns `null` while `isPending`, so the header renders nothing during SSR/first paint and can hide a valid session if `/api/auth/get-session` is slow or fails.
3. `components/layout/AppShell.tsx` / `app/layout.tsx` pass no server-resolved session.

---

## 2. Decisions

1. **Keep Server Actions for email auth.** Client-side `authClient.signIn.email` would also work, but the server adapter already sets signed cookies in Server Actions and is covered by the existing redirect logic. No rewrite unless Step 3 proves cookies are not persisted.
2. **Create the profile on sign-up.** After a successful `auth.signUp.email`, call `getOrCreateProfile(user.id, name)` from `lib/profiles/repository.ts` (it is idempotent: `ON CONFLICT DO NOTHING`). If `getOrCreateProfile` fails, do not fail the sign-up — log the error and continue (profile is also ensured on `/compte`).
   - Note: `getOrCreateProfile` returns `result.rows[0]` without bigint casts because `user_id` is text (Better Auth ID). No `Number()` needed here.
3. **Render header auth state from server session first.** `app/layout.tsx` resolves `getSessionUser()` + admin check and passes `initialUser`/`initialIsAdmin` through `AppShell` to `HeaderAuthControl`. The client hook keeps the live session as the source of truth after hydration.
   - Tradeoff: reading cookies in the root layout makes all routes dynamic. `lib/league/data.ts` already wraps league data in `unstable_cache`, and `/pronostics` is `force-dynamic`, so accept this for the league site.
4. **Keep French copy in `lib/i18n/fr.ts`.** No new UI libraries or Tailwind tokens.

---

## 3. Implementation Tasks (for the implementing agent)

### Task 1 — Create the profile on sign-up
- File: `app/actions/auth.ts`
- Import `getOrCreateProfile` from `@/lib/profiles/repository`.
- In `signUpEmailAction`, after `auth.signUp.email` succeeds:
  - Read the created user's id/name from `result.data?.user` (fall back to `auth.getSession()` if needed).
  - If an id exists, `await getOrCreateProfile(userId, name)` inside its own try/catch so a DB failure never blocks sign-up.
- Keep existing validation and error copy unchanged.
- Test: `tests/auth-helpers.test.ts` (or a new `tests/auth-actions.test.ts`) — mock `@/lib/auth/server` and `@/lib/profiles/repository`; assert `getOrCreateProfile` is called on sign-up success and that a profile failure still returns `{ ok: true, redirectTo }`.

### Task 2 — Server-resolve header session
- File: `lib/auth/session.ts`
  - Add `isAdminSessionUser(user: SessionUser | null): boolean` or inline the admin check where needed using `lib/admin/emails.ts` `isAdminEmail` and `process.env.ADMIN_EMAILS`.
- File: `app/layout.tsx`
  - Make the component `async`, call `await getSessionUser()`, compute `isAdmin`.
  - Pass `initialUser` and `initialIsAdmin` to `<AppShell>`.
- File: `components/layout/AppShell.tsx`
  - Accept and forward `initialUser`, `initialIsAdmin` props to `<HeaderAuthControl>`.
- File: `components/auth/HeaderAuthControl.tsx`
  - Accept `initialUser` and `initialIsAdmin` props.
  - Use `authClient.useSession()`; while `isPending`, render from `initialUser`/`initialIsAdmin` instead of `null` (avoids flicker and hides nothing on reload).
  - When the session resolves, prefer the live `session.user`; if live session is absent but `initialUser` exists and the hook is not pending, trust the live result (do not keep stale connected state after sign-out).
  - Keep `/api/me` admin refresh only for live sessions; avoid a fetch on first render when `initialIsAdmin` is known and session matches.
- Keep the `connexion`/`compte`/`admin` links and existing classes unchanged.

### Task 3 — Verify the flow end to end
- Run `npm run typecheck`, `npm test`, `npm run build`.
- Local check with preview-branch env (do not overwrite `.env`; run with explicit env if needed):
  1. Start `npm run dev`.
  2. Sign up a test user on `/inscription`; confirm `Set-Cookie` and redirect.
  3. Confirm rows in `neon_auth.user`, `neon_auth.session`, `public.user_profiles` on the preview branch (`br-fancy-math-bhed6851`).
  4. Reload `/`, `/compte`, `/pronostics`; confirm the header shows `Compte` without flicker.
  5. Sign out and sign back in on `/connexion`.
- Deployed check (optional, after the user pushes/deploys): use `vercel curl` against `https://mdg-draft-league-git-preview-anonyme-spys-projects.vercel.app`.

---

## 4. Ops Checklist (manual — needs user approval, do not run from the code task)

- [ ] Align local `.env` with the Neon `preview` branch (`neon env pull --branch preview`), then add `ADMIN_EMAILS` and `REVALIDATE_SECRET`.
- [ ] Remove stale generic `preview` env vars on Vercel (`vercel env remove <name> --environment preview --confirm-name <name>`) — only the branch-scoped `preview` vars should remain.
- [ ] Add `ADMIN_EMAILS` and `REVALIDATE_SECRET` to Vercel `production`.
- [ ] Authenticate the Vercel MCP server in OpenCode (`/mcps` → `vercel`).
- [ ] Complete the real Discord login test on the preview alias.

---

## 5. Guardrails

- No new dependencies.
- Do not commit, push, deploy, or change Vercel/Neon env vars from the implementation task.
- Do not print or commit secrets from `.env`.
- All user-visible strings in French via `lib/i18n/fr.ts`.
- Use `Number()` for any Postgres bigint IDs at repository boundaries.
