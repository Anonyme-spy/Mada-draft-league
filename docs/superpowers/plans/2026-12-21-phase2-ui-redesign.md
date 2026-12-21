# Phase 2 UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `impeccable` (read `/home/anonymespy/.agents/skills/impeccable/reference/craft-floor.md` before any UI edit) and implement task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign and polish the Phase 2 surfaces (Header/AppShell, Auth, `/compte` + expanded Profile Editor, `/pronostics`, `/admin`, `/forbidden`) so they fit the new expanded profile fields, hardened admin access, and Discord OAuth flow with accessible contrast and cohesive Operate-mode craft.

**Architecture:** Preserve the incumbent dark indigo-violet MDG Draft League brand world (`#10122E` background, `#14182B` cards, `#1F2642` elevated surfaces, `#672CC7` primary fill, `#B498E9` high-contrast lavender text/accent, Space Grotesk + Inter + Space Mono). Do not add new UI libraries or npm dependencies. Fix the root contrast bug (`text-primary` on dark surfaces → `text-on-primary-container`), remove duplicate header navigation (`Compte` rendered twice when signed in), centralize remaining hardcoded French strings in `lib/i18n/fr.ts`, and refine hierarchy, spacing, focus states, and feedback across every Phase 2 route.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS v4 (`@theme inline`), `lucide-react` (already installed), Vitest.

## Global Constraints

- All user-visible copy must be in French and live in `lib/i18n/fr.ts` (no hardcoded UI strings in TSX).
- Zero new npm dependencies; use only existing Tailwind v4 tokens and `lucide-react` icons.
- Preserve all server actions, auth checks, `forbidden()`, validation, and DB behavior — this is a UI/UX redesign, not a backend rewrite.
- Keep `on-primary-container` (`#B498E9`) for violet text/links/active labels on dark surfaces (`#10122E`/`#14182B`/`#1F2642`) so contrast meets WCAG AA; keep `bg-primary text-on-primary` for solid primary buttons.
- Do not modify `.impeccable/hook.cache.json` or commit `next-env.d.ts` build diffs.
- Run `npm run typecheck`, `npm test`, and `npm run build` at the end and verify all pass.

## Review Focus

1. Signed-in desktop header must not show `Compte` twice, and must never show `Admin` for non-admin users.
2. Mobile bottom nav "Plus" drawer must highlight active state when on `/compte` as well as other secondary routes.
3. On `/compte`, saving expanded profile fields (`displayName`, `bio`, `favoritePokemon`, `favoriteCoachId`) must keep live preview, counters, reset, and disabled states in sync.
4. On `/pronostics`, played matches with 0 predictions must show clean empty state without broken progress bars (`0%` width or `NaN`).
5. On `/admin` and `/forbidden`, non-admins must still receive the 403 `forbidden()` view with clear French copy and a working return-home link; no admin controls leak.

---

### Task 1: Design Token Contrast & i18n Cleanup

**Files:**
- Modify: `app/globals.css`
- Modify: `lib/i18n/fr.ts`

**Interfaces:**
- Produces: Accessible `focus-visible` baseline in `app/globals.css` and new French copy keys under `fr.auth.orSeparator`, `fr.predictions.statsSummary`, `fr.admin.stats.*`, `fr.account.securityTitle`.

- [ ] **Step 1:** In `app/globals.css`, add a clean `@layer base` `focus-visible` outline rule (`outline: 2px solid #B498E9; outline-offset: 2px;`) and a subtle `.surface-card-header` utility if useful. Do not alter existing brand hex values.
- [ ] **Step 2:** In `lib/i18n/fr.ts`, add:
  - `auth.orSeparator: "ou"`
  - `predictions.allWeeks: "Toutes"`, `predictions.openCount: (n: number) => ...`, `predictions.pickCount: (n: number) => ...`
  - `admin.stats: { scheduled: "Matchs programmés", pending: "Demandes en attente", approved: "Liens approuvés" }`
  - Keep all existing keys untouched so no tests or callers break.

### Task 2: AppShell & HeaderAuthControl De-duplication + Polish

**Files:**
- Modify: `components/layout/AppShell.tsx`
- Modify: `components/auth/HeaderAuthControl.tsx`

**Interfaces:**
- Consumes: `initialUser: SessionUser | null`, `initialIsAdmin: boolean`, `fr` copy.

- [ ] **Step 1:** In `components/layout/AppShell.tsx`:
  - Remove the duplicate `/compte` item from the desktop `<nav>` (since `HeaderAuthControl` already renders the `Compte` button on the right), while keeping `/compte` inside the mobile "Plus" drawer when `initialUser` is present.
  - Fix the mobile "Plus" button active indicator to include `pathname.startsWith("/compte")`.
  - Switch active nav link text from `text-primary` to `text-on-primary-container` (`bg-primary/20 text-on-primary-container border border-on-primary-container/25`).
  - Tighten header spacing so 9 nav links + auth controls + Discord CTA never crowd at `lg` (`1024px`). Hide the redundant `Saison 3` pill below `xl` if needed (it's already in the logo subtitle).
- [ ] **Step 2:** In `components/auth/HeaderAuthControl.tsx`:
  - Use `UserRound` icon on `Compte` link and `ShieldCheck` icon on `Admin` link (from `lucide-react`).
  - Highlight `Admin` with a crisp subtle violet accent (`border-on-primary-container/35 bg-primary-container/50 text-on-primary-container`) so admins clearly distinguish it from `Compte`, while keeping it strictly gated by `isAdmin`.
  - Preserve exact session hydration & `isAdmin` reset logic (`no-store` fetch, reset to `false` on user change).

### Task 3: Auth Pages & Forbidden Polish

**Files:**
- Modify: `app/connexion/page.tsx`
- Modify: `app/inscription/page.tsx`
- Modify: `components/auth/EmailAuthForm.tsx`
- Modify: `components/auth/DiscordButton.tsx`
- Modify: `app/forbidden.tsx`

- [ ] **Step 1:** Give `/connexion` and `/inscription` a cohesive branded header strip (small MDG crest `/logo.png`, season kicker in `text-on-primary-container`, subtle top gradient border), replace hardcoded `"ou"` with `fr.auth.orSeparator`, and switch inline links from `text-primary` to `text-on-primary-container`.
- [ ] **Step 2:** Upgrade `EmailAuthForm` input focus styles (`focus:border-on-primary-container/70 focus:ring-2 focus:ring-on-primary-container/20`) and crisp spacing.
- [ ] **Step 3:** Upgrade `app/forbidden.tsx` with a `ShieldAlert` icon from `lucide-react`, balanced card spacing, and clear primary return link.

### Task 4: `/compte` & Expanded Profile Editor Redesign

**Files:**
- Modify: `app/compte/page.tsx`
- Modify: `components/profile/ProfileForm.tsx`
- Modify: `components/profile/CoachLinkRequestForm.tsx`

- [ ] **Step 1:** In `app/compte/page.tsx`:
  - Make the top **Profil** section a refined two-column identity + editor card (`lg:grid-cols-[minmax(15rem,0.72fr)_minmax(0,1.28fr)]`):
    - Left identity panel shows avatar/initials with a subtle violet ring, display name, email, live bio preview, favorite coach & favorite Pokémon pills with `lucide-react` icons (`Trophy`, `Sparkles`), and approved coach badge (`ShieldCheck` or `Award`).
    - Right panel hosts `ProfileForm`.
  - Arrange **Compte** (email, Discord status/link, sign out) and **Statut coach** (approved/pending/rejected/request form) in a balanced 2-column grid on desktop (`grid gap-6 lg:grid-cols-2`).
  - Use `text-on-primary-container` for kickers/accents on dark surfaces.
- [ ] **Step 2:** In `components/profile/ProfileForm.tsx`:
  - Group fields clearly with clean spacing, consistent `focus:border-on-primary-container/70 focus:ring-2 focus:ring-on-primary-container/20` focus styling, `tabular-nums` char counters, and an action footer bar showing save + reset buttons cleanly aligned.
  - Keep all validation, dirty tracking, snapshot reset, `aria-live` feedback, and error handling intact.
- [ ] **Step 3:** Style `components/profile/CoachLinkRequestForm.tsx` to match the updated input/focus styling.

### Task 5: `/pronostics` & `PredictionPicker` Redesign

**Files:**
- Modify: `app/pronostics/page.tsx`
- Modify: `components/predictions/PredictionPicker.tsx`

- [ ] **Step 1:** Add a compact header bar with week quick-jump anchor pills (`#week-N`) and live open/played overview chips using `tabular-nums`.
- [ ] **Step 2:** Fix contrast on played/selected states (`text-on-primary-container` instead of `text-primary`).
- [ ] **Step 3:** On played matches with `summary.total > 0` and `summary.winnerPercent !== null`, add a crisp thin percentage bar (`bg-surface-elevated` track with `bg-primary` fill clamped `0..100`) alongside `fr.predictions.percentText(...)`. Keep `noPredictions` / `noResult` clean without any bar.
- [ ] **Step 4:** In `PredictionPicker.tsx`, improve active-pick styling (`border-on-primary-container/60 bg-primary/25 text-on-primary-container`), add a subtle `Check` icon for the selected coach, and keep `aria-pressed` and pending states intact.

### Task 6: `/admin` Dashboard Polish

**Files:**
- Modify: `app/admin/page.tsx`
- Modify: `components/admin/KickoffEditor.tsx`
- Modify: `components/admin/CoachLinkActionButtons.tsx`
- Modify: `components/admin/RefreshDataButton.tsx`

- [ ] **Step 1:** Add a compact 3-card KPI summary row at the top of `/admin` (`scheduledMatches.length`, `pendingLinks.length`, `approvedLinks.length`) using `fr.admin.stats.*` and `tabular-nums` mono numerals.
- [ ] **Step 2:** Group the refresh action into the page header row (desktop side-by-side) or a sleek compact card so kickoffs and pending coach links sit higher above the fold.
- [ ] **Step 3:** Give pending/approved coach link rows clean status pills, icons, and aligned action buttons. Keep `forbidden()` check and all server actions untouched.
- [ ] **Step 4:** Align input/focus styling in `KickoffEditor.tsx` with `ProfileForm.tsx`.

### Task 7: Verification

- [ ] **Step 1:** Run `npm run typecheck`, `npm test`, and `npm run build` and confirm all pass with zero new errors.
- [ ] **Step 2:** Run `git status --short` and `git diff --stat` (do not touch `.impeccable/hook.cache.json`; restore `next-env.d.ts` if `next build` mutates it).
- [ ] **Step 3:** Summarize changed files and verification output.
