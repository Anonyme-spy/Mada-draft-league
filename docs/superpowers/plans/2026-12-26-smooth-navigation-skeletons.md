# Smooth Navigation & Skeleton Loading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make route-transition feedback reliable and calm across mobile and desktop—covering click, keyboard, Back/Forward, canceled/fast navigation, screen-reader loading status, scroll continuity, and mobile drawer focus—without changing the visual design.

**Architecture:** Keep the existing App Router `loading.tsx` skeletons, shared `Skeleton` primitives, and fixed top `NavigationProgress` bar. Harden `NavigationProgress` lifecycle and add a delayed live status; improve mobile "Plus" drawer focus/close behavior; remove global smooth scrolling that can animate route scroll resets; align skeleton structure with the real pages.

**Tech Stack:** Next.js 16.5.3 (App Router), React 19, Tailwind CSS v4, Vitest 3.

**Spec:** `docs/CHANGELOG-SMOOTH-UX.md` and `docs/HANDOFF.md`.

**Status:** Baseline navigation/skeleton work is already implemented in the working tree. Tasks 1–5 below are the post-audit hardening pass.

## Global Constraints

- Do **not** change existing colors, typography, spacing, layout, or component designs.
- Reuse existing Tailwind tokens (`bg-surface-card`, `bg-surface-elevated`, `border-outline-subtle`, `bg-primary`, `motion-reduce:*`).
- Keep all UI copy in French; reuse `fr.auth.loading` for the hidden loading status.
- Do not add dependencies.
- Preserve existing uncommitted work; do not commit or push.
- Required checks: `npm run typecheck`, `npm test`, `npm run build` must pass.

## Review Focus

- **Back/Forward:** browser history navigation starts and finishes progress; hash-only popstate does not strand the bar.
- **Keyboard activation:** Enter on an internal link starts feedback; external links, new tabs, downloads, modified clicks, and same-page/hash links are ignored.
- **Fast/canceled navigation:** a transition that finishes quickly does not flash the bar; a canceled/unfinished transition never leaves the bar stuck indefinitely.
- **Screen-reader status:** waits at least 400 ms before announcing `Chargement…`, announces once, and clears immediately when navigation finishes.
- **Scroll continuity:** no global smooth scrolling animating Next.js route scroll resets; route scroll restoration remains instant and no in-page anchor behavior regresses.
- **Mobile “Plus” drawer:** closes on route change, closes on Escape with focus returned to “Plus”, traps focus while open, and restores focus only for explicit close actions.
- **Skeleton parity:** skeletons match page structure at mobile and desktop sizes without visible layout jumps; `classement` table skeleton has 7 columns.

---

## Baseline (already implemented)

- [x] `components/ui/Skeleton.tsx` skeleton primitives.
- [x] 13 route-level `loading.tsx` files.
- [x] `components/layout/NavigationProgress.tsx` mounted in `AppShell`.
- [x] `app/globals.css` reduced-motion-aware navigation tweaks.

---

### Task 1: Harden progress lifecycle, flicker, and screen-reader status

**Files:**
- Create: `lib/navigation.ts`
- Create: `tests/navigation-progress.test.ts`
- Modify: `components/layout/NavigationProgress.tsx`

**Interfaces:**
- `lib/navigation.ts` exports exactly:
  - `getRouteKey(pathname: string, search: string): string` — normalizes `search` by stripping an optional leading `?`, returns `${pathname}?${search}`.
  - `isInternalNavigation(href: string, baseUrl: string): boolean` — returns `false` for empty/hash-only/invalid URLs, different origins, and same pathname+search; `true` for same-origin routes with a different pathname or query.

- [ ] **Step 1: Write failing tests** in `tests/navigation-progress.test.ts` for `getRouteKey` and `isInternalNavigation`:
  - `getRouteKey("/matchs", "?week=1") === getRouteKey("/matchs", "week=1")`.
  - `isInternalNavigation("/classement", "https://example.com/") === true`.
  - `isInternalNavigation("/matchs?week=2", "https://example.com/matchs?week=1") === true`.
  - `isInternalNavigation("#top", "https://example.com/matchs") === false`.
  - `isInternalNavigation("/matchs#top", "https://example.com/matchs") === false`.
  - `isInternalNavigation("https://discord.gg/abc", "https://example.com/") === false`.
  - `isInternalNavigation("mailto:a@b.c", "https://example.com/") === false`.
- [ ] **Step 2: Run `npx vitest run tests/navigation-progress.test.ts` and confirm it fails** because `lib/navigation.ts` does not exist.
- [ ] **Step 3: Create `lib/navigation.ts`** with the two functions above.
- [ ] **Step 4: Update `NavigationProgress.tsx`:**
  - Use `getRouteKey(pathname, searchParams.toString())` for `routeKey` and `isInternalNavigation(rawHref, window.location.href)` in the click handler.
  - Add `popstate` listener: compute `getRouteKey(window.location.pathname, window.location.search)`; if it differs from `prevRouteKeyRef.current`, call `startProgress()` so Back/Forward shows progress.
  - Add `pageshow` listener to finish/clear stale progress after bfcache restore.
  - Delay showing the visual bar by **120 ms** (start state immediately, show only if still navigating); if navigation completes before 120 ms, never show it. If it was already visible, animate to 100% and hide after 200 ms.
  - Add a visually hidden `<span role="status" aria-live="polite" className="sr-only">` containing `fr.auth.loading` only after **400 ms** of active navigation; clear it immediately on finish. Keep the bar wrapper `aria-hidden="true"`.
  - Keep existing reduced-motion classes (`motion-reduce:transition-none`) and the safety timeout to finish abandoned navigation.
- [ ] **Step 5: Run `npx vitest run tests/navigation-progress.test.ts` and confirm it passes.**

### Task 2: Mobile “Plus” drawer keyboard/focus behavior

**Files:**
- Modify: `components/layout/AppShell.tsx`

- [ ] **Step 1:** Add refs for the “Plus” trigger button, close button, and drawer panel; add `closeMoreMenu(restoreFocus = false)` that optionally returns focus to the trigger, then sets `moreOpen` false.
- [ ] **Step 2:** When the drawer opens, move focus to its close button. Add a keydown effect while open: Escape closes with focus restored; Tab/Shift+Tab cycles within focusable elements inside the drawer panel.
- [ ] **Step 3:** Add `useEffect` closing the drawer when `pathname` changes without stealing focus. Link clicks close without focus restore; overlay click, close button, and Escape restore focus to the “Plus” button.
- [ ] **Step 4:** Add `role="dialog"`, `aria-modal="true"`, and `aria-label={fr.nav.exploreLigue}` to the drawer panel; add `aria-haspopup="dialog"` to the “Plus” button. Do not alter classes/layout.

### Task 3: Remove global smooth scrolling

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1:** Remove the `html { scroll-behavior: smooth; }` rule and its `prefers-reduced-motion` override (around lines 120–127). Keep all other styles intact: there are no in-page anchor links using smooth scroll, and CSS smooth scrolling can animate Next.js route scroll resets.

### Task 4: Skeleton parity review

**Files:**
- Modify: `app/classement/loading.tsx`
- Review: all 13 `app/**/loading.tsx` files against their `page.tsx`

- [ ] **Step 1:** Change `app/classement/loading.tsx` `TableSkeleton` to `columns={7}` to match the full `StandingsTable` (rank, team, Pts, record, G, diff, streak). Keep the home compact table skeleton at 5 columns.
- [ ] **Step 2:** Check each loading file uses matching outer spacing, section order, grid columns, and approximate card counts against its page; fix only clear structural mismatches. Keep `aria-busy="true"` on wrappers and `aria-hidden` skeletons; do not add extra live regions or change styling tokens.

### Task 5: Verification & docs

**Files:**
- Modify: `docs/CHANGELOG-SMOOTH-UX.md`
- Modify: `docs/HANDOFF.md`

- [ ] **Step 1:** Update `docs/CHANGELOG-SMOOTH-UX.md` with a “Revision 2 — Post-Audit Hardening” section listing progress lifecycle/flicker/SR status, mobile drawer focus/Escape/route close, removal of global smooth scroll, skeleton parity, and tests.
- [ ] **Step 2:** Update `docs/HANDOFF.md` navigation bullet to mention Back/Forward progress, delayed accessible status, accessible mobile drawer, and that global smooth scroll is intentionally not applied.
- [ ] **Step 3:** Run `npm run typecheck`, `npm test`, and `npm run build`; all must pass.
- [ ] **Step 4:** If a browser/dev server is available, verify at mobile (375 px) and desktop (1280 px), with reduced motion enabled: fast and delayed navigation, Back/Forward, keyboard Enter on nav link, no stuck/flickering bar, no visible layout jump, delayed screen-reader status behavior, and drawer Escape/focus/route-close behavior. If browser verification cannot run, state that explicitly in the final report.
