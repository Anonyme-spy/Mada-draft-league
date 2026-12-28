# Smooth Navigation & Skeleton Loading

Date: 2026-12-26  
Branch: `preview`

## Summary

Eliminated perceived page-transition lag across all App Router routes without altering existing visual design, colors, typography, or layouts.

## Changes

### 1. Reusable Skeleton Primitives (`components/ui/Skeleton.tsx`)
- Added `Skeleton` (`animate-pulse motion-reduce:animate-none rounded-lg bg-surface-elevated/80`), `PageHeaderSkeleton`, `TableSkeleton`, `MatchGridSkeleton`, and `CardGridSkeleton` using existing Tailwind theme tokens (`bg-surface-card`, `bg-surface-elevated`, `border-outline-subtle`, `motion-reduce:animate-none`).

### 2. Route-Level `loading.tsx` Skeletons
Added layout-matched `loading.tsx` boundaries for all 13 routes so Next.js streams the shell and matching skeleton immediately on navigation:
- `app/loading.tsx` (Home: scoreboard, draft/predictions cards, matches grid, top-5 standings + transactions, announcements)
- `app/classement/loading.tsx`
- `app/matchs/loading.tsx`
- `app/matchs/[week]/[id]/loading.tsx`
- `app/coachs/loading.tsx`
- `app/coachs/[slug]/loading.tsx`
- `app/pokemon/loading.tsx`
- `app/draft/loading.tsx`
- `app/transactions/loading.tsx`
- `app/pronostics/loading.tsx`
- `app/compte/loading.tsx`
- `app/admin/loading.tsx`
- `app/regles/loading.tsx`

### 3. Top Navigation Progress & Tactile Polish
- **`components/layout/NavigationProgress.tsx`**: Fixed `2px` (`h-0.5`) top bar in `bg-primary` that starts immediately on same-origin internal `<a>` clicks (ignoring modified clicks, new tabs, downloads, hash-only/same-URL links), trickles smoothly, and completes cleanly on `usePathname()` / `useSearchParams()` changes inside `<Suspense fallback={null}>` with `motion-reduce:transition-none`.
- **`components/layout/AppShell.tsx`**: Mounted `<NavigationProgress />` inside `<Suspense fallback={null}>` and added `active:scale-[0.98] motion-reduce:active:scale-100` press feedback to mobile navigation links.
- **`app/globals.css`**: Global smooth scroll was briefly enabled here, then removed in Revision 2 below (it animated Next.js route scroll resets).

## Revision 2 — Post-Audit Hardening

- **Progress lifecycle, flicker & screen-reader status** (`lib/navigation.ts`, `components/layout/NavigationProgress.tsx`):
  - Added `getRouteKey` and `isInternalNavigation` helpers with unit coverage (`tests/navigation-progress.test.ts`).
  - Back/Forward (`popstate`) starts progress on route changes; hash-only popstate does not strand the bar. `pageshow` clears stale progress after bfcache restore.
  - Visual bar appears only after 120 ms of active navigation, so fast transitions never flash it; an already-visible bar animates to 100% and hides after 200 ms. A 12 s safety timeout still finishes abandoned navigations.
  - A visually hidden `role="status" aria-live="polite"` region announces `fr.auth.loading` only after 400 ms of active navigation, once, and clears immediately on finish. The bar wrapper stays `aria-hidden="true"`.
- **Accessible mobile "Plus" drawer** (`components/layout/AppShell.tsx`):
  - `role="dialog"`, `aria-modal="true"`, `aria-label={fr.nav.exploreLigue}` on the panel and `aria-haspopup="dialog"` on the trigger.
  - Focus moves to the close button on open; Tab/Shift+Tab is trapped inside the panel; Escape, close button, and overlay click restore focus to "Plus". Link clicks and route changes close the drawer without stealing focus.
- **Removed global smooth scrolling** (`app/globals.css`): dropped `html { scroll-behavior: smooth; }` and its reduced-motion override so Next.js route scroll restoration stays instant.
- **Skeleton parity**: `app/classement/loading.tsx` now uses 7 columns to match `StandingsTable` (home compact table stays at 5); reviewed all 13 `loading.tsx` boundaries against their pages with no other structural mismatches.
- **Tests**: added `tests/navigation-progress.test.ts` (6 cases for route-key normalization and internal navigation filtering).

## Revision 3 — Navigation Audit Fixes

- **Accepted-navigation progress** (`components/layout/NavigationLink.tsx`, `lib/navigation-progress.ts`, `components/layout/NavigationProgress.tsx`): all in-app `next/link` consumers now use `NavigationLink`, which starts progress via `Link.onNavigate` only when Next accepts client-side same-origin navigation (canceled clicks never flash or announce loading); Back/Forward (`popstate`) and bfcache cleanup are unchanged.
- **Progress timer coverage** (`tests/navigation-progress.test.ts`): added fake-timer controller tests for the 120 ms visual delay, 400 ms live announcement, 200 ms hide delay, 12 s safety timeout, duplicate `finish()` during fade-out, and `dispose()` cleanup.
- **Inert mobile drawer** (`components/layout/AppShell.tsx`): `header`, `main`, `footer`, and the bottom `<nav>` are `inert` while the "Plus" drawer is open; explicit close restores focus to "Plus" after `inert` is removed, while route changes do not steal focus.
- **Admin skeleton parity** (`app/admin/loading.tsx`): 7 generic section placeholders to match the 7 sections in `app/admin/page.tsx` (corrects Revision 2's "no other structural mismatches" note).

## Verification

- `npm run typecheck` — 0 errors
- `npm test` — 17 files, 112/112 passing
- `npm run build` — 0 errors (2 pre-existing unrelated warnings: missing `metadataBase` and a Turbopack tracing warning for dynamic `fs.readFileSync` in `lib/sheet/xlsx-fixture.ts`)
