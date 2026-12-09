import { unstable_cache } from "next/cache";
import { fetchGoogleSheetGrid } from "@/lib/sheet/google-api";
import { parseSheetGrid } from "@/lib/sheet/parser";
import type { LeagueData } from "@/lib/sheet/schemas";
import { loadXlsxFixture } from "@/lib/sheet/xlsx-fixture";

const DEFAULT_SHEET_ID = "17-Q9kYxMa-xF2IPt7tyrMU-Bxg-Ua_yXSdg00nx4Vic";

let lastGoodData: LeagueData | null = null;

async function fetchAndParseLeagueData(): Promise<LeagueData> {
  const apiKey = process.env.GOOGLE_SHEETS_API_KEY?.trim();
  const sheetId = process.env.GOOGLE_SHEET_ID?.trim() || DEFAULT_SHEET_ID;

  if (apiKey) {
    try {
      const grid = await fetchGoogleSheetGrid(sheetId, apiKey);
      const parsed = parseSheetGrid(grid, "google-sheets");
      lastGoodData = parsed;
      return parsed;
    } catch (error) {
      console.error("[MDG DL] Live Google Sheet fetch/parse failed, falling back:", error);
      if (lastGoodData) {
        return lastGoodData;
      }
    }
  }

  const fixtureGrid = loadXlsxFixture();
  const fixtureData = parseSheetGrid(fixtureGrid, "fixture");
  lastGoodData = fixtureData;
  return fixtureData;
}

export const getLeagueData = unstable_cache(
  fetchAndParseLeagueData,
  ["mdg-dl-season-3-data"],
  {
    revalidate: 3600,
    tags: ["league-data"],
  }
);
