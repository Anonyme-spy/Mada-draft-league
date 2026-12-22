# Code Review — `eea76b3`

**Change:** `feat(ui): add depth, glow and motion`  
**Reviewed:** 2026-12-22  
**Scope:** `app/globals.css`, `components/league/Scoreboard.tsx`

## What this change does:

Adds stadium-style background light, card shadows and hover movement, animated scoreboard sweep and entrance effects, and a scoreboard CSS class. It affects shared card and table styles across the app, not only the home scoreboard.

## Findings

1. **Reduced-motion mode still moves cards on press** (`app/globals.css:L158`, `app/globals.css:L192-L194`)
   - **What this is:** Cards with `prefers-reduced-motion: reduce` remove hover lift, but their `:active` rule still applies `translate: 0 -1px` and `scale: 0.99`.
   - **Problem:** Pressing a card with reduced motion still changes its position and size. This conflicts with the motion-safety rule in `docs/stitch-DESIGN.md:L217` and `docs/stitch-DESIGN.md:L227`.
   - **Fix:** In the reduced-motion media block, set `.card-interactive:active { translate: none; scale: 1; }` and keep the existing hover fix. Better, place hover, press, and child motion rules inside `prefers-reduced-motion: no-preference`.
   - **If we skip it:** Users who request reduced motion can still receive spatial movement while activating cards.

2. **Hover motion can affect every rounded badge inside a card** (`app/globals.css:L189-L190`)
   - **What this is:** `.card-interactive:hover .rounded-full` scales and rotates every descendant carrying `rounded-full`.
   - **Problem:** This selector includes status badges and type chips as well as avatars. Cards used on `/coachs`, `/pokemon`, and home status cards can therefore rotate unrelated small labels.
   - **Fix:** Give the avatar or intended decorative element a specific class and target that class, or remove badge/chip movement and keep the card shadow only.
   - **If we skip it:** Decorative badges may wobble when their card is hovered, making dense screens less calm and predictable.

3. **The shared motion and focus behavior has no visual regression test** (`app/globals.css`, `components/league/Scoreboard.tsx`)
   - **What this is:** The change adds shared animation and hover rules but the repository has no test that checks reduced-motion behavior, keyboard focus motion, or scoreboard class coverage.
   - **Problem:** A future selector change can break keyboard accessibility or reintroduce motion in reduced-motion mode without any test failing.
   - **Fix:** Add one small browser or DOM/CSS test that verifies the reduced-motion media block removes `.card-interactive` spatial movement and that `.scoreboard` is applied to the home Scoreboard.
   - **If we skip it:** Accessibility and visual regressions can pass the existing unit suite unnoticed.

**Verdict: fix 1 and 2 first.**

**Lean:** No code deletion suggested. The 61 lines are small for the visual scope, but selector 2 should be narrowed rather than expanded.

**Not checked:** Live browser screenshots and a running production deployment. Review was static; no code or runtime tests were changed.
