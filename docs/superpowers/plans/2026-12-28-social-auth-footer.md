# Social Auth & Footer Implementation Plan

> **For agentic workers:** Execute this plan task-by-task in the existing working tree. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove email/password auth, make Discord the recommended social sign-in alongside Google (both with logos), and add the MIT licence and GitHub link to the site footer.

**Architecture:** Managed Neon Auth (`@neon/auth`) handles OAuth. The UI keeps one auth page (`/connexion`) with a reusable client button; `/inscription` redirects to `/connexion`. The footer in `AppShell.tsx` gains static licence/copyright/GitHub links.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4, `@neon/auth` 0.9, Vitest.

**Spec:** User request in the 2026-12-28 session (remove email/password, Discord recommended, add Google, logos on both, licence + GitHub in footer).

## Global Constraints

- Work in `/mnt/extra/My project/Opencode/Mada draft league` (branch `preview`).
- Preserve all unrelated uncommitted work. Only touch files listed below.
- Do **not** run `git add`, `git commit`, `git checkout`, or `git reset`.
- Do **not** modify `.env`, `.env.local`, Vercel, or Neon settings; do not install packages.
- Keep all user-facing copy in French via `lib/i18n/fr.ts`.
- Do not add new dependencies or new layers.
- Preserve existing theme tokens and responsive style; no hard-coded background theme colors.
- The old email/password server actions and UI must be fully removed, not hidden.

## Review Focus

- Google OAuth must call the same `authClient.signIn.social` flow with `provider: "google"` and preserve `redirectTo`.
- Discord must be first, primary-styled, and labeled “Recommandé”; Google second and secondary.
- Both buttons must show their brand logo; pending/error states must not leak provider details.
- `/inscription` must still land users on `/connexion` and preserve safe `redirectTo`.
- Footer links must be safe external links (`target="_blank" rel="noopener noreferrer"`) and fit mobile.

---

### Task 1: Generalize social auth helpers and add Google copy

**Files:**
- Delete: `lib/auth/discord.ts`
- Create: `lib/auth/social.ts`
- Modify: `lib/i18n/fr.ts`
- Modify: `tests/auth-helpers.test.ts`

**Interfaces:**
- `export type SocialAuthProvider = "discord" | "google";`
- `export type SocialAuthMode = "signin" | "link";`
- `export function buildSocialCallbackUrl(origin: string, mode: SocialAuthMode, redirectTo?: string): string`
- `export function getSocialAuthErrorMessage(error: unknown, provider: SocialAuthProvider, mode: SocialAuthMode): string`

- [ ] **Step 1: Add French strings** in `lib/i18n/fr.ts` under `auth`:
  - Update `connexionSubtitle` to `"Connectez-vous ou créez votre compte avec Discord ou Google."`
  - Add `googleButton: "Continuer avec Google"`, `googleLink: "Lier Google"`, `recommended: "Recommandé"`.
  - Add error strings: `googleFailed: "La connexion Google a échoué. Réessayez."`, `googleCancelled: "La connexion Google a été annulée."`, `googleLinkFailed: "Impossible de lier Google. Vérifiez vos comptes liés et réessayez."`, `googleAlreadyLinked: "Ce compte Google est déjà lié à un autre compte."`.
  - Remove now-unused email/password strings: `inscriptionTitle`, `inscriptionSubtitle`, `nameLabel`, `emailLabel`, `passwordLabel`, `signIn`, `signUp`, `noAccount`, `hasAccount`, `orSeparator`, and error keys `invalidCredentials`, `signupFailed`, `passwordTooShort`, `requiredFields`, `generic` (verify no remaining references before deleting). Keep `loading`, `account`, `admin`, `connexionTitle`, `signOut`, `connexionSubtitle`, Discord/Google strings/errors.
  - Under `footer` add: `copyright: "© 2026 Anonyme-spy & MDG Draft League Team"`, `license: "Licence MIT"`, `github: "GitHub"`.
- [ ] **Step 2: Create `lib/auth/social.ts`** by moving the existing callback/error logic from `lib/auth/discord.ts`, parameterized by provider:
  - Callback URL logic stays identical (`/compte`, sanitized redirect for signin, no redirect param for link, validate plain http/https origin).
  - Error mapping: `oauthError === "access_denied"` → `googleCancelled` for google else `discordCancelled`; link + `code === "account_already_linked_to_different_user"` → provider-specific already-linked error; other link errors → provider-specific link-failed; signin fallback → provider-specific failed. Never expose raw error text.
  - Delete `lib/auth/discord.ts`.
- [ ] **Step 3: Update `tests/auth-helpers.test.ts`** imports and assertions to use `buildSocialCallbackUrl` / `getSocialAuthErrorMessage`; cover both `discord` and `google` for callback building and error mapping.
- [ ] **Step 4: Run `npx vitest run tests/auth-helpers.test.ts`** and expect pass.

### Task 2: Replace email/password UI with social buttons

**Files:**
- Create: `components/auth/SocialAuthButton.tsx`
- Delete: `components/auth/DiscordButton.tsx`
- Delete: `components/auth/EmailAuthForm.tsx`
- Delete: `app/actions/auth.ts`
- Delete: `tests/auth-actions.test.ts`
- Modify: `lib/actions/types.ts`
- Modify: `app/connexion/page.tsx`
- Modify: `app/inscription/page.tsx`
- Modify: `app/compte/page.tsx`

**Interfaces:**
- `export function SocialAuthButton({ provider, mode, redirectTo }: { provider: SocialAuthProvider; mode: SocialAuthMode; redirectTo?: string })`

- [ ] **Step 1: Create `components/auth/SocialAuthButton.tsx`** (`"use client"`):
  - Uses `authClient.signIn.social({ provider, callbackURL })` for `mode === "signin"` and `authClient.linkSocial({ provider, callbackURL })` for `mode === "link"`, with `buildSocialCallbackUrl` and `getSocialAuthErrorMessage`.
  - Label: `fr.auth.discordButton` / `fr.auth.googleButton` for signin, `fr.auth.discordLink` / `fr.auth.googleLink` for link; `fr.auth.loading` while pending.
  - Styling: full-width `min-h-12` rounded button; for Discord signin use existing primary tokens (`bg-primary text-on-primary hover:brightness-105`), and show a small `fr.auth.recommended` badge inside the button. All other combinations use the existing secondary border/surface style. Keep disabled/aria-busy/error handling from `DiscordButton`.
  - Inline brand SVGs (no new library): Discord mark (use the standard Discord glyph path, `fill="currentColor"`, `aria-hidden="true"`); Google “G” mark (`fill="#4285F4"`, `aria-hidden="true"`). Both about `h-5 w-5 shrink-0`.
- [ ] **Step 2: Update `app/connexion/page.tsx`:** remove `EmailAuthForm`, signup `Link`, separator, and signup footer text. Render `<SocialAuthButton provider="discord" mode="signin" redirectTo={redirectTo} />` first, then `<SocialAuthButton provider="google" mode="signin" redirectTo={redirectTo} />` in a spaced stack. Keep heading, card, logo, metadata, and redirect behavior.
- [ ] **Step 3: Replace `app/inscription/page.tsx`** with a server redirect to `/connexion`, preserving `redirectTo` via `sanitizeRedirectTo(rawRedirectTo, "/compte")` as a query param. Remove unused metadata/imports.
- [ ] **Step 4: Update `app/compte/page.tsx`:** replace `DiscordButton` import/usage with `SocialAuthButton provider="discord" mode="link"`. Keep the rest unchanged.
- [ ] **Step 5: Delete dead code:** `EmailAuthForm.tsx`, `DiscordButton.tsx`, `app/actions/auth.ts`, `tests/auth-actions.test.ts`; remove `AuthActionResult` from `lib/actions/types.ts` (keep `ActionResult`).
- [ ] **Step 6: Verify no stale references** with `rg -n "EmailAuthForm|DiscordButton|lib/auth/discord|signInEmailAction|signUpEmailAction|AuthActionResult" app components lib tests` (expect none).

### Task 3: Footer licence and GitHub links

**Files:**
- Modify: `components/layout/AppShell.tsx`

- [ ] **Step 1:** Add constants `GITHUB_URL = "https://github.com/Anonyme-spy/Mada-draft-league"` and `LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE``.
- [ ] **Step 2:** Update the footer to show the existing disclaimer, `fr.footer.copyright`, a `Licence MIT` link to `LICENSE_URL`, and a `GitHub` link to `GITHUB_URL`. Use `target="_blank" rel="noopener noreferrer"`, underlined/hover styling consistent with muted footer, and a `flex-wrap` layout that stays readable on mobile next to `DataSourceStatus`. Keep `inert={moreOpen}`.

### Task 4: Docs and verification

**Files:**
- Modify: `README.md`
- Modify: `docs/HANDOFF.md`

- [ ] **Step 1:** Update `README.md` auth section: social-only auth (Discord recommended, Google added), remove email/password references, document Neon commands to disable email/password (`neon neon-auth config email-password update --branch <branch> --enabled false`), Discord callback `$NEON_AUTH_BASE_URL/callback/discord`, Google callback `$NEON_AUTH_BASE_URL/callback/google`, and production must use own Google OAuth credentials (shared key is dev-only).
- [ ] **Step 2:** Update `docs/HANDOFF.md` auth stack line to say Managed Better Auth with Discord + Google OAuth (email/password disabled; Discord recommended).
- [ ] **Step 3: Run verification** in `/mnt/extra/My project/Opencode/Mada draft league`:
  - `npm run typecheck` → pass
  - `npm test` → all tests pass
  - `npm run build` → build passes
- [ ] **Step 4:** Report changed/deleted files, test output, and any risks. Do not commit.
