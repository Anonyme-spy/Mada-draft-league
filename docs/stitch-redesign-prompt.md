# MDG Draft League — Google Stitch redesign prompt

Paste the **Master prompt** into a fresh Stitch project (do not reuse the existing design or its indigo/violet palette). Then use the follow-up prompts at the end to finish the remaining screens, since Stitch follows the official guidance best when you iterate screen by screen.

---

## Master prompt (copy-paste)

```text
You are designing a complete, ground-up website for MDG Draft League, the official platform of a French-language competitive Pokémon draft league in Madagascar (14 coaches, Saison 3). Visitors are league coaches and fans, plus league admins. Coaches follow standings and fixtures, set weekly predictions, follow the live draft, manage their roster and profile; admins run the league. Every visible string must be in natural French (fr-FR), with real league vocabulary: Accueil, Classement, Matchs, Coachs, Pronostics, Draft, Pokémon, Transactions, Règles, Compte, Admin, Connexion, Inscription, Journée, Effectif, Free Agency, Coach, Équipe.

Vibe adjectives: nocturnal, precise, electric, sports-editorial. Think late-night draft war room meets stadium broadcast score graphics and a scouting dossier. Not a generic SaaS dashboard, not a startup landing page.

DESIGN DIRECTION — "Nuit de draft"
Ground every choice in the subject's world: a live sports draft board with pick slots, broadcast score strips, scouting reports, and Pokémon type-matchup charts. The one signature detail to spend boldness on is the "bandeau de table de marque": a slim horizontal scoreboard strip under the header showing the next match with countdown, or the live draft pick clock with oversized condensed numerals. Everything else stays quiet, dense, and legible. Use a custom broadcast-style wordmark for "MDG Draft League" (condensed type + subtle pick-slot motif) — no sparkle, bolt, lightning, or generic shield logo.

THEMES — two themes, dark default
Design the dark theme ("Nuit") as the primary identity and a matching light theme ("Jour") with identical layout, components and token roles. Include a theme toggle in the header with text/icon and a clear active state; default to Nuit. Both themes must meet WCAG AA (body text 4.5:1, large text and UI/focus 3:1).

Nuit (dark, default):
- ground #0C1513, surface #13201C, surface-raised #1B2B25, border #2A3B34
- ink #F2EFE4, ink-muted #A8B4AD
- signal #FFB020 (single job: what demands immediate action or attention — primary buttons, live draft clock, unlock countdown), signal-ink #1A1405
- win #4CC38A, loss #F26D6D, draw #B9B3A5, focus #FFD166

Jour (light):
- ground #F2F4EF, surface #FAFBF8, surface-raised #E7ECE6, border #C9D2CA
- ink #0E1B17, ink-muted #4C5D55
- signal #A45A00, signal-ink #FFF8E7
- win #1E7A52, loss #B23333, draw #5B5648, focus #0B57D0

Pokémon type colors are functional data chips only (Feu, Eau, Plante, Électrik, Glace, Combat, Poison, Sol, Vol, Psy, Insecte, Roche, Spectre, Dragon, Ténèbres, Acier, Fée, Normal), with text contrast AA on each chip and a French text label. Never use type colors as decorative washes or gradients. Status (win/loss/live/locked) always uses a text label plus shape or icon, never color alone.

TYPOGRAPHY
- Display, headings, scores, draft clock: Barlow Condensed (600/700, slightly tightened; uppercase allowed on score readouts and section markers).
- Body and UI: Barlow (400/500/600).
- IBM Plex Mono only for true numeric readouts (pick clock, scores, points, draft pick numbers), never for labels or eyebrows.
- Type scale: 12, 13, 15, 17, 22, 28, 40, 64 px. Body 15/1.5, table text 14, secondary 13, h2 22, h1 28, page hero 40, scoreboard numeral 64. Maximum three weights per family.
- Do not use Inter, Roboto, Poppins, Montserrat, or default system fonts.

SPACING, SHAPE, DEPTH
- Spacing scale only: 4, 8, 12, 16, 24, 32, 48, 64 px.
- Radii by role: inputs and buttons 8px, cards/panels 10px, chips/badges 4px (not default full pills), scoreboard strip 0px, avatars circular. No rounded-2xl on everything.
- 1px low-contrast borders; elevation from tone steps and borders, not heavy shadows. Only floating menus, dialogs and toasts get one subtle shadow. No glassmorphism or backdrop blur.
- Content max-width 1240px, 12-column grid, 16px page padding on mobile and 32px on desktop. Dense data tables are welcome; do not force cards where a table reads better.

LAYOUT AND NAVIGATION
- Sticky top header with the "MDG Draft League" wordmark, primary nav: Accueil, Classement, Matchs, Coachs, Pronostics, Draft, Pokémon, Transactions, Règles; a "Plus" overflow for secondary links on smaller screens. On the right: theme toggle (Nuit/Jour), account menu (Compte, Admin when admin, Se connecter / Créer un compte), and "Rejoindre le Discord".
- Desktop: horizontal top navigation with a clear active underline/marker. Mobile (<768px): compact top bar plus a bottom navigation or accessible menu; every target at least 44px.
- Active page is unmistakable without relying on color alone.
- Do not open the Accueil with a centered marketing hero. Open with league state: the "bandeau de table de marque" score strip, then a two-column layout with Classement snapshot and Derniers résultats.

SCREENS TO DESIGN (French labels)
1. Accueil (/): "Bandeau de table de marque" with next match countdown or live draft clock; "Prochain rendez-vous"; mini classement top 5; "Derniers résultats"; draft status card; Pronostics call-to-action; community/Discord link; announcements. Include a no-match empty state.
2. Classement (/classement): standings table with Rang, Coach, Équipe, V, D, N, Points, Diff., Série. Top places marked by a rank numeral and thin accent rule (no gold/silver/bronze medal clichés); legend for tiebreakers; current coach row highlighted; horizontal scroll on mobile.
3. Matchs (/matchs): fixtures grouped by Journée with French dates, home/away coaches and teams, score, status (À venir, En direct, Terminé, Reporté), journée filter. Include match detail (/matchs/[week]/[id]) with a scoreboard header, both rosters, timeline and prediction result.
4. Coachs (/coachs): directory of 14 coach cards with monogram/avatar, coach name, team, record and roster link. Coach profile (/coachs/[slug]) with header, roster grouped by tier, statistics and recent form.
5. Pronostics (/pronostics): matchweek selector; per-match prediction rows with two large tap options (team monograms + coach names); "Verrouiller mes pronostics" primary action; lock countdown; personal score summary. States: open, selected, locked, correct, incorrect, pending. Selection uses border + check + weight, not color alone.
6. Draft (/draft): the hero screen. Pick clock with oversized numerals, "Au tour de : [Coach] — [Équipe]", pick number / total; draft board grid of all teams' picks by round; available Pokémon pool with search and filters (type, tier/points); pick history; live, upcoming and completed states; admin controls when admin. Mobile prioritizes clock, current pick and pool list; the board uses horizontal scroll or per-team tabs.
7. Pokémon (/pokemon): searchable, filterable index (type, tier, draft status: Disponible, Drafté, Free Agent) showing sprite, French name, type chips, tier/points and coach; detail view with stat bars and matchup chips. Use sprites with a monogram fallback, not stock artwork assumptions.
8. Transactions (/transactions): Free Agency and trade feed with date, coach/team, arrivée/départ, Pokémon and status (En attente, Validée, Refusée); type filter; empty state "Aucune transaction pour le moment."
9. Règles (/regles): long-form rulebook with sticky table of contents on desktop, numbered sections, callouts for deadlines and penalties, comfortable ~70-character measure, print-friendly. Plain document layout, not a wall of cards.
10. Compte (/compte): identity block (name, email, Discord linked or not, "Lier Discord"), profile editor (display name, bio, favourite Pokémon/type, avatar/monogram choice), inline French validation errors, save/cancel states, theme preference, sign-out. Admin badge when admin.
11. Admin (/admin): dense operational dashboard with tabs (Membres et liaisons coach, Matchs et calendrier, Résultats, Contenu), tables with clear statuses and primary actions, confirmation dialogs for destructive actions, who/when audit info, explicit empty/loading/error states. It must look like an operations console, not a marketing dashboard.
12. Connexion (/connexion): focused single column max 420px with wordmark, title "Connexion", subtitle, "Continuer avec Discord", separator "ou", email and mot de passe fields, "Se connecter" primary button, link to "Créer un compte", French error alert. No stock illustration, no glass card.
13. Inscription (/inscription): Nom, Email, Mot de passe, "Créer un compte", Discord option, link to "Se connecter", password requirements and inline validation.

COMPONENTS AND STATES
- Buttons: primary (signal fill), secondary (1px border), ghost, destructive (loss color); visible focus ring on every control; disabled and loading states with text.
- Forms: labels above fields, 1px border, 2px focus ring, helper text, inline error with icon and text; never use placeholder as label; 44px control height on touch.
- Tables: sticky header, right-aligned monospaced numerals, row hover, selected row, scroll hint on mobile.
- Draft clock: aria-live, countdown; reduced motion disables any flipping/pulsing; never blinking.
- Every data screen needs designed empty, loading, error and long-content states with specific French messages and one clear next action. Do not use "Oups !", "Une erreur est survenue", "Something went wrong", or vague retry copy.
- Test long coach names, long team names and all 18 French type labels without breaking layout.

COPY
- Write specific French UI copy and realistic league data: coaches such as "Coach Rakoto", "Coach Rasoa", "Coach Andrianina", "Coach Fidy"; teams such as "Lémuriens de Tanà", "Requins de Toliara", "Aigles d'Antsirabe". Never use Acme, John Doe, Lorem ipsum, placeholder emails, fake testimonials, star ratings or "trusted by" rows.
- Buttons are verb + object: "Verrouiller mes pronostics", "Enregistrer le profil", "Créer un compte", "Lier Discord".
- No generic marketing slogans ("Élevez votre expérience", "Solution ultime", "Libérez votre potentiel").

ACCESSIBILITY AND MOTION
- WCAG 2.1 AA; visible focus ring on all interactive elements; full keyboard operation for nav, tabs, dialogs and prediction picker; semantic headings; "Aller au contenu" skip link; French alt text; aria-live for live scores and toasts.
- Motion is functional only (150-200ms ease-out); honor prefers-reduced-motion; no decorative pulsing except a true live indicator paired with the text "En direct"; no auto-playing carousels.

HARD ANTI-AI-SLOP RULES
Do not produce any of the following:
- Purple, indigo or blue gradients; gradient-filled text; glowing orbs, bokeh blobs, neon glow, floating 3D shapes; glassmorphism or frosted panels.
- Generic SaaS landing structure: centered hero, pill eyebrow badge, three feature cards, stat row, four-column footer, pricing rings.
- Second-order "tasteful" defaults: cream with terracotta; near-black with one acid-green accent; all-hairline zero-radius broadsheet; all-caps monospaced eyebrow labels; "·" meta strings; decorative 01/02/03 numbering; one italic serif headline word.
- Cards inside cards; shadow-lg on everything; every element given equal visual weight; icons added to every item; emoji as icons or logo; sparkle icons; stock Lucide/Material icon repetition with no system (pick one consistent outlined stroke set and stick to it).
- Default Tailwind/shadcn look, untouched default palettes, pill badges everywhere, Inter/Roboto.
- Stock avatars, random people illustrations, fake testimonials, "Sarah K.", "Trusted by 10,000+ teams".
- Fade-up animation on every section, bounce easing, count-up stats, typing headlines, auto-scrolling logos, decorative pulsing dots, motion that ignores reduced-motion.
- Pure black #000 ground, pure white #FFF ground, muted text below WCAG AA, color-only status.
- Do not preserve, reference or "modernize" the existing indigo/violet design. Start fresh as a greenfield redesign.

Deliver the dark "Nuit" theme first for desktop (1440px): Accueil, Classement, Matchs, Pronostics, Draft, Connexion, Compte. Establish the shared header, buttons, form fields, tables, chips and the scoreboard strip as reusable components, then generate the remaining screens and the light "Jour" theme from the exact same tokens and components.
```

---

## Follow-up prompts (to finish without drift)

Use these one at a time on the same Stitch project after the master prompt. Official Stitch guidance recommends one focused change or screen per prompt; preserving the same tokens and components is what stops design-system drift.

```text
Using the exact same tokens, header, components and scoreboard strip already established, generate the dark "Nuit" desktop screen "Draft" (/draft): pick clock with oversized condensed numerals, "Au tour de : [Coach] — [Équipe]", pick number/total, teams' draft board by round, searchable/filterable available Pokémon pool with type chips and tier, pick history, and live/upcoming/completed states. Keep the scoreboard strip as the only loud element.
```

```text
Using the exact same design system, generate the dark "Nuit" desktop screens "Coachs" (/coachs), "Pokémon" (/pokemon), "Transactions" (/transactions) and "Règles" (/regles). Coachs is a directory of 14 coach cards plus a coach detail profile with roster and stats. Pokémon is a searchable filtered table with type chips and a detail view. Transactions is a status feed with filters and an empty state. Règles is a readable long-form rulebook with sticky table of contents. French copy, realistic league data, no cards-in-cards, no decoration that does not help.
```

```text
Using the exact same design system, generate the remaining screens: "Admin" (/admin) as a dense operations console with tabs and tables; "Inscription" (/inscription) matching "Connexion"; match detail (/matchs/[week]/[id]) with scoreboard header, rosters, timeline and prediction result; and all empty, loading, error and long-content states with specific French messages.
```

```text
Now produce the light "Jour" theme for every screen using the exact same layout, components and token roles: ground #F2F4EF, surface #FAFBF8, surface-raised #E7ECE6, border #C9D2CA, ink #0E1B17, ink-muted #4C5D55, signal #A45A00, signal-ink #FFF8E7, win #1E7A52, loss #B23333, draw #5B5648, focus #0B57D0. Keep AA contrast everywhere and preserve the dark-default identity of the design. Then produce the mobile (390px) layouts for both themes: compact header, bottom nav or accessible menu, 44px targets, Draft mobile prioritizing clock/current pick/pool, tables scrollable with cues.
```
