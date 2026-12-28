import { resolveCurrentWeek } from "@/lib/league/current-week";
import { computeWeeklyStandings } from "@/lib/league/standings";
import { normalizePokemonSpriteId, parsePokemonName } from "@/lib/pokemon/sprites";
import {
  LeagueDataSchema,
  type BaseStats,
  type Coach,
  type DraftPoolEntry,
  type League,
  type LeagueData,
  type Match,
  type MatchDetail,
  type MatchPokemonPerf,
  type Pick,
  type PokemonStat,
  type Transaction,
} from "@/lib/sheet/schemas";
import type { SheetCell, SheetGrid, SheetRows } from "@/lib/sheet/xlsx-fixture";

function cell(rows: SheetRows | undefined, r: number, c: number): SheetCell {
  return rows?.[r]?.[c] ?? null;
}

function asString(v: SheetCell): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function asInt(v: SheetCell): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}

export function slugifyCoachName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ø/gi, "o")
    .replace(/æ/gi, "ae")
    .replace(/œ/gi, "oe")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseSetup(grid: SheetGrid): {
  league: League;
  coaches: Coach[];
  configuredWeek?: number;
} {
  const setup = grid["Setup"];
  if (!setup) throw new Error("Missing 'Setup' tab in sheet");

  const name = asString(cell(setup, 4, 6)) || "MDG DL S3";
  const seasonMatch = name.match(/S(\d+)/i);
  const season = seasonMatch ? Number.parseInt(seasonMatch[1], 10) : 3;
  const players = asInt(cell(setup, 6, 6)) ?? 14;
  const weeks = asInt(cell(setup, 7, 6)) ?? 7;
  const pointsBudget = asInt(cell(setup, 8, 6)) ?? 100;
  const mechanic = asString(cell(setup, 9, 6)) || "Mega Captain";
  const freeAgencyLimit = asInt(cell(setup, 11, 6)) ?? 6;
  const forfeitWinDiff = asInt(cell(setup, 12, 6)) ?? 4;
  const configuredWeek = asInt(cell(setup, 16, 6));

  const coaches: Coach[] = [];
  for (let r = 4; r < 4 + players; r += 1) {
    const id = asInt(cell(setup, r, 9));
    const coachName = asString(cell(setup, r, 10));
    const teamName = asString(cell(setup, r, 11));
    const rawLogo = asString(cell(setup, r, 12));
    if (!id || !coachName) continue;
    // The sheet stores logos as =IMAGE("url"), so accept a bare URL or that formula.
    const logoUrl = rawLogo.match(/^(?:.*IMAGE\(\s*"+)?(https:\/\/[^\s"]+)/i)?.[1];
    coaches.push({
      id,
      slug: slugifyCoachName(coachName),
      name: coachName,
      teamName: teamName || coachName,
      logoUrl,
    });
  }

  return {
    league: {
      season,
      name,
      weeks,
      pointsBudget,
      mechanic,
      freeAgencyLimit,
      forfeitWinDiff,
    },
    coaches,
    configuredWeek,
  };
}

function parseCoachTabs(
  grid: SheetGrid,
  coaches: Coach[]
): {
  rosters: Record<string, Pick[]>;
  droppedByCoach: Record<string, string[]>;
  pokemonInfoMap: Map<string, { types: string[]; baseStats?: BaseStats }>;
  statsFromTabs: PokemonStat[];
} {
  const rosters: Record<string, Pick[]> = {};
  const droppedByCoach: Record<string, string[]> = {};
  const pokemonInfoMap = new Map<string, { types: string[]; baseStats?: BaseStats }>();
  const statsFromTabs: PokemonStat[] = [];

  for (const coach of coaches) {
    const tab = grid[coach.name];
    const coachPicks: Pick[] = [];
    const dropped: string[] = [];

    if (tab) {
      for (let idx = 0; idx < 12; idx += 1) {
        const r = 5 + idx; // rows 6..17
        const rawName = asString(cell(tab, r, 14)); // col O
        if (!rawName || rawName === "-") continue;
        // Stop before "Dropped Pokémon" header or empty section
        if (rawName.toLowerCase().includes("dropped")) break;

        const cost = asInt(cell(tab, r, 12)) ?? 0; // col M
        const type1 = asString(cell(tab, r, 15)); // col P
        const type2 = asString(cell(tab, r, 16)); // col Q
        const types = [type1, type2].filter((t) => t && t !== "-");

        const hp = asInt(cell(tab, r, 21));
        const atk = asInt(cell(tab, r, 22));
        const def = asInt(cell(tab, r, 23));
        const spa = asInt(cell(tab, r, 24));
        const spd = asInt(cell(tab, r, 25));
        const spe = asInt(cell(tab, r, 26));
        const baseStats =
          hp !== undefined &&
          atk !== undefined &&
          def !== undefined &&
          spa !== undefined &&
          spd !== undefined &&
          spe !== undefined
            ? { hp, atk, def, spa, spd, spe }
            : undefined;

        const { displayName, isMegaCaptain } = parsePokemonName(rawName);
        const spriteId = normalizePokemonSpriteId(rawName);
        pokemonInfoMap.set(displayName.toLowerCase(), { types, baseStats });

        coachPicks.push({
          coachId: coach.id,
          round: idx + 1,
          cost,
          isMegaCaptain,
          pokemon: {
            displayName,
            spriteId,
            types,
            baseStats,
          },
        });

        const gamesPlayed = asInt(cell(tab, r, 17)) ?? 0; // R: GP
        const gamesWon = asInt(cell(tab, r, 18)) ?? 0; // S: GW
        const kills = asInt(cell(tab, r, 19)) ?? 0; // T: K
        const deaths = asInt(cell(tab, r, 20)) ?? 0; // U: D
        const diff = kills - deaths;
        statsFromTabs.push({
          coachId: coach.id,
          pokemon: displayName,
          spriteId,
          cost,
          types,
          gamesPlayed,
          gamesWon,
          kills,
          deaths,
          diff,
        });
      }

      // Dropped Pokémon below row 19 (index 19+)
      for (let r = 19; r < Math.min(tab.length, 32); r += 1) {
        const droppedName = asString(cell(tab, r, 14)) || asString(cell(tab, r, 12));
        if (
          droppedName &&
          droppedName !== "-" &&
          !/^\d+$/.test(droppedName) &&
          !droppedName.toLowerCase().includes("dropped")
        ) {
          dropped.push(parsePokemonName(droppedName).displayName);
        }
      }
    }

    rosters[String(coach.id)] = coachPicks;
    droppedByCoach[String(coach.id)] = dropped;
  }

  return { rosters, droppedByCoach, pokemonInfoMap, statsFromTabs };
}

function parseDraft(
  grid: SheetGrid,
  coachByName: Map<string, Coach>,
  pokemonInfoMap: Map<string, { types: string[]; baseStats?: BaseStats }>
): Pick[] {
  const draft = grid["Draft"];
  if (!draft) return [];

  const picks: Pick[] = [];
  const bandRows = [4, 19]; // Row 5 and Row 20

  for (const headerRow of bandRows) {
    for (let block = 0; block < 10; block += 1) {
      const nameCol = 4 + block * 5; // E, J, O, ...
      const coachName = asString(cell(draft, headerRow, nameCol));
      const coach = coachByName.get(coachName.toLowerCase());
      if (!coach) continue;

      for (let roundIdx = 0; roundIdx < 10; roundIdx += 1) {
        const r = headerRow + 1 + roundIdx;
        const rawPoke = asString(cell(draft, r, nameCol + 1)); // F, K, P...
        if (!rawPoke) continue;

        const cost = asInt(cell(draft, r, nameCol - 2)) ?? 0; // C, H, M...
        const dexIdRaw = asString(cell(draft, r, nameCol));
        const dexId = dexIdRaw || undefined;
        const { displayName, isMegaCaptain } = parsePokemonName(rawPoke);
        const spriteId = normalizePokemonSpriteId(rawPoke);
        const info = pokemonInfoMap.get(displayName.toLowerCase());

        picks.push({
          coachId: coach.id,
          round: roundIdx + 1,
          cost,
          isMegaCaptain,
          pokemon: {
            displayName,
            spriteId,
            dexId,
            types: info?.types ?? [],
            baseStats: info?.baseStats,
          },
        });
      }
    }
  }

  return picks;
}

function parseSchedule(
  grid: SheetGrid,
  season: number,
  weeks: number,
  coachByName: Map<string, Coach>
): Match[] {
  const schedule = grid["Schedule"];
  if (!schedule) return [];

  const matches: Match[] = [];
  for (let week = 1; week <= weeks; week += 1) {
    const headerRow = 4 + 12 * (week - 1); // Week 1 -> row 5 (idx 4)
    for (let offset = 1; offset <= 10; offset += 1) {
      const r = headerRow + offset;
      const coachAName = asString(cell(schedule, r, 8)); // col I
      const coachBName = asString(cell(schedule, r, 16)); // col Q
      if (!coachAName || !coachBName) continue;

      const coachA = coachByName.get(coachAName.toLowerCase());
      const coachB = coachByName.get(coachBName.toLowerCase());
      if (!coachA || !coachB) continue;

      const scoreA = asInt(cell(schedule, r, 10)); // col K
      const diffA = asInt(cell(schedule, r, 11)); // col L
      const diffB = asInt(cell(schedule, r, 13)); // col N
      const scoreB = asInt(cell(schedule, r, 14)); // col O

      const played = scoreA !== undefined && scoreB !== undefined;
      matches.push({
        id: `${season}-${week}-${coachA.id}-${coachB.id}`,
        week,
        coachAId: coachA.id,
        coachBId: coachB.id,
        scoreA: played ? scoreA : undefined,
        scoreB: played ? scoreB : undefined,
        diffA: played ? (diffA ?? scoreA - scoreB) : undefined,
        diffB: played ? (diffB ?? scoreB - scoreA) : undefined,
        status: played ? "played" : "scheduled",
      });
    }
  }

  return matches;
}

function parseTransactions(
  grid: SheetGrid,
  coaches: Coach[],
  coachByName: Map<string, Coach>
): Transaction[] {
  const txTab = grid["Transactions"];
  if (!txTab) return [];

  // Update F/A remaining from N5:O18
  for (let r = 4; r < 4 + coaches.length; r += 1) {
    const cName = asString(cell(txTab, r, 13)); // col N
    const remaining = asInt(cell(txTab, r, 14)); // col O
    const coach = coachByName.get(cName.toLowerCase());
    if (coach && remaining !== undefined) {
      coach.faRemaining = remaining;
    }
  }

  const transactions: Transaction[] = [];
  for (let r = 4; r < txTab.length; r += 1) {
    const n = asInt(cell(txTab, r, 2)); // col C
    const event = asString(cell(txTab, r, 4)); // col E
    const coach1Name = asString(cell(txTab, r, 5)); // col F
    if (!n || !event || !coach1Name) continue;

    const coach1 = coachByName.get(coach1Name.toLowerCase());
    if (!coach1) continue;

    const week = asInt(cell(txTab, r, 3)) ?? 0;
    const pokemonOut = asString(cell(txTab, r, 6)) || undefined; // col G
    const pokemonIn = asString(cell(txTab, r, 9)) || undefined; // col J
    const coach2Name = asString(cell(txTab, r, 10)); // col K
    const otherCoachId = coach2Name
      ? coachByName.get(coach2Name.toLowerCase())?.id
      : undefined;
    const notes = asString(cell(txTab, r, 11)) || undefined; // col L

    transactions.push({
      n,
      week,
      event,
      coachId: coach1.id,
      pokemonOut: pokemonOut ? parsePokemonName(pokemonOut).displayName : undefined,
      pokemonIn: pokemonIn ? parsePokemonName(pokemonIn).displayName : undefined,
      otherCoachId,
      notes,
    });
  }

  return transactions;
}

function parseMatchDetails(
  grid: SheetGrid,
  weeks: number,
  coachByName: Map<string, Coach>
): MatchDetail[] {
  const ms = grid["Match Stats"];
  if (!ms) return [];

  const details: MatchDetail[] = [];
  for (let w = 1; w <= weeks; w += 1) {
    const weekCol = 2 + (w - 1) * 26; // C=2, AC=28, BC=54
    for (let m = 0; m < 7; m += 1) {
      const headerRow = 5 + m * 8; // R6=5, R14=13...
      const coachAName = asString(cell(ms, headerRow, weekCol + 2));
      const coachBName = asString(cell(ms, headerRow, weekCol + 8));
      const coachA = coachByName.get(coachAName.toLowerCase());
      const coachB = coachByName.get(coachBName.toLowerCase());
      if (!coachA || !coachB) continue;

      const teamAStats: MatchPokemonPerf[] = [];
      const teamBStats: MatchPokemonPerf[] = [];

      for (let p = 1; p <= 6; p += 1) {
        const r = headerRow + p;
        const pokeA = asString(cell(ms, r, weekCol + 2));
        const killsA = asInt(cell(ms, r, weekCol + 3));
        const deathsA = asInt(cell(ms, r, weekCol + 4));
        if (pokeA && (killsA !== undefined || deathsA !== undefined)) {
          const { displayName } = parsePokemonName(pokeA);
          teamAStats.push({
            pokemon: displayName,
            spriteId: normalizePokemonSpriteId(pokeA),
            kills: killsA ?? 0,
            deaths: deathsA ?? 0,
          });
        }

        const pokeB = asString(cell(ms, r, weekCol + 8));
        const deathsB = asInt(cell(ms, r, weekCol + 6));
        const killsB = asInt(cell(ms, r, weekCol + 7));
        if (pokeB && (killsB !== undefined || deathsB !== undefined)) {
          const { displayName } = parsePokemonName(pokeB);
          teamBStats.push({
            pokemon: displayName,
            spriteId: normalizePokemonSpriteId(pokeB),
            kills: killsB ?? 0,
            deaths: deathsB ?? 0,
          });
        }
      }

      if (teamAStats.length > 0 || teamBStats.length > 0) {
        details.push({
          week: w,
          coachAId: coachA.id,
          coachBId: coachB.id,
          teamAStats,
          teamBStats,
        });
      }
    }
  }

  return details;
}

function parseDraftPool(grid: SheetGrid): DraftPoolEntry[] {
  const setup = grid["Setup"];
  if (!setup) return [];
  const pool: DraftPoolEntry[] = [];
  for (let r = 4; r < setup.length; r += 1) {
    const cost = asInt(cell(setup, r, 14)); // col O
    const rawName = asString(cell(setup, r, 15)); // col P
    if (cost === undefined || !rawName) continue;
    pool.push({
      pokemon: parsePokemonName(rawName).displayName,
      cost,
    });
  }
  return pool;
}

function attachDiscordIds(grid: SheetGrid, coaches: Coach[]): void {
  const dataTab = grid["Data"];
  if (!dataTab) return;
  const coachByName = new Map(coaches.map((c) => [c.name.toLowerCase(), c]));
  const coachById = new Map(coaches.map((c) => [c.id, c]));

  for (let r = 22; r < Math.min(dataTab.length, 45); r += 1) {
    const id = asInt(cell(dataTab, r, 1));
    const name = asString(cell(dataTab, r, 2));
    const discordRaw = asString(cell(dataTab, r, 3));
    if (!discordRaw || !/^\d{15,22}$/.test(discordRaw)) continue;
    const coach =
      (name ? coachByName.get(name.toLowerCase()) : undefined) ??
      (id ? coachById.get(id) : undefined);
    if (coach) {
      coach.discordId = discordRaw;
    }
  }
}

export function parseSheetGrid(
  grid: SheetGrid,
  source: "google-sheets" | "fixture"
): LeagueData {
  const { league, coaches, configuredWeek } = parseSetup(grid);
  attachDiscordIds(grid, coaches);
  const draftPool = parseDraftPool(grid);
  const coachByName = new Map<string, Coach>(
    coaches.map((c) => [c.name.toLowerCase(), c])
  );

  const { rosters, droppedByCoach, pokemonInfoMap, statsFromTabs } =
    parseCoachTabs(grid, coaches);
  const picks = parseDraft(grid, coachByName, pokemonInfoMap);
  const matches = parseSchedule(grid, league.season, league.weeks, coachByName);
  const transactions = parseTransactions(grid, coaches, coachByName);
  const matchDetails = parseMatchDetails(grid, league.weeks, coachByName);
  const weeklyStandings = computeWeeklyStandings(coaches, matches, league.weeks);

  // Enrich roster picks with dexId from Draft picks when available
  const dexByPoke = new Map<string, string>();
  for (const p of picks) {
    if (p.pokemon.dexId) {
      dexByPoke.set(p.pokemon.displayName.toLowerCase(), p.pokemon.dexId);
    }
  }
  for (const roster of Object.values(rosters)) {
    for (const p of roster) {
      const dex = dexByPoke.get(p.pokemon.displayName.toLowerCase());
      if (dex && !p.pokemon.dexId) {
        p.pokemon.dexId = dex;
      }
    }
  }

  const { currentWeek, isBreakWeek } = resolveCurrentWeek(
    matches,
    league.weeks,
    configuredWeek
  );

  return LeagueDataSchema.parse({
    league,
    currentWeek,
    isBreakWeek,
    coaches,
    draftPool,
    picks,
    rosters,
    droppedByCoach,
    matches,
    transactions,
    pokemonStats: statsFromTabs,
    matchDetails,
    weeklyStandings,
    source,
    updatedAt: new Date().toISOString(),
  });
}
