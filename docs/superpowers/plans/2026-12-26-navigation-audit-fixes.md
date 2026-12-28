# Navigation Audit Fixes Implementation Plan

> **For agentic workers:** Implement each task from this plan; do not commit or push. Preserve unrelated work already present in the working tree.

**Goal:** Fix the navigation and loading regressions found in the post-audit review: canceled links must not show false loading, the open mobile drawer must isolate assistive technology from the page, timer behavior must have automated coverage, and the admin skeleton must match its seven sections.

**Architecture:** Use Next.js `Link.onNavigate` through one shared `NavigationLink` so progress begins only after Next accepts client navigation. Keep history navigation progress, and move the progress timer lifecycle into a small testable state controller. Mark the shell behind the drawer `inert` and restore focus after the trigger becomes interactive again. Expand the admin skeleton to seven sections and update the UX handoff docs.

**Tech Stack:** Next.js 16.5.3 App Router, React 19, Vitest 3, TypeScript, Tailwind CSS v4.

**Spec:** Prior audit findings in the conversation: canceled-click false progress; drawer background not inert; missing progress timer tests; admin loading skeleton has four generic sections while the page has seven.

## Global Constraints

- Do not change colors, typography, spacing, layout, or animation timings except for the admin skeleton section count.
- Use the installed Next.js 16.5.3 API docs in `node_modules/next/dist/docs/`; `Link.onNavigate` runs only for client-side same-origin navigation.
- Do not add dependencies.
- Preserve all existing uncommitted changes outside this task; do not commit or push.
- Keep Back/Forward (`popstate`), bfcache cleanup, the 120 ms visual delay, 400 ms live announcement delay, 200 ms hide delay, 12 s safety timeout, and reduced-motion behavior.
- Required checks: `npm run typecheck`, `npm test`, `npm run build`.

## Approaches

- **Chosen:** Shared `NavigationLink` uses `onNavigate` to signal the progress bar, avoiding the capture-phase click false positive while covering all app-internal links.
- **Rejected:** Moving the global listener to bubble phase still cannot distinguish Next's own `preventDefault()` from an application-canceled click.
- **Rejected:** Clearing progress after a short timeout still flashes/announces loading for canceled links and delays valid slow transitions.

## Review Focus

- A same-origin `Link` canceled by its own `onNavigate` never starts progress or announces loading; accepted same-origin navigation does.
- Modified clicks, external links, downloads, same-path hash links, keyboard Enter, Back/Forward, and bfcache behavior remain correct.
- Opening the mobile drawer makes header, main, footer, and bottom navigation inert; explicit close restores focus only after the trigger is no longer inert; route change does not steal focus.
- Progress state resets on fast completion, delayed completion, and the 12 s safety timeout without leaving stale timers.
- Admin loading renders seven section placeholders, matching the seven sections in `app/admin/page.tsx`.

---

### Task 1: Start progress only for accepted navigation and test its timer lifecycle

**Files:**
- Create: `components/layout/NavigationLink.tsx`
- Create: `lib/navigation-progress.ts`
- Modify: `components/layout/NavigationProgress.tsx`
- Modify: all `next/link` consumers under `app/` and `components/` that navigate within this app to use `NavigationLink` (currently `app/coachs/page.tsx`, `app/coachs/[slug]/page.tsx`, `app/compte/page.tsx`, `app/connexion/page.tsx`, `app/draft/page.tsx`, `app/forbidden.tsx`, `app/inscription/page.tsx`, `app/matchs/[week]/[id]/page.tsx`, `app/page.tsx`, `app/pronostics/page.tsx`, `app/transactions/page.tsx`, `components/auth/HeaderAuthControl.tsx`, `components/layout/AppShell.tsx`, `components/league/MatchCard.tsx`, `components/league/PokemonExplorer.tsx`, `components/league/Scoreboard.tsx`, `components/league/StandingsTable.tsx`, `components/league/WeekSelector.tsx`, `components/transactions/TransactionBoard.tsx`)
- Test: `tests/navigation-progress.test.ts`

**Interfaces:**
- `NavigationLink` retains the `next/link` props and ref behavior, and signals progress from `onNavigate` only when client navigation is not canceled by a caller.
- `NAVIGATION_START_EVENT` is the shared window event name exported from `lib/navigation-progress.ts`; `NavigationLink` dispatches it only after accepted `onNavigate`, and `NavigationProgress` listens for it.
- `withNavigationProgress(onNavigate, start)` returns a Next-compatible `onNavigate` handler and calls `start()` only if the caller did not call `preventDefault()`.
- `createNavigationProgressController(onChange)` returns `start()`, `finish()`, and `dispose()` and emits `{ visible, progress, announce }` snapshots. It preserves current timings and transition behavior; unit tests use Vitest fake timers, with no new dependency.

- [ ] **Step 1: Add failing tests** for `withNavigationProgress` (accepted navigation starts once; a caller that invokes `preventDefault()` does not start) and the timer controller: no visible bar before 120 ms; visible at 120 ms; announcement at 400 ms; finish before 120 ms never flashes; finish after visible reaches 100% then hides/reset after 200 ms; safety timeout finishes at 12 s; `dispose()` prevents later emissions.
- [ ] **Step 2: Run `npx vitest run tests/navigation-progress.test.ts`** and confirm the new timer tests fail because the controller does not exist.
- [ ] **Step 3: Implement the minimal controller and the shared `NavigationLink`.** Preserve caller `onNavigate` cancellation; only signal `NavigationProgress` if navigation remains accepted. Remove the capture-phase document click listener and subscribe to the shared start signal; retain `popstate` and `pageshow` handling.
- [ ] **Step 4: Migrate each listed in-app Link import to `NavigationLink`; leave external `<a>` elements unchanged.**
- [ ] **Step 5: Run `npx vitest run tests/navigation-progress.test.ts` and confirm all helper and controller tests pass.**

### Task 2: Make the mobile drawer modal to assistive technology

**Files:**
- Modify: `components/layout/AppShell.tsx`

- [ ] **Step 1:** Add `inert={moreOpen}` to the shell's header, main content, footer, and mobile bottom navigation; leave the drawer outside those inert subtrees.
- [ ] **Step 2:** Change explicit close paths (Escape, close button, overlay) to request focus restoration after React closes the drawer and removes `inert` from the trigger's navigation. Do not restore focus for route changes or drawer-link navigation.
- [ ] **Step 3:** Verify in the browser that opening the drawer sets those four background regions inert, Tab remains trapped, Escape and overlay close and restore focus to “Plus”, and following a drawer link or browser Back closes without stealing focus.

### Task 3: Match admin skeleton section count and record the revision

**Files:**
- Modify: `app/admin/loading.tsx`
- Modify: `docs/CHANGELOG-SMOOTH-UX.md`
- Modify: `docs/HANDOFF.md`

- [ ] **Step 1:** Change the admin skeleton's generic section placeholder count from four to seven, preserving its existing classes and structure.
- [ ] **Step 2:** Add a concise post-audit revision to `docs/CHANGELOG-SMOOTH-UX.md` and update the navigation bullet in `docs/HANDOFF.md` to describe accepted-navigation progress, inert drawer background/focus restoration, timer coverage, and seven admin skeleton sections.
- [ ] **Step 3:** Run `npm run typecheck`, `npm test`, and `npm run build`; all must pass.
- [ ] **Step 4:** Browser-check accepted and canceled navigation, Back/Forward, delayed announcement, drawer inert/focus behavior, and admin skeleton count if the environment permits. Report any browser limitation explicitly.
