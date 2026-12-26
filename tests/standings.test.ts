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
  // Week 1: A beats B 2-0 (+3 diff -> A: 3 pts, B: 0 pts); C beats D 2-1 (+1 diff -> C: 2 pts, D: 1 pt)
  { id: "3-1-1-2", week: 1, coachAId: 1, coachBId: 2, scoreA: 2, scoreB: 0, diffA: 3, diffB: -3, status: "played" },
  { id: "3-1-3-4", week: 1, coachAId: 3, coachBId: 4, scoreA: 2, scoreB: 1, diffA: 1, diffB: -1, status: "played" },
  // Week 2: C beats A 2-0 (+4 diff -> C: +3 = 5 pts, A: +0 = 3 pts); B beats D 2-1 (+2 diff -> B: +2 = 2 pts, D: +1 = 2 pts)
  { id: "3-2-3-1", week: 2, coachAId: 3, coachBId: 1, scoreA: 2, scoreB: 0, diffA: 4, diffB: -4, status: "played" },
  { id: "3-2-2-4", week: 2, coachAId: 2, coachBId: 4, scoreA: 2, scoreB: 1, diffA: 2, diffB: -2, status: "played" },
  // Week 3: scheduled (not played yet)
  { id: "3-3-1-4", week: 3, coachAId: 1, coachBId: 4, status: "scheduled" },
];

describe("computeWeeklyStandings", () => {
  const weekly = computeWeeklyStandings(coaches, matches, 3);

  it("ranks Week 1 by BO3 series points (2-0 = 3 pts, 2-1 = 2/1 pts)", () => {
    expect(weekly["1"]?.map((r) => r.coachId)).toEqual([1, 3, 4, 2]);
    expect(weekly["1"]?.[0]).toMatchObject({
      points: 3,
      wins: 1,
      losses: 0,
      gamesWon: 2,
      gamesLost: 0,
      diff: 3,
      sos: 0,
      streak: "W1",
    });
    expect(weekly["1"]?.[2]).toMatchObject({
      points: 1,
      wins: 0,
      losses: 1,
      gamesWon: 1,
      gamesLost: 2,
      diff: -1,
      sos: 2,
    });
  });

  it("updates rankings, BO3 points, SoS, and streaks in Week 2", () => {
    expect(weekly["2"]?.map((r) => r.coachId)).toEqual([3, 1, 2, 4]);
    expect(weekly["2"]?.[0]).toMatchObject({
      points: 5,
      wins: 2,
      losses: 0,
      gamesWon: 4,
      gamesLost: 1,
      diff: 5,
      sos: 2.5,
      streak: "W2",
    });
    expect(weekly["2"]?.[1]).toMatchObject({
      points: 3,
      wins: 1,
      losses: 1,
      gamesWon: 2,
      gamesLost: 2,
      diff: -1,
      sos: 3.5,
      streak: "L1",
    });
    // Coach 2 (2 pts, 1-1, diff -1) beats Coach 4 (2 pts, 0-2, diff -3) on wins & diff
    expect(weekly["2"]?.[2]).toMatchObject({ points: 2, wins: 1, losses: 1, diff: -1, streak: "W1" });
    expect(weekly["2"]?.[3]).toMatchObject({ points: 2, wins: 0, losses: 2, diff: -3, streak: "L2" });
  });

  it("ignores scheduled matches in Week 3", () => {
    expect(weekly["3"]).toEqual(weekly["2"]);
  });
});
