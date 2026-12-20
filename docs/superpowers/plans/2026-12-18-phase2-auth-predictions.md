# Phase 2 — Auth, Predictions, Profiles & Admin Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Neon Managed Better Auth accounts (email/password + Discord OAuth), editable profiles, admin-confirmed coach links, match predictions with kickoff/result locking, and an admin-only dashboard for kickoff times, coach approvals, and league-data refresh.

**Architecture:** Next.js 16 App Router with `@neon/auth` server/client/handler/proxy. League data stays in the Google Sheet; Neon Postgres (`pg`) stores only `match_kickoffs`, `predictions`, `user_profiles`, and `coach_links`. Pure domain helpers own prediction locking, timezone conversion, admin allowlist, redirect safety, and coach-link transitions; thin repositories own SQL. Server actions re-check session, ownership, admin rights, and prediction rules on every write.

**Tech Stack:** Next.js 16.5.3, React 19, TypeScript strict, `@neon/auth` 0.9.x, `pg` 8.x, PostgreSQL (Neon), Vitest, Tailwind CSS v4, Lucide icons, Zod, existing i18n (`lib/i18n/fr.ts`).

**Spec:** `docs/superpowers/specs/2026-12-18-phase2-auth-predictions.md`

## Global Constraints
- All user-visible copy is French and lives in `lib/i18n/fr.ts`.
- Never commit or print secrets from `.env`; Discord OAuth credentials live only in Neon via CLI, never in app env or the repo.
- `NEON_AUTH_COOKIE_SECRET` must be ≥32 characters and present at build time.
- Kickoff times are stored in UTC; admin input/display uses **Africa/Antananarivo (UTC+3, no DST)** and labels the timezone.
- Predictions are **never** disabled merely because no kickoff time is set; open when `status === "scheduled"` and no kickoff or now < kickoff.
- Result in sheet (`status === "played"`) always locks predictions; clearing kickoff reopens only if no result.
- One approved coach link per user and one per coach; coach status only from admin approval.
- Branch is `preview`. Do not commit or push unless the user explicitly asks; task completion is verified by checks, not commits.
- Keep existing visual language (Tailwind tokens in `app/globals.css`, `surface-card`, `outline-subtle`, `font-display`, etc.); do not add UI libraries.

## Review Focus
1. **Direct action calls** — a signed-in non-admin or another user invoking profile/prediction/coach/admin server actions with forged arguments must be rejected server-side, not just hidden in UI (Task 11/12 manual checks; Task 3 allowlist test).
2. **Timezone and invalid dates** — Antananarivo local input crossing UTC midnight and impossible dates (`2026-02-30T10:00`) must convert correctly or be rejected (Task 4 tests).
3. **Duplicate/conflicting writes** — repeated prediction saves update one row; approving a coach link rejects competing pending requests and cannot create two approved links per user/coach (Task 2/5 tests + Task 6 unique indexes).
4. **Redirect and OAuth linking edges** — external/protocol-relative `redirectTo` is rejected; linking a Discord account already attached elsewhere shows an error without merging; callback lands on protected `/compte` so Neon middleware can complete verification (Task 3 tests + Task 12 manual check).
5. **Sheet edge cases** — weeks may be non-consecutive; played match with zero predictions shows "Aucun pronostic" (no `NaN`); played result overrides a future kickoff; past kickoff locks immediately; missing kickoff keeps open (Task 2 tests + Task 10/12 checks).

---

### Task 1: Upgrade Next.js 16 and Wire Neon Auth Foundation

**Files:**
- Modify: `package.json`, `package-lock.json`, `.env.example`, `app/api/revalidate/route.ts`
- Create: `lib/auth/server.ts`, `lib/auth/client.ts`, `app/api/auth/[...path]/route.ts`, `proxy.ts`, `lib/league/revalidate.ts`

**Interfaces:**
- Consumes: existing `REVALIDATE_SECRET` handling.
- Produces: `auth` server instance; `authClient` browser client; `revalidateLeagueData(): void`; `GET/POST/PUT/PATCH/DELETE` auth route handlers; proxy protecting `/compte` and `/admin`.

- [ ] **Step 1: Upgrade packages and add DB driver**

Run:
```bash
npm install next@16.5.3 @neon/auth@^0.9.0 pg@^8.23.1
npm install -D @types/pg
```
Expected: `next` resolves to 16.5.3, `@neon/auth` to 0.9.x, `pg` installed; no peer dependency errors.

- [ ] **Step 2: Add env placeholders and local cookie secret**

Append to `.env.example`:
```dotenv
# --- Neon Auth (Managed Better Auth) ---
# Generate with: openssl rand -base64 32 (minimum 32 characters)
NEON_AUTH_COOKIE_SECRET=
# Comma-separated organizer emails allowed on /admin (case-insensitive)
ADMIN_EMAILS=

# --- Neon Postgres (application tables) ---
DATABASE_URL=
```
Add a real generated secret to local gitignored `.env` without printing it:
```bash
grep -q '^NEON_AUTH_COOKIE_SECRET=' .env || printf '\nNEON_AUTH_COOKIE_SECRET=%s\n' "$(openssl rand -base64 32)" >> .env
```
Add the organizer's `ADMIN_EMAILS` value to `.env` when confirmed; add both to Vercel preview/production later (Task 12).

- [ ] **Step 3: Create auth server, client, route handler, and proxy**

Create `lib/auth/server.ts` exporting `auth = createNeonAuth({ baseUrl: process.env.NEON_AUTH_BASE_URL!, cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! } })`.
Create `lib/auth/client.ts` with `"use client";` exporting `authClient = createAuthClient()` from `@neon/auth/next`.
Create `app/api/auth/[...path]/route.ts` re-exporting `GET, POST, PUT, PATCH, DELETE` from `auth.handler()`.

Create `proxy.ts`:
- Wrap `const neonProxy = auth.middleware({ loginUrl: "/connexion" })`.
- Export `default async function proxy(request: NextRequest)`: call `neonProxy(request)`; if it is a redirect to `/connexion` without `redirectTo`, set `redirectTo` to `request.nextUrl.pathname + request.nextUrl.search` on the Location URL while preserving cookies/headers; return the response.
- `config.matcher = ["/compte/:path*", "/admin/:path*"]` (Discord OAuth callback always lands on `/compte`; see Task 8/9).

- [ ] **Step 4: Centralize league-data revalidation**

Create `lib/league/revalidate.ts`:
```ts
export function revalidateLeagueData(): void
```
It calls `revalidateTag("league-data", { expire: 0 })` then `revalidatePath("/", "layout")` (Next 16 requires the second argument; `{ expire: 0 }` keeps immediate invalidation semantics).
Update `app/api/revalidate/route.ts` to call `revalidateLeagueData()` after the auth check, keeping existing 401/200 responses.

- [ ] **Step 5: Verify upgrade and foundation**

Run: `npm run typecheck && npm test && npm run build`
Expected: all pass on Next 16.5.3; existing 12 Vitest tests green; build succeeds because `NEON_AUTH_COOKIE_SECRET` exists in `.env`. Fix any Next 16 build issues without weakening the app.

---

### Task 2: Prediction Window and Outcome Logic

**Files:**
- Create: `lib/league/predictions.ts`, `tests/predictions.test.ts`

**Interfaces:**
- Consumes: `Match` type from `lib/sheet/schemas.ts`.
- Produces:
  - `type PredictionState = "open" | "locked" | "played"`
  - `getPredictionState(match: Pick<Match, "status">, kickoffAt: Date | null | undefined, now?: Date): PredictionState`
  - `isValidPick(match: Pick<Match, "coachAId" | "coachBId">, coachId: number): boolean`
  - `getMatchWinner(match: Pick<Match, "status" | "scoreA" | "scoreB" | "coachAId" | "coachBId">): number | null`
  - `summarizePredictions(match: Pick<Match, "status" | "scoreA" | "scoreB" | "coachAId" | "coachBId">, pickedCoachIds: number[]): { winnerCoachId: number | null; total: number; correct: number; winnerPercent: number | null }`

- [ ] **Step 1: Write failing tests**

Create `tests/predictions.test.ts` covering:
```ts
// scheduled + null kickoff -> "open"
expect(getPredictionState({ status: "scheduled" }, null, new Date("2026-12-18T12:00:00Z"))).toBe("open");
// scheduled + future kickoff -> "open"; equal/past kickoff -> "locked"
// played + null/future kickoff -> "played"
expect(getPredictionState({ status: "played" }, null)).toBe("played");
// isValidPick accepts only coachAId/coachBId
// getMatchWinner: played 2-1 -> coachAId; 0-2 -> coachBId; scheduled / missing scores / tie -> null
// summarizePredictions: played winner with picks [A, A, B] -> { winnerCoachId: A, total: 3, correct: 2, winnerPercent: 67 }
// summarizePredictions: no picks -> total 0, correct 0, winnerPercent null
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/predictions.test.ts`
Expected: FAIL because module/functions are missing.

- [ ] **Step 3: Implement the pure prediction helpers**

Rules:
- `getPredictionState`: `played` wins over kickoff; otherwise locked when `kickoffAt` exists and `now.getTime() >= kickoffAt.getTime()`; otherwise open.
- `getMatchWinner`: only for `status === "played"` with both scores defined and unequal.
- `summarizePredictions`: count picks equal to winner; `winnerPercent = total === 0 || winnerCoachId === null ? null : Math.round((correct / total) * 100)`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/predictions.test.ts`
Expected: PASS.

---

### Task 3: Redirect Sanitization and Admin Allowlist

**Files:**
- Create: `lib/auth/redirect.ts`, `lib/admin/emails.ts`, `tests/auth-helpers.test.ts`

**Interfaces:**
- Produces:
  - `sanitizeRedirectTo(value: string | null | undefined, fallback?: string): string`
  - `isAdminEmail(email: string | null | undefined, allowlist: string | undefined): boolean`

- [ ] **Step 1: Write failing tests**

Create `tests/auth-helpers.test.ts`:
```ts
expect(sanitizeRedirectTo("/admin")).toBe("/admin");
expect(sanitizeRedirectTo("/pronostics?week=2#top")).toBe("/pronostics?week=2#top");
expect(sanitizeRedirectTo("https://evil.example/admin")).toBe("/");
expect(sanitizeRedirectTo("//evil.example")).toBe("/");
expect(sanitizeRedirectTo("/\\evil.example")).toBe("/");
expect(sanitizeRedirectTo("admin")).toBe("/");
expect(sanitizeRedirectTo(null, "/compte")).toBe("/compte");

expect(isAdminEmail(" Admin@Example.com ", "other@x.com, admin@example.com ,")).toBe(true);
expect(isAdminEmail("user@example.com", "admin@example.com")).toBe(false);
expect(isAdminEmail("admin@example.com", undefined)).toBe(false);
expect(isAdminEmail("admin@example.com", " , ")).toBe(false);
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/auth-helpers.test.ts`
Expected: FAIL (missing modules).

- [ ] **Step 3: Implement helpers**

- `sanitizeRedirectTo`: accept only strings starting with a single `/`; parse with a dummy base URL, require same origin, reject backslashes/protocol-relative/external, return normalized path+search+hash; fallback otherwise.
- `isAdminEmail`: split allowlist on commas, trim/lowercase/filter empties, compare against normalized email; false when either side empty.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/auth-helpers.test.ts`
Expected: PASS.

---

### Task 4: Antananarivo ↔ UTC Time Helpers

**Files:**
- Create: `lib/time/antananarivo.ts`, `tests/time.test.ts`

**Interfaces:**
- Produces:
  - `parseAntananarivoDateTime(value: string): Date | null` (strict `YYYY-MM-DDTHH:mm`)
  - `formatAntananarivoInput(value: Date | string): string` (`YYYY-MM-DDTHH:mm` for `<input type="datetime-local">`)
  - `formatAntananarivoDisplay(value: Date | string): string` (`DD/MM/YYYY HH:mm`)

- [ ] **Step 1: Write failing tests**

Create `tests/time.test.ts`:
```ts
expect(parseAntananarivoDateTime("2026-12-18T20:00")?.toISOString()).toBe("2026-12-18T17:00:00.000Z");
expect(parseAntananarivoDateTime("2026-12-18T01:30")?.toISOString()).toBe("2026-12-17T22:30:00.000Z");
expect(parseAntananarivoDateTime("2026-02-30T10:00")).toBeNull();
expect(parseAntananarivoDateTime("2026-12-18T25:00")).toBeNull();
expect(parseAntananarivoDateTime("not-a-date")).toBeNull();
expect(formatAntananarivoInput("2026-12-18T17:00:00.000Z")).toBe("2026-12-18T20:00");
expect(formatAntananarivoDisplay("2026-12-18T17:00:00.000Z")).toBe("18/12/2026 20:00");
expect(formatAntananarivoInput("invalid")).toBe("");
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/time.test.ts`
Expected: FAIL (missing module).

- [ ] **Step 3: Implement fixed UTC+3 conversion**

Use constant `+180` minutes with UTC getters/`Date.UTC`; validate parsing by round-tripping `formatAntananarivoInput(parsed) === normalized input` (rejects impossible calendar dates); invalid inputs return `null` or `""`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/time.test.ts`
Expected: PASS.

---

### Task 5: Coach-Link State Machine

**Files:**
- Create: `lib/league/coach-links.ts`, `tests/coach-links.test.ts`

**Interfaces:**
- Produces:
  - `COACH_LINK_STATUSES = ["pending", "approved", "rejected"] as const`
  - `type CoachLinkStatus`, `type CoachLinkAction = "approve" | "reject" | "revoke"`
  - `type CoachLinkLike = { id: number; userId: string; coachId: number; status: CoachLinkStatus }`
  - `type CoachLinkTransitionResult = { ok: true; links: CoachLinkLike[] } | { ok: false; error: "not_found" | "invalid_state" | "conflict" }`
  - `nextCoachLinkStatus(current: CoachLinkStatus, action: CoachLinkAction): CoachLinkStatus | null`
  - `applyCoachLinkAction(links: CoachLinkLike[], linkId: number, action: CoachLinkAction): CoachLinkTransitionResult`

- [ ] **Step 1: Write failing tests**

Create `tests/coach-links.test.ts` covering:
```ts
expect(nextCoachLinkStatus("pending", "approve")).toBe("approved");
expect(nextCoachLinkStatus("pending", "reject")).toBe("rejected");
expect(nextCoachLinkStatus("approved", "revoke")).toBe("rejected");
expect(nextCoachLinkStatus("approved", "approve")).toBeNull();
expect(nextCoachLinkStatus("rejected", "revoke")).toBeNull();
// apply: approving link #1 rejects pending links #2 (same coach) and #3 (same user), keeps #4 untouched
// apply: approving when another approved already exists for same coach OR same user -> { ok: false, error: "conflict" }, input unchanged
// apply: missing id -> not_found; pending+revoke / approved+approve -> invalid_state; reject/revoke map target to rejected
```
The repository SQL transaction in Task 7 must mirror these rules; the reducer is the executable contract.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx vitest run tests/coach-links.test.ts`
Expected: FAIL (missing module).

- [ ] **Step 3: Implement pure reducer**

No mutation of input arrays; return new arrays on success; errors return no `links`.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx vitest run tests/coach-links.test.ts`
Expected: PASS.

---

### Task 6: Neon Postgres Migration, Migrate Script, and Pool

**Files:**
- Create: `migrations/001_phase2.sql`, `scripts/db-migrate.mts`, `lib/db/pool.ts`
- Modify: `package.json` (add `"db:migrate": "node --env-file-if-exists=.env scripts/db-migrate.mts"`)

**Interfaces:**
- Produces: tables/indexes from the spec; `getDb(): Pool` singleton (lazy, throws if `DATABASE_URL` missing).

- [ ] **Step 1: Create migration SQL**

Use the exact `create table if not exists` statements for `match_kickoffs`, `predictions`, `user_profiles`, `coach_links` from spec §4, including both partial unique indexes:
- `coach_links_one_approved_per_user` on `(user_id) where status = 'approved'`
- `coach_links_one_approved_per_coach` on `(coach_id) where status = 'approved'`

- [ ] **Step 2: Create migrate script and pool**

`scripts/db-migrate.mts`: read `migrations/001_phase2.sql` with `node:fs`, connect using `pg` `Client` with `process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL` (fail clearly if missing), execute SQL, close client, log success. Never log the connection string.
`lib/db/pool.ts`: cache `Pool` on `globalThis` for dev HMR; construct lazily in `getDb()` using `process.env.DATABASE_URL`.

- [ ] **Step 3: Apply migration and verify constraints**

Run: `npm run db:migrate`
Then with `psql "$DATABASE_URL_UNPOOLED"` verify:
- all four tables exist in schema `public`;
- both partial unique indexes exist;
- inside `begin; ... rollback;`, inserting two approved `coach_links` for the same coach fails with unique violation, and same for same user.

Expected: migration succeeds and duplicate-approved inserts are rejected.

- [ ] **Step 4: Verify typecheck**

Run: `npm run typecheck`
Expected: PASS.

---

### Task 7: Prediction, Profile, and Coach-Link Repositories

**Files:**
- Create: `lib/predictions/repository.ts`, `lib/profiles/repository.ts`, `lib/coach-links/repository.ts`

**Interfaces:**
- Consumes: `getDb()`; `CoachLinkStatus` from `lib/league/coach-links.ts`.
- Produces:
  - Predictions: `listKickoffs(): Promise<Map<string, Date>>`, `getKickoff(matchKey: string): Promise<Date | null>`, `upsertKickoff(matchKey: string, kickoffAt: Date, updatedBy: string): Promise<void>`, `deleteKickoff(matchKey: string): Promise<void>`, `listPredictionsForMatches(matchKeys: string[]): Promise<PredictionRow[]>`, `savePrediction(userId: string, matchKey: string, pickCoachId: number): Promise<void>` where `PredictionRow = { id: number; userId: string; matchKey: string; pickCoachId: number }`.
  - Profiles: `type UserProfile = { userId: string; displayName: string; bio: string | null; updatedAt: Date }`, `getOrCreateProfile(userId: string, defaultDisplayName: string): Promise<UserProfile>`, `updateProfile(userId: string, displayName: string, bio: string | null): Promise<UserProfile>`.
  - Coach links: `listCoachLinksForUser(userId: string): Promise<CoachLink[]>`, `listCoachLinksForAdmin(): Promise<AdminCoachLink[]>`, `createCoachLinkRequest(input: { userId: string; coachId: number; discordAccountId: string }): Promise<{ ok: true; link: CoachLink } | { ok: false; error: "already_requested" | "coach_already_linked" }>`, `approveCoachLink(linkId: number, adminEmail: string): Promise<CoachLinkMutationResult>`, `rejectCoachLink(...)`, `revokeCoachLink(...)`, where `CoachLinkMutationResult = { ok: true } | { ok: false; error: "not_found" | "invalid_state" | "conflict" }`.
  - `CoachLink = { id, userId, coachId, discordAccountId, status, requestedAt, reviewedBy, reviewedAt }`; `AdminCoachLink = CoachLink & { userEmail: string | null; userName: string | null; profileDisplayName: string | null }`.

- [ ] **Step 1: Implement prediction repository**

`savePrediction` uses `INSERT ... ON CONFLICT (user_id, match_key) DO UPDATE SET pick_coach_id = EXCLUDED.pick_coach_id, updated_at = now()`.
`listPredictionsForMatches([])` returns `[]` without querying.
`upsertKickoff` updates `updated_by`, `updated_at = now()` on conflict.

- [ ] **Step 2: Implement profile repository**

`getOrCreateProfile`: `INSERT ... ON CONFLICT (user_id) DO NOTHING`, then select (or use no-op returning upsert) so existing profile is never overwritten. `updateProfile`: upsert display_name/bio/updated_at and return row.

- [ ] **Step 3: Implement coach-link repository**

`listCoachLinksForAdmin` joins `user_profiles`, and reads auth identity from `neon_auth."user"` (`u.id::text = cl.user_id`; quote `"user"` because it is reserved). Map snake_case columns to camelCase.
`createCoachLinkRequest` runs in a transaction: reject if user has pending/approved link or target coach has approved link; insert pending row.
`approveCoachLink` transaction: lock target row `FOR UPDATE`; pending only; if another approved exists for same user or coach return `conflict`; mark all other pending rows for same user/coach as `rejected` with reviewer/time; set target `approved`; catch Postgres `23505` as `conflict` (rollback) and map missing/updated-zero to `not_found`/`invalid_state`.
`rejectCoachLink`: pending → rejected with reviewer/time, reviewed_at now.
`revokeCoachLink`: approved → rejected with reviewer/time, reviewed_at now.

- [ ] **Step 4: Verify**

Run: `npm run typecheck`
Expected: PASS. Verify no SQL error by exercising repository paths during Task 9/11 manual checks.

---

### Task 8: Auth Pages, Header Control, and Session Helpers

**Files:**
- Create: `lib/actions/types.ts`, `lib/auth/session.ts`, `app/actions/auth.ts`, `components/auth/EmailAuthForm.tsx`, `components/auth/DiscordButton.tsx`, `components/auth/HeaderAuthControl.tsx`, `app/connexion/page.tsx`, `app/inscription/page.tsx`, `app/api/me/route.ts`
- Modify: `components/layout/AppShell.tsx`, `lib/i18n/fr.ts`

**Interfaces:**
- Produces:
  - `ActionResult = { ok: true } | { ok: false; error: string }`; `AuthActionResult = { ok: true; redirectTo: string } | { ok: false; error: string }`
  - `SessionUser = { id: string; email: string; name: string; image: string | null }`
  - `getSessionUser(): Promise<SessionUser | null>`
  - `getLinkedDiscordAccountId(): Promise<string | null>` (from `auth.listAccounts()` provider `discord`, field `accountId`)
  - `signInEmailAction(input: { email: string; password: string; redirectTo?: string }): Promise<AuthActionResult>`
  - `signUpEmailAction(input: { name: string; email: string; password: string; redirectTo?: string }): Promise<AuthActionResult>`
  - `GET /api/me` → `{ isAdmin: boolean }`

- [ ] **Step 1: Add i18n and shared types**

Add `fr.nav.predictions = "Pronostics"` and an `fr.auth` group covering:
- titles/subtitles for Connexion/Inscription, labels (Nom, Email, Mot de passe), links between pages, Discord button "Continuer avec Discord" / "Lier Discord", sign out.
- errors in French: `invalidCredentials`, `signupFailed`, `discordFailed`, `discordAlreadyLinked`, `passwordTooShort` (min 8), `requiredFields`, `generic`.
Create `lib/actions/types.ts` with `ActionResult` and `AuthActionResult`.

- [ ] **Step 2: Create session/auth helpers and server actions**

`lib/auth/session.ts`: map `auth.getSession()` user to `SessionUser`; return null on error/no session. `getLinkedDiscordAccountId` reads `auth.listAccounts()` and returns Discord `accountId` or null.
`app/actions/auth.ts` (`"use server"`): validate/trim inputs; call `auth.signIn.email({ email, password })` / `auth.signUp.email({ name, email, password })`; on error return French message; on success return sanitized `redirectTo` (`/` for sign in, `/compte` for sign up defaults).
`app/api/me/route.ts`: `export const dynamic = "force-dynamic"`; GET returns `{ isAdmin: isAdminEmail(user?.email, process.env.ADMIN_EMAILS) }`.

- [ ] **Step 3: Build auth pages and client components**

`app/connexion/page.tsx`: `force-dynamic`, read async `searchParams`, sanitize `redirectTo`; if already signed in redirect to it; render `EmailAuthForm mode="signin"`, divider, `DiscordButton mode="signin"` and link to `/inscription` preserving `redirectTo`.
`app/inscription/page.tsx`: same with `mode="signup"`, link to `/connexion`.
`EmailAuthForm`: client component; calls corresponding server action on submit; on `{ok:true}` `router.push(result.redirectTo); router.refresh()`; shows French error and pending state.
`DiscordButton`: client component; for `signin`, callback URL is `${origin}/compte` with `?redirectTo=<sanitized target>` when target is not `/compte`; for `link`, callback URL is `${origin}/compte`. Calls `authClient.signIn.social({ provider: "discord", callbackURL })` or `authClient.linkSocial(...)`; handles thrown and returned `{ error }`; for link error show `discordAlreadyLinked`/generic without merging.

- [ ] **Step 4: Header and navigation**

Add "Pronostics" to `SECONDARY_NAV` (`Target` icon) so it appears in desktop nav and mobile "Plus" drawer.
Create `HeaderAuthControl` client component: `authClient.useSession()`; signed out shows `Connexion` (`/connexion`); signed in shows `Compte` (`/compte`) and, after `/api/me` returns `{ isAdmin: true }`, shows `Admin` (`/admin`). Mount in `AppShell` header next to season badge/Discord button with compact existing token styling.

- [ ] **Step 5: Verify**

Run: `npm run typecheck && npm run build`
Expected: PASS; `/connexion`, `/inscription`, `/api/auth/[...path]`, `/api/me` compile. Manual email signup/signin/signout is completed in Task 12.

---

### Task 9: Account Page — Profile, Discord Linking, Coach Link Request

**Files:**
- Create: `app/compte/page.tsx`, `app/actions/account.ts`, `components/profile/ProfileForm.tsx`, `components/profile/CoachLinkRequestForm.tsx`, `components/auth/SignOutButton.tsx`
- Modify: `lib/i18n/fr.ts`

**Interfaces:**
- Consumes: `getSessionUser`, `getLinkedDiscordAccountId`, profile/coach-link repositories, `getLeagueData`, `DiscordButton`, `sanitizeRedirectTo`.
- Produces:
  - `updateProfileAction(input: { displayName: string; bio: string }): Promise<ActionResult>`
  - `requestCoachLinkAction(coachId: number): Promise<ActionResult>`

- [ ] **Step 1: Add `fr.account` copy**

Include section labels (Profil, Compte, Statut coach), fields (Nom affiché, Bio), "Enregistrer", success/error messages, linked Discord state, coach request form ("Demander le lien coach", select coach), pending/rejected/approved labels, approved badge "Coach", and note that Discord must be linked first.

- [ ] **Step 2: Implement account server actions**

`app/actions/account.ts` (`"use server"`):
- `updateProfileAction`: require session; trim displayName 1–40 chars, bio trimmed ≤200 chars (`""` → `null`), upsert only for `user.id`; `revalidatePath("/compte")`; return ok or French error.
- `requestCoachLinkAction`: require session; parse integer coachId; require linked Discord account via `getLinkedDiscordAccountId()`; verify coach exists in `getLeagueData().coaches`; call `createCoachLinkRequest`; map `already_requested` / `coach_already_linked` to French errors; `revalidatePath("/compte")` and `revalidatePath("/admin")`.

- [ ] **Step 3: Build `/compte` page and client components**

`app/compte/page.tsx`: `force-dynamic`; read async `searchParams`; require session else `redirect("/connexion?redirectTo=/compte")`; if `searchParams.redirectTo` is present, `redirect(sanitizeRedirectTo(..., "/compte"))` after auth/OAuth callback; load profile via `getOrCreateProfile`, Discord account, user coach links, and league coaches. Render:
- Profile section: avatar from `user.image` if present else initials; `ProfileForm`.
- Account section: private email display; Discord linked status or `DiscordButton mode="link"`; `SignOutButton` calling `authClient.signOut()` then `router.push("/"); router.refresh()`.
- Coach section: approved link shows "Coach" badge + team/coach name from sheet; pending shows requested coach + "en attente"; rejected shows rejected status and allows new request; unlinked Discord prompts to link; otherwise `CoachLinkRequestForm` with all sheet coaches `{id, name, teamName}`. No unlink/upload UI.

`ProfileForm` and `CoachLinkRequestForm`: client components using `useTransition`, call actions directly, show pending/disabled, French error/success, `router.refresh()` on success.

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm run build`
Expected: PASS.

---

### Task 10: Predictions Page and Server Action

**Files:**
- Create: `app/pronostics/page.tsx`, `app/pronostics/actions.ts`, `components/predictions/PredictionPicker.tsx`
- Modify: `lib/i18n/fr.ts`

**Interfaces:**
- Consumes: `getLeagueData`, `listKickoffs`, `getKickoff`, `listPredictionsForMatches`, `savePrediction`, `getSessionUser`, prediction helpers, time helpers, `CoachAvatar`.
- Produces: `savePredictionAction(matchKey: string, pickCoachId: number): Promise<ActionResult>`.

- [ ] **Step 1: Add `fr.predictions` copy**

Include title/subtitle, "Horaire non défini", timezone label "Heure d'Antananarivo (UTC+3)", states ("Pronostics ouverts", "Pronostics clôturés", "Terminé"), login prompt, selected/correct labels, "Aucun pronostic", and percent text with correct/total counts. Use exact "Horaire non défini" and "Aucun pronostic".

- [ ] **Step 2: Implement server action with full server-side validation**

`app/pronostics/actions.ts` (`"use server"`):
1. Require session else `{ ok: false, error: loginRequired }`.
2. Find match in `getLeagueData().matches` by `matchKey`; error if missing.
3. Validate integer pick with `isValidPick(match, pickCoachId)`.
4. Load `getKickoff(matchKey)`; require `getPredictionState(match, kickoff, new Date()) === "open"` (locks on played or passed kickoff; stays open on null kickoff).
5. `savePrediction(user.id, matchKey, pickCoachId)`; `revalidatePath("/pronostics")`; return ok.

- [ ] **Step 3: Build `/pronostics` page and picker**

`app/pronostics/page.tsx`: `force-dynamic`; load league data, kickoffs map, current user in parallel, then all predictions for match keys. Filter matches to those with both coaches found; group by sorted week numbers present (no consecutive-week assumption). Compute one `now = new Date()`.
For each match:
- kickoff = `kickoffs.get(match.id) ?? null`; state = `getPredictionState(match, kickoff, now)`.
- Show phase status, match teams/avatars, and kickoff display (`formatAntananarivoDisplay` + UTC+3) or "Horaire non défini".
- `open` + signed in: render `PredictionPicker` with matchKey, coach A/B names/ids, current user pick, action `savePredictionAction`; on success `router.refresh()`.
- `open` + signed out: show disabled-looking info + link `/connexion?redirectTo=/pronostics`.
- `locked`: disabled pick display/two options, user's pick if any, "Pronostics clôturés".
- `played`: show score/winner; user's pick if any; summary = `summarizePredictions(match, picks.map(p => p.pickCoachId))`; if `total === 0` show "Aucun pronostic"; else if winner/percent available show `${winnerPercent} %` + `correct/total`; handle missing winner gracefully with a no-result message rather than `NaN`.

`PredictionPicker`: client component; two coach buttons calling `savePredictionAction(matchKey, coachId)` in transitions; selected state styling; displays French error from action.

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm run build`
Expected: PASS.

---

### Task 11: Admin Dashboard — Kickoffs, Coach Links, Refresh Data

**Files:**
- Create: `app/admin/page.tsx`, `app/admin/actions.ts`, `components/admin/KickoffEditor.tsx`, `components/admin/CoachLinkActionButtons.tsx`, `components/admin/RefreshDataButton.tsx`
- Modify: `lib/i18n/fr.ts`

**Interfaces:**
- Consumes: `getSessionUser`, `isAdminEmail`, `getLeagueData`, `listKickoffs`, `getKickoff`, kickoff repo, coach-link repo, `revalidateLeagueData`, time helpers.
- Produces:
  - `saveKickoffAction(matchKey: string, kickoffLocal: string): Promise<ActionResult>`
  - `clearKickoffAction(matchKey: string): Promise<ActionResult>`
  - `approveCoachLinkAction(linkId: number): Promise<ActionResult>`
  - `rejectCoachLinkAction(linkId: number): Promise<ActionResult>`
  - `revokeCoachLinkAction(linkId: number): Promise<ActionResult>`
  - `refreshLeagueDataAction(): Promise<ActionResult>`

- [ ] **Step 1: Add `fr.admin` copy**

Include access denied, kickoff section (input label with "Africa/Antananarivo (UTC+3)", Enregistrer, Effacer), coach-link sections (Demandes en attente, Liens approuvés, Approuver, Rejeter, Révoquer, Discord ID), refresh button "Rafraîchir les données", success/error messages.

- [ ] **Step 2: Implement admin server actions with re-checked authorization**

`app/admin/actions.ts` (`"use server"`): local helper returns current `SessionUser` only when `isAdminEmail(user.email, process.env.ADMIN_EMAILS)`; every action returns `{ ok: false, error: accessDenied }` if null.
- `saveKickoffAction`: validate integer/nonempty; find match in league data; reject if `status !== "scheduled"`; parse `kickoffLocal` with `parseAntananarivoDateTime` (error if null); `upsertKickoff(matchKey, date, admin.email)`; `revalidatePath("/admin")` and `revalidatePath("/pronostics")`.
- `clearKickoffAction`: require match exists in league data; `deleteKickoff(matchKey)`; revalidate `/admin` and `/pronostics` (played matches stay played because prediction state checks result first).
- `approveCoachLinkAction` / `rejectCoachLinkAction` / `revokeCoachLinkAction`: validate linkId; call repository with `admin.email`; map `not_found` / `invalid_state` / `conflict` to French errors; on success revalidate `/admin` and `/compte`.
- `refreshLeagueDataAction`: call `revalidateLeagueData()`; return ok.

- [ ] **Step 3: Build `/admin` page and client controls**

`app/admin/page.tsx`: `force-dynamic`; require session else `redirect("/connexion?redirectTo=/admin")`; if not admin render access-denied panel (French) without admin forms. Load league data, kickoffs map, admin coach links. Render:
- Refresh section with `RefreshDataButton`.
- Kickoff times: scheduled matches only (sorted by week then id), each showing teams/week, current display or "Horaire non défini", and `KickoffEditor` with `initialLocalValue = formatAntananarivoInput(kickoff)`.
- Pending coach links: email, display name/auth name, Discord account ID, requested coach team/name, `CoachLinkActionButtons mode="pending"`.
- Approved coach links: same identity info + coach + `CoachLinkActionButtons mode="approved"`.

`KickoffEditor`: client component; datetime-local input + Save/Clear; calls actions in transitions; shows error/success; `router.refresh()`; clear resets input on success.
`CoachLinkActionButtons`: client component calling approve/reject or revoke; pending/error feedback; `router.refresh()`.
`RefreshDataButton`: client component calls `refreshLeagueDataAction`, shows "Données actualisées" or error, `router.refresh()`.

- [ ] **Step 4: Verify**

Run: `npm run typecheck && npm test && npm run build`
Expected: PASS.

---

### Task 12: Documentation, External Neon/Discord Setup, and End-to-End Verification

**Files:**
- Modify: `README.md` (Phase 2 setup, env, migrations, Discord OAuth, external revalidate example)
- Verify: `.env.example` updated; no secret values tracked.

**Interfaces:**
- No code interfaces; deployment + manual verification.

- [ ] **Step 1: Document setup and webhook example**

Add README sections:
- Required env vars: `NEON_AUTH_BASE_URL` (existing), `NEON_AUTH_COOKIE_SECRET`, `ADMIN_EMAILS`, `DATABASE_URL` (runtime) / `DATABASE_URL_UNPOOLED` (migrations), optional `REVALIDATE_SECRET`. Never show real values.
- Commands: `npm run db:migrate`, `npm run openrouter:check`, typecheck/test/build.
- Discord OAuth: create Discord Developer Portal app, redirect URI `$NEON_AUTH_BASE_URL/callback/discord`, register creds with Neon CLI `neon neon-auth oauth-provider add --provider-id discord --oauth-client-id ... --oauth-client-secret ...` (or `--oauth-client-secret-file`); credentials are never added to app env/repo. Add trusted domains with `neon neon-auth domain add http://localhost:3000` and the real Vercel origins (preview/production, wildcard per Neon docs if used).
- External webhook: `curl -X POST https://<app>/api/revalidate -H "Authorization: Bearer $REVALIDATE_SECRET"` plus short Google Apps Script `UrlFetchApp.fetch` example; mention admin "Rafraîchir les données" button needs no secret in browser.

- [ ] **Step 2: Configure external services (requires user inputs, no secrets printed)**

- Confirm `ADMIN_EMAILS` in local `.env` and Vercel.
- Ensure Vercel preview/production have `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `ADMIN_EMAILS`, and `REVALIDATE_SECRET` if external webhook is used.
- Add Neon trusted domains for local and deployed app origins.
- Obtain Discord app client ID/secret from user; run Neon CLI provider add without writing credentials to repo/app env; confirm with `neon neon-auth oauth-provider list`.
- Confirm email/password provider enabled with `neon neon-auth config email-password get`.
- Apply migration: `npm run db:migrate`; confirm tables/indexes with `psql`.

- [ ] **Step 3: Automated verification**

Run:
```bash
npm run typecheck
npm test
npm run build
```
Expected: all pass on Next 16.5.3; all unit tests green.

- [ ] **Step 4: Manual end-to-end checklist (run `npm run dev`)**

Verify and record each:
- [ ] Email/password signup → lands `/compte`; sign out; sign in on `/connexion` → lands `/`.
- [ ] Discord signup creates one Better Auth user; email-first account can link Discord from `/compte`; linking a Discord account used by another user shows an error and does not merge.
- [ ] Signed-out `/admin` redirects to `/connexion?redirectTo=/admin`; after login lands `/admin` if admin or shows access denied if not.
- [ ] Non-admin cannot see admin forms and direct server-action calls are rejected.
- [ ] Profile display name/bio save only for the signed-in user; email remains private.
- [ ] Coach link request requires linked Discord, stores Discord account ID; admin sees email/name + Discord ID + coach; approve grants coach badge on `/compte`, rejects competing pending requests; reject and revoke work.
- [ ] `/pronostics` shows "Horaire non défini" and lets signed-in user pick with no kickoff; pick is editable; signed-out sees login prompt.
- [ ] Admin sets a past Antananarivo kickoff → prediction locks immediately; future kickoff shows Antananarivo time and remains open; clearing kickoff reopens scheduled match; played result locks even with future kickoff and shows winner + % of voters who picked winner (0 predictions → "Aucun pronostic").
- [ ] Admin "Rafraîchir les données" returns success and updated sheet data appears; `POST /api/revalidate` returns 401 without secret/with wrong secret and 200 with the configured Bearer secret.
- [ ] Mobile/desktop layouts render without horizontal overflow at 360px.

---

## Self-Review Notes
- Spec coverage: auth setup/flows/proxy/redirect safety (Tasks 1, 3, 8), prediction window/server checks/UI (Tasks 2, 10), profiles/coach links/admin approval (Tasks 5, 7, 9, 11), DB tables/indexes/timezone (Tasks 4, 6), admin refresh + webhook (Tasks 1, 11, 12), tests and manual checks (Tasks 2–5, 12).
- Type consistency: `ActionResult`/`AuthActionResult` shared in `lib/actions/types.ts`; repository method names above are referenced consistently by Tasks 9–11; `CoachLinkStatus` comes from `lib/league/coach-links.ts`.
- No commit steps: per user instruction, do not commit or push unless the user asks.
