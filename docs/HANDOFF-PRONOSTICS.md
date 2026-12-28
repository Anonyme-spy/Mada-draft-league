# Pronostics Screen Handoff

Date: 2026-12-28  
Branch: `preview`  
Remote: `origin/preview` at `17e1f3c`

## Status

Complete and deployed. The `/pronostics` schedule now appears before the leaderboard, the current week comes first, and unfinished matches appear before played matches within each week.

Two commits are on `preview`:

- `e483a18` — `feat(pronostics): prioritize current matches`
- `17e1f3c` — `fix(build): include pronostics runtime dependencies`

Latest verified preview deployment:

- URL: `https://mdg-draft-league-git-preview-anonyme-spys-projects.vercel.app`
- Deployment: `https://mdg-draft-league-3zie0dtyx-anonyme-spys-projects.vercel.app`
- Status: **Ready** (`dpl_4T4RxgySBzbJaiUum3LoGYgU35vj`)

## What Changed

### Ordering helper

- `lib/league/predictions.ts`: added `sortPredictionMatches(matches, currentWeek)`, returning a new array sorted by:
  1. current week first
  2. remaining weeks ascending
  3. within each week, `status === "scheduled"` before played matches
  4. original order preserved for ties
- A match with `status === "scheduled"` stays unfinished for ordering even when kickoff has passed and its prediction state is locked.
- `tests/predictions.test.ts`: added 6 ordering tests covering week priority, absent current week, within-week status ordering, stable ties, empty input, and non-mutation.

### `/pronostics` screen

- `app/pronostics/page.tsx`:
  - derives week navigation and match sections from `sortPredictionMatches(validMatches, data.currentWeek)`
  - moves week navigation, empty state, and match sections above the unchanged `Classement pronos` leaderboard
  - adds an `En cours` pill on the current week heading
  - preserves leaderboard calculations, auth, data fetching, and prediction-card behavior
- `app/pronostics/loading.tsx`: loading skeleton now shows week pills and match skeletons before the leaderboard skeleton.
- `lib/i18n/fr.ts`: added `currentWeekLabel: "En cours"`.

### Vercel build repair

The first push failed because two imported files were untracked locally and absent from `e483a18`:

- `app/pronostics/loading.tsx` imported `@/components/ui/Skeleton`
- `app/pronostics/page.tsx` imported `@/components/layout/NavigationLink`

Commit `17e1f3c` added the missing runtime dependency chain:

- `components/ui/Skeleton.tsx`
- `components/layout/NavigationLink.tsx`
- `lib/navigation.ts`
- `lib/navigation-progress.ts`

## Verification

- `npm run typecheck` — passed
- `npm test` — 17 files, 118 tests passed
- `npm run build` — passed
  - Existing unrelated warnings remain: missing `metadataBase` and Turbopack dynamic filesystem tracing in `lib/sheet/xlsx-fixture.ts`
- Focused follow-up check: `tests/navigation-progress.test.ts` and `tests/predictions.test.ts` — 35 tests passed
- Browser inspection of `/pronostics` confirmed:
  - current week appears first (`Sem. 3`, then `Sem. 1`, `Sem. 2` in current live data)
  - scheduled cards precede played cards within the current week
  - schedule precedes `Classement pronos`
  - “En cours” label renders on the current week
  - no horizontal overflow at mobile width; loading skeleton order matches the page
- Vercel build logs confirmed the new preview deployment is Ready.

## Constraints and caveats

- French copy and the existing visual system were preserved.
- No changes to prediction rules, auth, data fetching, leaderboard calculations, dependencies, or database schema.
- The clickable prediction-card flow was not manually tested while signed in; its markup and behavior were left unchanged.
- The live page was inspected as a signed-out visitor.

## Worktree Warning

The local checkout still contains many unrelated modified and untracked files that were intentionally not committed with this change. Do not stage or revert them blindly.

Notably, these related files remain untracked locally and are not part of the two commits above:

- `components/layout/NavigationProgress.tsx`
- `tests/navigation-progress.test.ts`
- the other route-level `loading.tsx` files
- other navigation/smooth-UX docs and helpers

If continuing the broader navigation/skeleton work, review and commit those files separately after verifying they are intentional.

## Reference

- Spec: `docs/superpowers/specs/2026-12-26-pronostics-screen-design.md`
- Plan: `docs/superpowers/plans/2026-12-26-pronostics-screen.md`
