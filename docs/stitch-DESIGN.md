---
version: alpha
name: MDG Draft League — Nuit de draft
description: Broadcasting a late-night Pokémon draft league with the precision of a stadium scoreboard and the density of a scouting dossier.
colors:
  primary: "#FFB020"
  secondary: "#A8B4AD"
  tertiary: "#4CC38A"
  neutral: "#0C1513"
  ground: "#0C1513"
  surface: "#13201C"
  surface-raised: "#1B2B25"
  border: "#2A3B34"
  ink: "#F2EFE4"
  ink-muted: "#A8B4AD"
  signal: "#FFB020"
  signal-ink: "#1A1405"
  win: "#4CC38A"
  loss: "#F26D6D"
  draw: "#B9B3A5"
  focus: "#FFD166"
  day-ground: "#F2F4EF"
  day-surface: "#FAFBF8"
  day-surface-raised: "#E7ECE6"
  day-border: "#C9D2CA"
  day-ink: "#0E1B17"
  day-ink-muted: "#4C5D55"
  day-signal: "#A45A00"
  day-signal-ink: "#FFF8E7"
  day-win: "#1E7A52"
  day-loss: "#B23333"
  day-draw: "#5B5648"
  day-focus: "#0B57D0"
  type-feu: "#E8603C"
  type-eau: "#3F8FD8"
  type-plante: "#4FA35A"
  type-electrik: "#E5B62E"
  type-glace: "#63C1C9"
  type-combat: "#C5543C"
  type-poison: "#9C5AA8"
  type-sol: "#C99A55"
  type-vol: "#8FA3D9"
  type-psy: "#D85C93"
  type-insecte: "#8BA33B"
  type-roche: "#A8904F"
  type-spectre: "#6B5B95"
  type-dragon: "#5A63C4"
  type-tenebres: "#55505C"
  type-acier: "#8C98A6"
  type-fee: "#D685B8"
  type-normal: "#9B978C"
typography:
  display-xl:
    fontFamily: Barlow Condensed
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1
    letterSpacing: -0.02em
  display-lg:
    fontFamily: Barlow Condensed
    fontSize: 40px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -0.01em
  heading-h2:
    fontFamily: Barlow Condensed
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.15
  heading-h3:
    fontFamily: Barlow
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: Barlow
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Barlow
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  table:
    fontFamily: Barlow
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
  numeric:
    fontFamily: IBM Plex Mono
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
  numeric-xl:
    fontFamily: IBM Plex Mono
    fontSize: 64px
    fontWeight: 600
    lineHeight: 1
rounded:
  sm: 4px
  md: 8px
  lg: 10px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
components:
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-ink}"
    rounded: "{rounded.md}"
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  button-ghost:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 24px
  chip:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 4px
  scoreboard-strip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: 0px
    padding: 16px
  table:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  nav-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
---

# MDG Draft League — Nuit de draft

## Overview

Official competition platform for a French-language Pokémon draft league in Madagascar: 14 coaches, Saison 3, weekly matches, predictions, live draft, Free Agency and admin operations. The audience is French-speaking coaches, fans and league admins. Every visible string is written in natural French (fr-FR) with real league vocabulary (Accueil, Classement, Matchs, Coachs, Pronostics, Draft, Pokémon, Transactions, Règles, Compte, Admin, Connexion, Inscription, Journée, Effectif, Free Agency).

The look is a late-night draft war room crossed with stadium broadcast score graphics and a scouting dossier. Grounded in the subject: draft boards with pick slots, broadcast score strips, scouting reports and Pokémon type-matchup charts. One signature element carries the boldness: the "bandeau de table de marque", a slim horizontal scoreboard strip showing the next match countdown or the live draft clock with oversized condensed numerals. Everything else stays quiet, dense and legible. This is a deliberate greenfield redesign; do not carry over any indigo or violet palette.

Two themes share identical layout, components and token roles. Nuit is the default identity; Jour is the matching light theme selected from the header toggle. Both meet WCAG AA.

## Colors

Nuit (dark, default):
- **Ground (#0C1513)**: page background, a deep turf-night tone — never pure black.
- **Surface (#13201C) / Surface-raised (#1B2B25)**: panels, tables and inset elements.
- **Border (#2A3B34)**: 1px separators and control outlines.
- **Ink (#F2EFE4)**: body text (16.1:1 on ground); **Ink-muted (#A8B4AD)**: secondary text (8.65:1 on ground).
- **Signal (#FFB020)** with **Signal-ink (#1A1405)**: one job — what demands immediate action or attention: primary buttons, live draft clock, lock countdown (10.14:1 on ground; 10.02:1 pair with signal-ink).
- **Win (#4CC38A), Loss (#F26D6D), Draw (#B9B3A5)**: status only, always paired with a text label and shape or icon (never color alone).
- **Focus (#FFD166)**: focus ring, 2px with an offset when needed.

Jour (light):
- **Day ground (#F2F4EF)**, **day-surface (#FAFBF8)**, **day-surface-raised (#E7ECE6)**, **day-border (#C9D2CA)**, **day-ink (#0E1B17)**, **day-ink-muted (#4C5D55)**, **day-signal (#A45A00)**, **day-signal-ink (#FFF8E7)**, **day-win (#1E7A52)**, **day-loss (#B23333)**, **day-draw (#5B5648)**, **day-focus (#0B57D0)**.

Pokémon type colors (type-* tokens) are functional data chips only, with a French text label and AA-contrast text on each chip. Never use them as decorative washes or gradients. No pure black or pure white grounds; no muted text below AA.

## Typography

- **Display and headings**: Barlow Condensed 600/700, slightly tightened. Used for page titles, section headings, scores and the draft clock. Uppercase only on score readouts and section markers.
- **Body and UI**: Barlow 400/500/600 for labels, tables, inputs and navigation.
- **Numeric readouts**: IBM Plex Mono only for true numeric data (pick clock, scores, points, draft pick numbers), never for labels or eyebrow text.
- **Scale**: 12, 13, 14, 15, 17, 22, 28, 40, 64 px; body 15/1.5, table 14, secondary 13, h2 28, page hero 40, scoreboard numeral 64. Maximum three weights per family.
- Never use Inter, Roboto, Poppins, Montserrat or default system fonts.

## Layout

- Content max-width 1240px on a 12-column grid; 16px page padding on mobile, 32px on desktop. Spacing steps are limited to 4, 8, 12, 16, 24, 32, 48, 64 px.
- Sticky top header: "MDG Draft League" broadcast-style wordmark; nav Accueil, Classement, Matchs, Coachs, Pronostics, Draft, Pokémon, Transactions, Règles, with a "Plus" overflow on small screens; right side holds the Nuit/Jour theme toggle, account menu (Compte, Admin when admin, Se connecter / Créer un compte) and "Rejoindre le Discord".
- Mobile (<768px): compact top bar plus a bottom navigation or accessible menu; all touch targets at least 44px.
- Active page is unmistakable through underline/marker plus weight, not color alone.
- Accueil opens with league state, not a centered marketing hero: the scoreboard strip first, then a two-column layout with Classement snapshot and Derniers résultats.
- Dense tables are preferred over cards where data reads better; tables scroll horizontally on mobile with a cue.

## Elevation & Depth

Depth comes from tone steps and 1px low-contrast borders, not drop shadows. Only floating menus, dialogs and toasts receive one subtle shadow. No glassmorphism, frosted panels or backdrop blur. The scoreboard strip is flat, square-edged and the loudest surface on the page.

## Shapes

Radii by role: inputs and buttons 8px, cards/panels 10px, chips/badges 4px, scoreboard strip 0px, avatars circular. Never apply large rounded corners or full pills everywhere. No cards inside cards.

## Components

- **Buttons**: primary (signal fill with signal-ink text), secondary (surface fill, 1px border), ghost, destructive (loss color); visible focus ring on every control; disabled and loading states include text. Labels are French verb + object ("Verrouiller mes pronostics", "Enregistrer le profil", "Créer un compte", "Lier Discord").
- **Forms**: labels above fields, 1px border, 2px focus ring, helper text, inline error with icon and text; never placeholder as label; 44px height on touch.
- **Tables**: sticky header, right-aligned monospaced numerals, row hover, selected row. Standings columns: Rang, Coach, Équipe, V, D, N, Points, Diff., Série. Top places marked with rank numeral and thin accent rule; current coach row highlighted.
- **Status and chips**: always text label plus icon/shape; French labels (À venir, En direct, Terminé, Reporté, Disponible, Drafté, Free Agent, En attente, Validée, Refusée, Verrouillé).
- **Prediction picker**: two large tap options with team monograms and coach names; selection uses border + check + weight, not color alone; states open, selected, locked, correct, incorrect, pending.
- **Draft clock**: oversized condensed/mono numerals, aria-live countdown, "Au tour de : [Coach] — [Équipe]", pick number / total; motion-free under prefers-reduced-motion; never blinking.
- **Bandeau de table de marque**: slim flat strip under the header with next match/countdown or live pick clock; the single bold signature element.
- Every data screen must include designed empty, loading, error and long-content states with specific French messages and one clear next action. No "Oups !" or generic "Une erreur est survenue".
- Icons come from one consistent outlined stroke set; no emoji, no sparkle icons.

## Do's and Don'ts

- Do reuse the exact same header, nav, footer and tokens on every screen; establish the design system before generating screens.
- Do keep all copy in natural French with realistic league data (e.g. Coach Rakoto, Lémuriens de Tanà, Requins de Toliara, Aigles d'Antsirabe). Never use Acme, John Doe, Lorem ipsum, placeholder emails, fake testimonials or star ratings.
- Do design Nuit first as the primary identity, then produce Jour with the exact same layout and token roles; default to Nuit.
- Do keep AA contrast (4.5:1 body, 3:1 large/UI/focus), full keyboard access, visible focus and prefers-reduced-motion support.
- Don't use purple/indigo/blue gradients, gradient text, glowing orbs, bokeh, neon glow, glassmorphism or floating 3D shapes.
- Don't use generic SaaS structure: centered hero, pill eyebrow badge, three feature cards, stat rows, pricing rings, four-column footer.
- Don't use second-order defaults: cream with terracotta; near-black with one acid-green accent; all-hairline zero-radius broadsheet; all-caps monospaced eyebrows; "·" meta strings; decorative 01/02/03 numbering; one italic serif headline word.
- Don't use shadow-lg on everything, cards inside cards, equal visual weight for every element, icons on every item, default Tailwind/shadcn styling, pill badges everywhere, or stock avatars/illustrations.
- Don't use fade-up animation on every section, bounce easing, count-up stats, typing headlines, auto-scrolling logos, decorative pulsing dots, or motion that ignores reduced-motion. No pulsing except a true live indicator paired with "En direct".
- Don't preserve, reference or "modernize" the old indigo/violet design. Start fresh.
