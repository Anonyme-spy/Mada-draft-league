import { describe, expect, it } from "vitest";
import { parseSheetGrid, slugifyCoachName } from "../lib/sheet/parser";
import { loadXlsxFixture } from "../lib/sheet/xlsx-fixture";

describe("slugifyCoachName", () => {
  it("normalizes special characters and diacritics", () => {
    expect(slugifyCoachName("Emperør9")).toBe("emperor9");
    expect(slugifyCoachName("Deus Bidoof")).toBe("deus-bidoof");
    expect(slugifyCoachName("justAK1NA")).toBe("justak1na");
  });
});

describe("parseSheetGrid on Season 3 fixture", () => {
  const grid = loadXlsxFixture();
  const data = parseSheetGrid(grid, "fixture");

  it("parses league settings and all 14 coaches", () => {
    expect(data.league.name).toBe("MDG DL S3");
    expect(data.league.season).toBe(3);
    expect(data.league.weeks).toBe(7);
    expect(data.league.pointsBudget).toBe(100);
    expect(data.league.mechanic).toBe("Mega Captain");
    expect(data.coaches).toHaveLength(14);
    expect(data.coaches[0]?.name).toBe("Anonymespy");
    expect(data.coaches[0]?.discordId).toBe("886534508411777054");
    expect(data.coaches[13]?.name).toBe("Saiki");
    expect(data.draftPool.length).toBeGreaterThan(100);
  });

  it("parses all 140 draft picks across both bands and flags Mega Captains", () => {
    expect(data.picks).toHaveLength(140);
    const froslass = data.picks.find(
      (p) => p.pokemon.displayName === "Mega Froslass"
    );
    expect(froslass?.isMegaCaptain).toBe(true);
    expect(froslass?.pokemon.spriteId).toBe("froslass-mega");
    expect(froslass?.pokemon.types).toEqual(["Ice", "Ghost"]);
  });

  it("parses Week 1 scheduled matches and free agency transactions", () => {
    const week1 = data.matches.filter((m) => m.week === 1);
    expect(week1).toHaveLength(7);
    expect(week1.every((m) => m.status === "scheduled")).toBe(true);
    expect(data.transactions.length).toBeGreaterThanOrEqual(12);
    const anonymespy = data.coaches.find((c) => c.name === "Anonymespy");
    expect(anonymespy?.faRemaining).toBe(5);
  });

  it("reflects a break week when no matches remain scheduled despite a newer Setup week", () => {
    const grid = loadXlsxFixture();
    const setup = grid.Setup!.map((row) => [...row]);
    const schedule = grid.Schedule!.map((row) => [...row]);
    setup[16]![6] = 3;

    const headerRow = 4;
    for (let r = headerRow + 1; r <= headerRow + 10; r += 1) {
      const row = schedule[r];
      if (!row?.[8] || !row?.[16]) continue;
      row[10] = 2;
      row[14] = 0;
    }

    const breakData = parseSheetGrid(
      { ...grid, Setup: setup, Schedule: schedule },
      "fixture"
    );

    expect(breakData.matches.every((m) => m.status === "played")).toBe(true);
    expect(breakData.currentWeek).toBe(1);
    expect(breakData.isBreakWeek).toBe(true);
  });

  it("parses GP, GW, K and D from coach tab stat columns", () => {
    const grid = loadXlsxFixture();
    const tab = grid.Anonymespy!.map((row) => [...row]);
    // Row 6: Mega Froslass; cols R..U (indexes 17..20) = GP, GW, K, D.
    tab[5]![17] = 7;
    tab[5]![18] = 1;
    tab[5]![19] = 2;
    tab[5]![20] = 6;

    const parsed = parseSheetGrid({ ...grid, Anonymespy: tab }, "fixture");
    const coach = parsed.coaches.find((c) => c.name === "Anonymespy")!;
    const stat = parsed.pokemonStats.find(
      (s) => s.coachId === coach.id && s.pokemon === "Mega Froslass"
    );

    expect(stat).toMatchObject({
      gamesPlayed: 7,
      gamesWon: 1,
      kills: 2,
      deaths: 6,
      diff: -4,
    });
  });
});
