# Pronostics Screen Design

## Intent and audience
Help French-speaking league participants find the match they can predict without scrolling past standings first.

## Goals and proof
- Put the match schedule before the prediction leaderboard.
- Put `data.currentWeek` first in the week navigation and schedule.
- Within each week, show scheduled (unfinished) matches before played matches.
- Make the current-week section easy to recognize while preserving the existing visual system.

## Approaches
- **Sort only the week links:** small, but the match cards can still appear in the old order. Rejected.
- **Sort with page-local comparators:** avoids a helper, but the ordering rule is harder to test without exercising the whole server page. Rejected.
- **Chosen — a pure ordering helper plus a small page reordering:** one tested helper sorts a copy of the matches; the page uses that order for week navigation and match cards, moves the schedule ahead of the leaderboard, and labels the current week. This keeps the server page and current styles.

## Scope and constraints
- Scope is `/pronostics` and the match-ordering helper/tests only.
- A match is unfinished when `status === "scheduled"`, even if its prediction state is locked by kickoff.
- Sort precedence: current week first; other weeks ascending; within a week, scheduled before played; keep original order for ties.
- Keep all copy in French. Keep existing prediction rules, auth, data fetching, and leaderboard calculations unchanged.
- No new dependencies, client state, database changes, or visual-system replacement.

## States and layout
Keep the current header and count badges. Put the week links and match sections directly after the header, then show the unchanged leaderboard. Label the current week in its section heading. Keep `app/pronostics/loading.tsx` in the same schedule-before-leaderboard order. If current week has no valid matches, show the available weeks in ascending order; if there are no valid matches, keep the existing empty state.
