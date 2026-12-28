import { unstable_cache } from "next/cache";
import { resolveCurrentWeek } from "@/lib/league/current-week";
import {
  applyMatchOverrides,
  listMatchResultOverrides,
} from "@/lib/league/match-overrides";
import { computeWeeklyStandings } from "@/lib/league/standings";
import { fetchGoogleSheetGrid, fetchPublicXlsxGrid } from "@/lib/sheet/google-api";
import { parseSheetGrid } from "@/lib/sheet/parser";
import type { LeagueData } from "@/lib/sheet/schemas";
import { loadXlsxFixture } from "@/lib/sheet/xlsx-fixture";

const DEFAULT_SHEET_ID = "17-Q9kYxMa-xF2IPt7tyrMU-Bxg-Ua_yXSdg00nx4Vic";

let lastGoodData: LeagueData | null = null;

async function fetchAndParseLeagueData(): Promise<LeagueData> {
  const apiKey = process.env.GOOGLE_SHEETS_API_KEY?.trim();
  const sheetId = process.env.GOOGLE_SHEET_ID?.trim() || DEFAULT_SHEET_ID;

  try {
    // Use the keyed API when a key is available, otherwise the keyless
    // public export (works only if the sheet is shared with "anyone with the link").
    const grid = apiKey
      ? await fetchGoogleSheetGrid(sheetId, apiKey)
      : await fetchPublicXlsxGrid(sheetId);
    const parsed = parseSheetGrid(grid, "google-sheets");
    lastGoodData = parsed;
    return parsed;
  } catch (error) {
    console.error("[MDG DL] Live Google Sheet fetch/parse failed:", error);
    throw error;
  }
}

const getCachedLeagueData = unstable_cache(
  fetchAndParseLeagueData,
  ["mdg-dl-season-3-data"],
  {
    revalidate: false,
    tags: ["league-data"],
  }
);

export async function getLeagueData(): Promise<LeagueData> {
  try {
    const data = await getCachedLeagueData();
    lastGoodData = data;
    return data;
  } catch (error) {
    console.error("[MDG DL] Cached league data unavailable:", error);
    if (lastGoodData) return lastGoodData;
    if (process.env.NODE_ENV === "production") throw error;

    const fixtureGrid = loadXlsxFixture();
    const fixtureData = parseSheetGrid(fixtureGrid, "fixture");
    lastGoodData = fixtureData;
    return fixtureData;
  }
}

/**
 * Returns league data with admin match overrides applied and weekly standings recomputed.
 */
export async function getEffectiveLeagueData(): Promise<LeagueData> {
  const [data, overrides] = await Promise.all([
    getLeagueData(),
    listMatchResultOverrides(),
  ]);

  if (overrides.size === 0) return data;

  const matches = applyMatchOverrides(data.matches, overrides);
  const weeklyStandings = computeWeeklyStandings(
    data.coaches,
    matches,
    data.league.weeks
  );
  const { currentWeek, isBreakWeek } = resolveCurrentWeek(
    matches,
    data.league.weeks,
    data.currentWeek
  );

  return {
    ...data,
    matches,
    weeklyStandings,
    currentWeek,
    isBreakWeek,
  };
}
