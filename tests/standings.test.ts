import { describe, expect, it } from "vitest";
import { computeWeeklyStandings } from "../lib/league/standings";
import type { Coach, Match } from "../lib/sheet/schemas";

const coaches: Coach[] = [
  { id: 1, slug: "a", name: "Coach A", teamName: "Team A" },
  { id: 2, slug: "b", name: "Coach B", teamName: "Team B" },
  { id: 3, slug: "c", name: "Coach C", teamName: "Team C" },
  { id: 4, slug: "d", name: "Coach D", teamName: "Team D" },
];

const matches: Match[] = [
  // Week 1: A beats B (+3), C beats D (+1)
  { id: "3-1-1-2", week: 1, coachAId: 1, coachBId: 2, scoreA: 1, scoreB: 0, diffA: 3, diffB: -3, status: "played" },
  { id: "3-1-3-4", week: 1, coachAId: 3, coachBId: 4, scoreA: 1, scoreB: 0, diffA: 1, diffB: -1, status: "played" },
  // Week 2: C beats A (+4), B beats D (+2)
  { id: "3-2-3-1", week: 2, coachAId: 3, coachBId: 1, scoreA: 1, scoreB: 0, diffA: 4, diffB: -4, status: "played" },
  { id: "3-2-2-4", week: 2, coachAId: 2, coachBId: 4, scoreA: 1, scoreB: 0, diffA: 2, diffB: -2, status: "played" },
  // Week 3: scheduled (not played yet)
  { id: "3-3-1-4", week: 3, coachAId: 1, coachBId: 4, status: "scheduled" },
];

describe("computeWeeklyStandings", () => {
  const weekly = computeWeeklyStandings(coaches, matches, 3);

  it("computes Week 1 rankings with diff tiebreaker", () => {
    expect(weekly["1"]?.map((r) => r.coachId)).toEqual([1, 3, 4, 2]);
    expect(weekly["1"]?.[0]).toMatchObject({ wins: 1, losses: 0, diff: 3, streak: "W1" });
  });

  it("updates rankings and streaks in Week 2 (with H2H tiebreak)", () => {
    expect(weekly["2"]?.map((r) => r.coachId)).toEqual([3, 1, 2, 4]);
    expect(weekly["2"]?.[0]).toMatchObject({ wins: 2, losses: 0, diff: 5, streak: "W2" });
    expect(weekly["2"]?.[1]).toMatchObject({ wins: 1, losses: 1, diff: -1, streak: "L1" });
    expect(weekly["2"]?.[2]).toMatchObject({ wins: 1, losses: 1, diff: -1, streak: "W1" });
  });

  it("ignores scheduled matches in Week 3", () => {
    expect(weekly["3"]).toEqual(weekly["2"]);
  });
});
