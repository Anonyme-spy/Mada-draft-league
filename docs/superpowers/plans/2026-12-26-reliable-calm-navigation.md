# Reliable & Calm Navigation Feedback Implementation Plan

**Goal:** Make route transitions, navigation feedback, focus management, and scrolling feel consistently calm, predictable, and accessible across desktop, mobile, keyboard, and Back/Forward flows—without changing the site's visual design or layout.

**Scope:** Plan only (review before implementation). Targets [components/layout/NavigationProgress.tsx](file:///mnt/extra/My%20project/Opencode/Mada%20draft%20league/components/layout/NavigationProgress.tsx), [components/layout/AppShell.tsx](file:///mnt/extra/My%20project/Opencode/Mada%20draft%20league/components/layout/AppShell.tsx), [components/ui/Skeleton.tsx](file:///mnt/extra/My%20project/Opencode/Mada%20draft%20league/components/ui/Skeleton.tsx), [app/globals.css](file:///mnt/extra/My%20project/Opencode/Mada%20draft%20league/app/globals.css), [lib/i18n/fr.ts](file:///mnt/extra/My%20project/Opencode/Mada%20draft%20league/lib/i18n/fr.ts), and verification tests.

---

## Audit Findings Driving This Plan

1. **Missed navigation triggers (`NavigationProgress.tsx`):**
   - Only listens to `click` on `document`. Does not listen to browser Back/Forward (`popstate`) or explicitly guard keyboard `keydown` (`Enter`) / non-HTTP protocols (`mailto:`, `tel:`).
2. **Mobile "Plus" drawer accessibility & cleanup (`AppShell.tsx`):**
   - Missing `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, initial focus placement, `Tab`/`Shift+Tab` focus trapping, `Escape` key closing, focus restoration to the `"Plus"` trigger button, `inert` background isolation, and automatic close on route change (`pathname` / `searchParams`) or resize above `lg`.
3. **Flashes on fast routes & silence/chatter balance (`NavigationProgress.tsx`, `Skeleton.tsx`):**
   - `startProgress()` immediately sets `visible = true` and `progress = 20`, flashing the yellow bar even on sub-120ms cached transitions.
   - `loading.tsx` skeletons paint immediately at `opacity: 1` on frame 0, flashing briefly before fast Server Component responses settle.
   - `loading.tsx` uses `aria-busy="true"` with no polite live announcement for slow waits, whereas naive live updates on a ticking bar would spam screen readers.
4. **Global smooth scrolling breaks route/Back-Forward continuity (`app/globals.css`):**
   - `html { scroll-behavior: smooth; }` applies globally, causing Next.js scroll-to-top route transitions and browser Back/Forward scroll restoration to slide visibly instead of snapping cleanly to the restored scroll position.

---

## Phase 1 — Pure Navigation Classification & Multi-Input Progress (`NavigationProgress`)

### Files
- Create: `lib/navigation/progress.ts`
- Modify: `components/layout/NavigationProgress.tsx`, `lib/i18n/fr.ts`
- Test: `tests/navigation-progress.test.ts`

### Plan
1. Extract pure URL/anchor inspection into `lib/navigation/progress.ts`:
   - `shouldStartProgressForAnchor(anchor, currentHref)`:
     - Ignore non-left clicks (`button !== 0`), modifier keys (`metaKey`, `ctrlKey`, `shiftKey`, `altKey`), `defaultPrevented`.
     - Ignore `target` other than `""` / `"_self"`, `[download]`, empty `href`, `#...` hash-only hrefs, non-`http:`/`https:` protocols (`mailto:`, `tel:`, `javascript:`).
     - Ignore cross-origin URLs.
     - Ignore same-document URLs (`url.pathname === current.pathname && url.search === current.search`, whether or not `url.hash` differs).
2. Handle additional navigation triggers in `NavigationProgress.tsx`:
   - **Browser Back/Forward:** Listen to `window.addEventListener("popstate", ...)`. Compare incoming URL with the last known URL (ignore pure hash changes). Start progress only after the show-delay threshold so instant Router-Cache Back/Forward restores never flash.
   - **Keyboard-activated links:** Keep native `click` handling (which browsers fire on `Enter` on `<a>`) and guard `keydown` (`Enter` on focused `a[href]` with no `defaultPrevented` or modifiers), deduplicating consecutive start calls within the same tick so pressing `Enter` never double-starts or leaves timers orphaned.
   - **Programmatic navigation hook (optional):** Support a custom window event (e.g. `mdg:navigation-start`) if any future imperative `router.push` triggers navigation outside `<Link>`.
   - **Clean abort/safety:** Complete or cancel cleanly if `routeKey` updates, on `safetyTimer` (e.g. `12s`), or when `visibilitychange` restores a stalled tab.

---

## Phase 2 — Anti-Flash Timing, Calm Long Waits & Reduced-Motion Safety

### Files
- Modify: `components/layout/NavigationProgress.tsx`, `components/ui/Skeleton.tsx`, `app/globals.css`, `lib/i18n/fr.ts`

### Plan
1. **Prevent progress bar flash on fast routes (`NavigationProgress.tsx`):**
   - Do **not** set `visible = true` synchronously inside `startProgress()`.
   - Wait `SHOW_DELAY_MS` (`140ms`) before revealing the bar at `20%`. If `routeKey` settles before `140ms`, cancel the timer — **zero flash**.
   - Once shown, enforce `MIN_VISIBLE_MS` (`180ms`) before fading out after reaching `100%`, so the bar completes calmly rather than clipping after 1–2 frames.
2. **Prevent skeleton flash on fast routes (`Skeleton.tsx` + `app/globals.css`):**
   - Keep `loading.tsx` immediate in layout dimensions (preserving zero CLS), and add a CSS reveal class (`.skeleton-delay`) applied to `loading.tsx` wrappers or `Skeleton` primitives:
     - Holds `opacity: 0` for the first `140ms`, then fades to `opacity: 1` over `120ms`. Fast navigations (`< 140ms`) finish before skeletons ever appear visually.
   - Under `@media (prefers-reduced-motion: reduce)`: disable pulse (`motion-reduce:animate-none` already present), keep delayed reveal instant after `140ms` (`transition: none`, no fade/pulse motion).
3. **Understandable long waits without Screen Reader spam:**
   - Keep the visual progress bar `aria-hidden="true"` and skeleton blocks `aria-hidden="true"` so `180ms` width ticks never trigger repeated SR announcements.
   - Add **one persistent** `sr-only` polite live region (`role="status"` / `aria-live="polite"` / `aria-atomic="true"`) inside `NavigationProgress` (never unmounted between routes):
     - Set text to `fr.nav.loadingPage` (`"Chargement de la page…"`) **only once** if navigation is still in flight after `800ms`.
     - Clear text silently (`""`) on finish — no `"100%"` or repeat chatter.
   - Add a calm, unobtrusive slow-load status pill/notice if navigation exceeds `3500ms` (using existing `surface-card` / `outline-subtle` tokens, anchored cleanly without shifting page layout), disappearing on finish.

---

## Phase 3 — Mobile "Plus" Drawer Focus, Closing & Scroll Continuity

### Files
- Modify: `components/layout/AppShell.tsx`, `app/globals.css`, `app/pronostics/page.tsx` (verify anchor clearance), `app/loading.tsx` (check scoreboard height parity)

### Plan
1. **Harden Mobile "Plus" drawer (`AppShell.tsx`):**
   - Add `moreButtonRef` on the `"Plus"` button, `closeButtonRef` on the drawer close button, and `drawerRef` on the dialog container.
   - Use `usePathname()` + `useSearchParams()` effect (inside existing `<Suspense>` or small child watcher) so `setMoreOpen(false)` runs on *any* route change (including Back/Forward), and close if viewport grows to `lg` (`1024px+`).
   - Add `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to `"Explorer la ligue"`.
   - On open: move focus to the drawer's close button (or first focusable item), apply `inert` to main page landmarks (`header`, `main`, `footer`, mobile bottom bar) while open, trap `Tab` / `Shift+Tab` inside the drawer, and close on `Escape`.
   - On close: remove `inert` and restore focus to `moreButtonRef.current` (only when closed via `Escape`, backdrop click, or close button — not stealing focus during route navigation).
2. **Fix global smooth scroll interference (`app/globals.css` & `AppShell.tsx` / anchor helper):**
   - Remove blanket `html { scroll-behavior: smooth; }` from `app/globals.css` so Next.js route `scrollTo(0, 0)` and browser Back/Forward scroll restoration happen cleanly and instantly without sliding.
   - For genuine in-page `#anchor` links (such as `#week-N` on `/pronostics`), apply smooth scrolling **only** when the click is an in-page hash link on the current page AND `prefers-reduced-motion` is `no-preference` (via a small click handler in `NavigationProgress` / `AppShell` calling `targetEl.scrollIntoView({ behavior: "smooth" })` after `focus`/`history.replaceState` or letting CSS `html[data-smooth-anchor="true"]` scope it transiently, while keeping `#week-N` `scroll-mt-20` = `80px` above the `64px` sticky header).
3. **Scroll & Fixed-Nav Clearance Audit:**
   - Verify sticky top `<header>` (`64px` height) vs `.scroll-mt-20` (`80px`) on all anchor targets and focused elements (`scroll-padding-top: 5rem; scroll-padding-bottom: 5rem;` on `html` at `< 1024px`, `scroll-padding-bottom: 1.5rem` at `>= 1024px` so keyboard `Tab` scrolling never tucks focused controls behind the sticky header or fixed bottom tab bar).
   - Verify `app/loading.tsx` scoreboard skeleton dimensions match `components/league/Scoreboard.tsx` to eliminate vertical jump when `/` settles.

---

## Phase 4 — Automated & Real-Browser Verification Plan

1. **Automated Unit Tests (`npm test`):**
   - Add `tests/navigation-progress.test.ts` testing `shouldStartProgressForAnchor`:
     - Ignores external URLs, `_blank`, `download`, `mailto:`, `#section`, identical `pathname+search`, modified clicks.
     - Accepts internal links (`/classement`, `/matchs?week=2`), `Enter` activation, and `popstate` transitions across routes/queries.
   - Test delayed reveal (`140ms`), cancellation before `140ms` (no flash), minimum visible duration, single `800ms` SR announcement, and `12s` safety timeout using Vitest fake timers.
2. **Build & Type Verification:**
   - Run `npm run typecheck`, `npm test`, and `npm run build` against the production build (`npm run start`).
3. **Real Browser Flow Matrix (Desktop `1280×800` & Mobile `390×844`):**
   - **Fast vs Delayed Navigation:** Test cached `<Link>` switches vs throttled (`Slow 3G` / delayed RSC) navigation; confirm zero skeleton/bar flash on cached routes and smooth skeleton + bar on slow routes.
   - **Browser Back/Forward:** Navigate `/ -> /classement -> /coachs/anonymespy -> /matchs?week=1`, scroll down, navigate away, press Back/Forward; confirm exact scroll restoration without vertical slide, no stuck progress bar, and `"Plus"` drawer stays closed.
   - **In-Page Anchors & Tab Focus:** On `/pronostics`, activate `#week-3` and `Tab` through bottom-most elements on mobile `390×844`; verify target clears the `64px` top header and bottom elements clear the `64px` fixed bottom bar (`scroll-padding-*`).
   - **Keyboard & Mobile Drawer:** On `390×844`, activate `"Plus"` via `Enter`, verify focus enters dialog, `Tab` wraps inside dialog, `Escape` closes and returns focus to `"Plus"`, and navigating from inside the drawer closes it cleanly.
   - **Reduced Motion:** Enable `prefers-reduced-motion: reduce`; verify no pulse animation, instant anchor scroll, no scale transform, and clean `100%` progress completion.
