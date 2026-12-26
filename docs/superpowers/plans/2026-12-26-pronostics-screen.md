# Pronostics Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the predictions screen easier to use by showing the current week first, unfinished matches before played matches in each week, and the schedule before the leaderboard.

**Architecture:** Keep `/pronostics` as a server page. Add one pure sorting helper in the existing league predictions module, test it with Vitest, then use its result for week navigation and match sections. Preserve the existing visual tokens and French copy.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-26-pronostics-screen-design.md`

## Global Constraints

- A match is unfinished when `status === "scheduled"`, even if its prediction state is locked by kickoff.
- Sort precedence: current week first; other weeks ascending; within each week, scheduled before played; preserve original order for ties.
- Keep all copy in French and preserve the existing visual system.
- Do not change prediction rules, auth, data fetching, or leaderboard calculations.
- Add no dependencies, client state, or database changes.
- Preserve all pre-existing worktree changes. Do not stage or commit files; the user requested implementation and review, not a commit.

## Review Focus

- Current week is first when it exists among valid matches; when absent, remaining weeks stay ascending.
- Scheduled matches precede played matches only within their week; a scheduled match whose kickoff passed is still unfinished for ordering.
- Equal-priority matches retain source order, and sorting does not mutate the input.
- Empty valid-match input preserves the existing empty state and does not create a phantom current-week section.
- The schedule appears before the leaderboard in DOM/focus order, including at narrow widths and while the page is loading.

---

### Task 1: Deterministic match ordering

**Files:**
- Modify: `lib/league/predictions.ts`
- Test: `tests/predictions.test.ts`

**Interfaces:**
- Produces: `sortPredictionMatches(matches: Match[], currentWeek: number): Match[]`.
- Returns a new array sorted by the exact precedence in Global Constraints. Do not mutate `matches`.

- [x] **Step 1: Write failing tests** for: current week first and other weeks ascending; scheduled before played within a week; stable order for ties; empty input; input unchanged.
- [x] **Step 2: Run `npm test -- tests/predictions.test.ts`** and confirm the new ordering tests fail because the helper is not implemented.
- [x] **Step 3: Implement `sortPredictionMatches` in `lib/league/predictions.ts`** with a comparator and a copied array.
- [x] **Step 4: Run `npm test -- tests/predictions.test.ts`** and confirm all tests in that file pass.

### Task 2: Make the schedule the primary task

**Files:**
- Modify: `app/pronostics/page.tsx`
- Modify: `app/pronostics/loading.tsx`
- Modify: `lib/i18n/fr.ts`

**Interfaces:**
- Consumes: `sortPredictionMatches(matches, currentWeek)` from Task 1.
- Uses `data.currentWeek` as the current-week value.

- [x] **Step 1: Use the helper for the valid match list and derive the week navigation and each week’s cards from that ordered list.** Keep leaderboard input and calculations unchanged.
- [x] **Step 2: Move the week navigation, empty state, and match sections above the existing leaderboard section.** Add a French current-week label to the current week heading without changing card behavior.
- [x] **Step 3: Reorder `app/pronostics/loading.tsx` to show week pills and match skeletons before the leaderboard skeleton, matching the loaded page.
- [x] **Step 4: Run `npm run typecheck` and `npm test`.**
- [x] **Step 5: Start the app and inspect `/pronostics` at desktop and mobile widths.** Confirm current week is first, scheduled cards precede played cards within each section, the schedule precedes the leaderboard, the loading skeleton matches that order, and the existing in-progress `NavigationLink` import still works.

## Integration check

- [x] Run `npm run build` after both tasks.
- [x] Review only this plan’s changes against the existing dirty worktree; do not stage or commit unrelated files.
