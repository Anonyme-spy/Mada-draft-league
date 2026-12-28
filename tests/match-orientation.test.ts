import { describe, expect, it } from "vitest";
import { orientMatchForCoach } from "../lib/league/match-orientation";
import type { Match } from "../lib/sheet/schemas";

const played: Match = {
  id: "3-2-5-1",
  week: 2,
  coachAId: 5,
  coachBId: 1,
  scoreA: 0,
  scoreB: 2,
  diffA: -4,
  diffB: 4,
  status: "played",
};

describe("orientMatchForCoach", () => {
  it("returns the match unchanged when the coach is already on the left", () => {
    expect(orientMatchForCoach(played, 5)).toEqual(played);
  });

  it("swaps sides and scores when the coach is on the right", () => {
    expect(orientMatchForCoach(played, 1)).toEqual({
      id: "3-2-5-1",
      week: 2,
      coachAId: 1,
      coachBId: 5,
      scoreA: 2,
      scoreB: 0,
      diffA: 4,
      diffB: -4,
      status: "played",
    });
  });

  it("swaps sides for a scheduled match without inventing scores", () => {
    const scheduled: Match = {
      id: "3-4-5-1",
      week: 4,
      coachAId: 5,
      coachBId: 1,
      status: "scheduled",
    };

    expect(orientMatchForCoach(scheduled, 1)).toEqual({
      id: "3-4-5-1",
      week: 4,
      coachAId: 1,
      coachBId: 5,
      status: "scheduled",
    });
  });

  it("leaves matches that do not involve the coach unchanged", () => {
    expect(orientMatchForCoach(played, 99)).toEqual(played);
  });
});
