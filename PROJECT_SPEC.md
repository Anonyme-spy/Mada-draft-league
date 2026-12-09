# MDG Draft League Website: Project Spec

This document explains what we are building, why, and how. It is written for a coding agent (and for the human developer) to use as the single source of truth. When something here conflicts with an assumption, this document wins. When something is marked **OPEN**, ask before guessing.

---

## 1. What we are building

A public website for **MDG DL**, a competitive **Pokémon draft league** run by the Pokémon community in **Madagascar** (currently **Season 3**). The goals are:

1. **Promote the league and the community.** The Pokémon scene in Madagascar is small, so the site should make the league look good and easy to follow and share.
2. **Present the league's data nicely.** Today everything lives in a Google Sheet that is hard to navigate (only tabs, no real navigation, no history).
3. **Grow over time** into an interactive community hub (predictions, tokens), but only after the simple version is live.

Guiding principle: **keep it simple first, then add features little by little.**

### Audience

- League participants (coaches) and their friends
- Local Pokémon community members, mostly **on phones** (mobile-first is mandatory)
- Primary language: **French**. Structure the code so English can be added later (e.g. `next-intl`).

### Non-goals (for now)

- No real-money anything. Tokens and bets (Phase 3) are virtual only.
- No phone numbers or SMS/calls between coaches. If coach contact is ever needed, store a Discord ID and link to Discord.
- No editing of league data from the website. The Google Sheet stays the source of truth.

---

## 2. Phases

### Phase 1: Public site (no login, no database)

All data comes from the Google Sheet.

- **Home:** league name and season, current week, upcoming matches, top 3 of the standings, latest transactions, "Join the Discord" button
- **Standings:** rank, team logo, team, coach, record, point difference, streak. **Week selector** to see the standings as they were after any past week (leaderboard history)
- **Matches:** tabs per week; match cards with both coaches, score, winner highlighted; match detail page with both teams and per-Pokémon kills/deaths when available
- **Coaches:** list, plus a profile page per coach (logo, team name, record, streak, 10 Pokémon with animated sprites, types and costs, schedule, dropped Pokémon, transactions)
- **Pokémon:** all drafted Pokémon, owner, kills/deaths, filter by type; MVP race
- **Draft recap:** draft board by round and pick order
- **Transactions:** feed of free agency moves
- **Rules / about:** rules summary, useful links, fan-project disclaimer
- **Season selector:** designed so Season 4+ and an archive can be added without a rewrite
- **Share cards:** dynamically generated Open Graph images (via `next/og`) for matches and coach profiles, so links shared on Facebook/WhatsApp/Discord look good

### Phase 2: Accounts and predictions (adds a database)

- Discord login (Auth.js with the Discord provider)
- Predictions on upcoming matches; after the result, show the percentage of voters who were right
- Coaches can be linked to a Discord ID; "Contact on Discord" button (no phone numbers)
- Minimal admin view for the organizer

### Phase 3: Tokens and community

- Virtual tokens granted at signup; bet them on matches (correct prediction doubles the stake, wrong loses it)
- User leaderboard by tokens
- Hall of Fame and season archive
- Discord webhook posting weekly results and standings

---

## 3. Tech stack and architecture

- **Framework:** Next.js (App Router), TypeScript
- **Styling:** Tailwind CSS, shadcn/ui
- **Hosting:** Vercel free plan (watch function time, bandwidth and ISR limits)
- **Data source (Phase 1):** Google Sheets API v4, read server-side only
- **Database (Phase 2+):** Neon or Supabase (free plan). It stores only users, predictions and bets. **League data stays in the sheet.**
- **Auth (Phase 2+):** Auth.js, Discord provider
- **i18n:** French first

### Data flow (Phase 1)

```
Google Sheet  ->  server-side parser  ->  typed objects  ->  pages (ISR)
```

- The sheet is edited by **one person only**, **no structural changes** (no new rows or columns). The only changes are **match results and free agency, updated once a week, on Sunday or Monday**. Fixed cell mappings are therefore acceptable.
- Pages are cached (ISR, revalidate every few hours) plus an **on-demand revalidation endpoint** (`/api/revalidate`, protected by a secret) to refresh right after the weekly update.
- **Fail-safe:** if parsing throws or returns obviously broken data (e.g. wrong number of coaches), keep serving the **last good data** and log the error. Never ship a broken page because of a bad sheet edit.
- **Validate** parsed data with a schema (e.g. zod) before using it.
- **Standings and history must be recomputed by the site from per-week match scores in the Schedule tab**, not copied from the Standings tab. The Standings tab only shows the current state. Recomputing is what makes the week-by-week leaderboard history possible.

### Environment variables

```
GOOGLE_SHEETS_API_KEY=
GOOGLE_SHEET_ID=
REVALIDATE_SECRET=
# Phase 2
DATABASE_URL=
AUTH_SECRET=
AUTH_DISCORD_ID=
AUTH_DISCORD_SECRET=
```

**OPEN:** the sheet must be shared "anyone with the link can view" (or shared with a service account) for the API to read it. Confirm the owner agrees.

---

## 4. The Google Sheet (source of truth)

The league uses a standard Smogon-style draft league spreadsheet template. A sample export is in the repo at `fixtures/MDG_DL_Saison_3_-_Official.xlsx`. **Develop and test the parser against this fixture** (convert to JSON fixtures) so development does not depend on the live API. Note that the fixture was exported **before any matches were played**, so results are empty; create synthetic test data for played matches.

League config (from the Setup tab): 14 players, 7 weeks, points budget 100, mechanic "Mega Captain", free agency limit 6, forfeit win diff +4 and loss diff -4.

### Tabs that matter

All cell references below were read from the fixture. **Verify them against the fixture before relying on them.** The layout is presentation-oriented (blocks side by side, merged cells, formulas), so cached values come from the last save.

| Tab | What it holds | Layout notes |
|---|---|---|
| **Setup** | Settings, coach list, Pokémon price list | Settings in columns F:G. Coach table starts at row 5: ID (J), Coach Name (K), Team Name (L), Logo (M, may be an `=IMAGE()` formula). Pokémon names and costs near column O:P. Cost 99 = banned |
| **Draft** | Picks per coach | Blocks of 5 columns per coach. Coach name on row 5 (E, J, O, T, Y, AD, ...). From row 6 down, per pick: cost (first column of block), dex/form id such as `0478.0011` (third column), Pokémon name such as `Mega Froslass (M)` (fourth column). The sheet is 53 columns wide, so the 14 coaches probably wrap into **more than one band of rows** (**verify**) |
| **Schedule** | Matchups and scores per week | A week header `Week N` in column C at row `5 + 12 * (N - 1)`. The 10 match rows follow (header+1 to header+10; only 7 used for 14 coaches), then a separator row. Per row: Team #1 (C), Coach #1 (I), SR (J), wins (K), +/- (L), `vs.` (M), +/- (N), wins (O), SR (P), Coach #2 (Q), Team #2 (R). At fixture time only Week 1 matchups are filled |
| **Standings** | Current standings | Header row 3, rows 5-18: Rank (C), Team (E), Coach (F), Record string like `0 - 0 (0) \| 0 - 0 (+/-0)` (G), Results (H), Streak (R). **OPEN:** the exact meaning of the two halves of the record string. Recompute from Schedule instead of parsing it |
| **Transactions** | Free agency and trades | Header row 3, data from row 5: `#`, week (D), event type (E), Coach #1 (F), Pokémon #1 (G), Pokémon #2 (J, even though its header is in I; merged cells), Coach #2 (K), notes (L), free agency remaining per coach (N:O) |
| **\<one tab per coach\>** | Coach page | Coach name C3, ID I3, team name M3. Current team from row 6: cost (M), Pokémon (O), type 1 (P), type 2 (Q), then three stat columns (R:T). Record in C17. Schedule from C20 (week number, opponent in D). Dropped Pokémon from M19 down |
| **Pokémon Stats** | Games played, kills, deaths, +/- per Pokémon | Blocks of 7 columns per coach; coach name on row 5, Pokémon from row 6 |
| **Match Stats** | Per-match Pokémon kills/deaths | Week blocks with both coaches' Pokémon. Complex layout; **inspect before implementing** |
| **MVP Race** | MVP ranking | **Inspect before implementing** |
| **Draft Board** | Large grid (A1:FI706) | Likely the full Pokémon pool with prices and owners. **Inspect before using** |
| Cover, Rules (hidden), Team Page Template (hidden), Pokédex (hidden), Type Chart (hidden), Data | Presentation, lookups, helper data | Mostly ignore. Pokédex and Type Chart may help for types and forms. **OPEN** whether needed |

Coach tab names equal the coach's name; the Setup tab is the canonical coach list.

### Parsing rules

- Treat all unfilled `vs.` rows (no coach names) as empty matches and skip them.
- A match with no score yet is `status: "scheduled"`; with scores it is `"played"`. **OPEN:** how forfeits are written in the sheet (the settings imply +4/-4 differentials).
- Normalize Pokémon names (see section 6) in the parser, once, and store both `displayName` and `spriteId`.
- Coach slugs (for URLs) come from the coach name, lowercased, diacritics stripped. Names can contain characters like `ø` and `é`, so handle them.

---

## 5. Data model

Normalized types the parser must output (TypeScript sketch):

```ts
type League = {
  season: number;            // 3
  name: string;              // "MDG DL S3"
  weeks: number;             // 7
  pointsBudget: number;      // 100
  mechanic: string;          // "Mega Captain"
  freeAgencyLimit: number;   // 6
};

type Coach = { id: number; slug: string; name: string; teamName: string; logoUrl?: string };

type Pick = {
  coachId: number;
  round: number;
  cost: number;
  pokemon: PokemonRef;
  isMegaCaptain?: boolean;   // OPEN: how this is marked in the sheet
};

type PokemonRef = {
  displayName: string;       // "Mega Froslass"
  spriteId: string;          // normalized id for sprite lookup
  dexId?: string;            // e.g. "0478.0011"
  types: string[];           // from coach tabs / pokédex
};

type Match = {
  week: number;
  coachAId: number;
  coachBId: number;
  scoreA?: number;           // wins
  scoreB?: number;
  diffA?: number;
  diffB?: number;
  status: "scheduled" | "played";
};

type Transaction = {
  n: number;
  week: number;
  event: string;
  coachId: number;
  pokemonOut?: string;
  pokemonIn?: string;
  otherCoachId?: number;
  notes?: string;
};

type PokemonStat = { coachId: number; pokemon: string; gamesPlayed: number; kills: number; deaths: number; diff: number };

// Computed, not parsed:
type StandingRow = { rank: number; coachId: number; wins: number; losses: number; diff: number; streak: string };
type WeeklyStandings = Record<number /* week */, StandingRow[]>;
```

Phase 2 adds `User (discordId)`, `Prediction (userId, matchKey, pick)`, and Phase 3 adds `Wallet` and `Bet`. A match key must be stable: use `season-week-coachAId-coachBId`.

**OPEN:** ranking tie-breakers (record, then point differential, then head-to-head?). Ask the league organizer; implement as a single, well-named function.

---

## 6. Sprites

- Use **animated 2D sprites** (Pokémon Showdown animated sprites are the preferred source, e.g. `https://play.pokemonshowdown.com/sprites/ani/<id>.gif`). **Verify the URL pattern and availability** before building on it.
- Names in the sheet need normalization to sprite ids: `Mega Froslass (M)` -> mega form; `Mega Charizard Y` -> `charizard-megay`; `Basculegion-Male`; `Hisuian Decidueye`; `Indeedee-F`; and so on. Build one normalization function with unit tests using every Pokémon name found in the fixture.
- Always render a **fallback** (static sprite or placeholder) when a sprite fails to load or a name is unmapped. Log unmapped names.
- The Draft tab's dex ids (`0478.0011`) encode species and form and can help disambiguate forms.
- Use `next/image` with `unoptimized` for GIFs, or a plain `<img>` with explicit width/height and lazy loading, to avoid blowing the free image-optimization quota.

---

## 7. Pages and routes

```
/                      Home
/classement            Standings (with ?week=N)
/matchs                Matches (tabs per week)
/matchs/[week]/[id]    Match detail
/coachs                Coach list
/coachs/[slug]         Coach profile
/pokemon               Pokémon list, filters, MVP race
/draft                 Draft recap
/transactions          Free agency feed
/regles                Rules and about
# Phase 2
/pronostics            Predictions
/compte                Account
/admin                 Organizer tools
```

Every page needs: proper `<title>` and Open Graph metadata, a share image where relevant, and a layout that works at 360px width.

---

## 8. Design direction

- Mobile-first, responsive. Bottom tab bar on mobile (Accueil, Classement, Matchs, Coachs, Plus), top nav on desktop.
- Dark esports-dashboard style: near-black navy background (`#0B1020`), card surface (`#151B2E`), electric yellow primary (`#FFC933`), crimson secondary (`#E5334B`), light grey text. Pokémon type colors for type chips.
- Display font like Space Grotesk or Sora, body font Inter.
- Rounded cards, subtle hover glow, dense but readable.
- Do not use the official Pokémon logo. Use an original league logo placeholder. Footer disclaimer: fan project, not affiliated with Nintendo, Game Freak or The Pokémon Company.
- A Stitch-generated design will be provided; follow it, and polish it by hand.

---

## 9. Conventions

- TypeScript strict mode. No `any` in parser output types.
- Server-side only for the Sheets API key. Never expose it to the client.
- Parser lives in its own module (`lib/sheet/`), is pure where possible, and has unit tests against the fixture.
- Keep components small; reuse `MatchCard`, `CoachAvatar`, `TypeChip`, `PokemonSprite`, `StandingsRow`, `WeekSelector`.
- All user-visible strings go through the i18n layer (French default).
- Accessible: color is never the only signal (type chips have text), good contrast, alt text on sprites and logos.

---

## 10. Risks and notes

- **Pokémon assets are copyrighted.** Keep the project non-commercial and include the disclaimer.
- **Privacy:** store only what is needed (Discord ID). No contact details without consent.
- **Sheet layout drift:** the layout is assumed fixed. If the sheet is edited structurally, the parser must fail safe (last good data) rather than crash.
- **Free plan limits:** use caching, avoid per-request Sheets API calls, avoid heavy image optimization.
- **Virtual tokens only** in Phase 3, and say so clearly in the UI.

---

## 11. Suggested first tasks (Phase 1)

1. Scaffold Next.js + TypeScript + Tailwind + shadcn/ui; deploy an empty site to Vercel.
2. Add the fixture XLSX; write a script that dumps each relevant tab to JSON; confirm the cell mappings in section 4.
3. Implement the parser module and the zod schemas; unit tests on the fixture.
4. Implement standings computation (including week-by-week history) with synthetic played matches.
5. Build Standings, Matches and Coach pages with the design system.
6. Add sprites (normalization function, fallback), Pokémon and Draft pages.
7. Add share images, metadata, revalidation endpoint, mobile polish.
8. Announce to the community, gather feedback, then plan Phase 2.

---

## 12. Open questions (ask the human)

- Does the sheet owner allow view-by-link sharing for the API?
- Exact tie-break rules for the standings?
- How are forfeits and the Mega Captain marked in the sheet?
- What do the two halves of the Standings record string mean?
- Which hidden tabs (Data, Pokédex, Type Chart) are worth reading for types and forms?