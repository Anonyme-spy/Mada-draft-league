import { describe, expect, it } from "vitest";
import {
  applyMatchOverrides,
  type MatchResultOverride,
} from "../lib/league/match-overrides";
import { computePredictionLeaderboard } from "../lib/league/prediction-leaderboard";
import type { Match } from "../lib/sheet/schemas";

describe("applyMatchOverrides", () => {
  const baseMatches: Match[] = [
    {
      id: "w1-1-2",
      week: 1,
      coachAId: 1,
      coachBId: 2,
      status: "scheduled",
    },
    {
      id: "w1-3-4",
      week: 1,
      coachAId: 3,
      coachBId: 4,
      scoreA: 2,
      scoreB: 0,
      diffA: 3,
      diffB: -3,
      status: "played",
    },
  ];

  it("returns original matches when overrides map is empty", () => {
    expect(applyMatchOverrides(baseMatches, new Map())).toBe(baseMatches);
  });

  it("applies overrides to matching matches without mutating originals", () => {
    const overrides = new Map<string, MatchResultOverride>([
      [
        "w1-1-2",
        {
          matchKey: "w1-1-2",
          scoreA: 2,
          scoreB: 1,
          diffA: 2,
          replayUrl: "https://replay.pokemonshowdown.com/gen9vgc-123",
          updatedBy: "admin@example.com",
          updatedAt: new Date("2026-12-20T12:00:00Z"),
        },
      ],
      [
        "w1-3-4",
        {
          matchKey: "w1-3-4",
          scoreA: 1,
          scoreB: 2,
          diffA: 0,
          replayUrl: null,
          updatedBy: "admin@example.com",
          updatedAt: new Date("2026-12-20T12:00:00Z"),
        },
      ],
    ]);

    const result = applyMatchOverrides(baseMatches, overrides);

    expect(result[0]).toEqual({
      id: "w1-1-2",
      week: 1,
      coachAId: 1,
      coachBId: 2,
      status: "played",
      scoreA: 2,
      scoreB: 1,
      diffA: 2,
      diffB: -2,
    });
    expect(result[1]).toEqual({
      id: "w1-3-4",
      week: 1,
      coachAId: 3,
      coachBId: 4,
      status: "played",
      scoreA: 1,
      scoreB: 2,
      diffA: 0,
      diffB: 0,
    });
    expect(baseMatches[0]?.status).toBe("scheduled");
  });
});

describe("computePredictionLeaderboard", () => {
  const matches: Match[] = [
    {
      id: "m1",
      week: 1,
      coachAId: 1,
      coachBId: 2,
      scoreA: 2,
      scoreB: 0,
      status: "played",
    },
    {
      id: "m2",
      week: 1,
      coachAId: 3,
      coachBId: 4,
      scoreA: 1,
      scoreB: 2,
      status: "played",
    },
    {
      id: "m3",
      week: 2,
      coachAId: 1,
      coachBId: 3,
      status: "scheduled",
    },
  ];

  const profiles = [
    { userId: "u1", displayName: "Alice" },
    { userId: "u2", displayName: "Bob" },
    { userId: "u3", displayName: "Charlie" },
  ];

  it("ranks users by points, then fewer total picks, then displayName", () => {
    const predictions = [
      // Alice: 2/2
      { userId: "u1", matchKey: "m1", pickCoachId: 1 },
      { userId: "u1", matchKey: "m2", pickCoachId: 4 },
      { userId: "u1", matchKey: "m3", pickCoachId: 1 }, // ignored (scheduled)
      // Bob: 1/2
      { userId: "u2", matchKey: "m1", pickCoachId: 1 },
      { userId: "u2", matchKey: "m2", pickCoachId: 3 },
      // Charlie: 1/1 (higher accuracy than Bob on tie)
      { userId: "u3", matchKey: "m2", pickCoachId: 4 },
      // Unknown profile user: 0/1
      { userId: "u4", matchKey: "m1", pickCoachId: 2 },
    ];

    expect(computePredictionLeaderboard(predictions, matches, profiles)).toEqual([
      { userId: "u1", displayName: "Alice", points: 2, total: 2 },
      { userId: "u3", displayName: "Charlie", points: 1, total: 1 },
      { userId: "u2", displayName: "Bob", points: 1, total: 2 },
      { userId: "u4", displayName: "u4", points: 0, total: 1 },
    ]);
  });

  it("returns empty array when no matches are decided", () => {
    expect(
      computePredictionLeaderboard(
        [{ userId: "u1", matchKey: "m3", pickCoachId: 1 }],
        matches,
        profiles
      )
    ).toEqual([]);
  });
});
