import { describe, expect, it } from "vitest";
import { resolveCurrentWeek } from "../lib/league/current-week";
import type { Match } from "../lib/sheet/schemas";

function match(week: number, status: Match["status"]): Match {
  return {
    id: `3-${week}-1-2`,
    week,
    coachAId: 1,
    coachBId: 2,
    status,
  };
}

describe("resolveCurrentWeek", () => {
  it("treats a gap after the last played week as a break week", () => {
    expect(
      resolveCurrentWeek(
        [match(1, "played"), match(2, "played"), match(3, "played")],
        7,
        3
      )
    ).toEqual({ currentWeek: 3, isBreakWeek: true });
  });

  it("advances to a scheduled week instead of keeping a break", () => {
    expect(
      resolveCurrentWeek([match(3, "played"), match(4, "scheduled")], 7, 3)
    ).toEqual({ currentWeek: 4, isBreakWeek: false });
  });

  it("uses the configured week before any matches are played", () => {
    expect(resolveCurrentWeek([], 7, 1)).toEqual({
      currentWeek: 1,
      isBreakWeek: false,
    });
  });

  it("does not report a break once the final week is completed", () => {
    expect(resolveCurrentWeek([match(7, "played")], 7, 7)).toEqual({
      currentWeek: 7,
      isBreakWeek: false,
    });
  });

  it("falls back to the last played week when no configured week is present", () => {
    expect(resolveCurrentWeek([match(3, "played")], 7)).toEqual({
      currentWeek: 3,
      isBreakWeek: true,
    });
  });

  it("keeps the last played week when the sheet already points to the next week", () => {
    expect(resolveCurrentWeek([match(3, "played")], 7, 4)).toEqual({
      currentWeek: 3,
      isBreakWeek: true,
    });
  });
});
