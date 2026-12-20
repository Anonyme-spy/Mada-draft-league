import { describe, expect, it } from "vitest";
import {
  getMatchWinner,
  getPredictionState,
  isValidPick,
  summarizePredictions,
} from "../lib/league/predictions";

describe("getPredictionState", () => {
  it("stays open for a scheduled match with no kickoff time", () => {
    expect(
      getPredictionState(
        { status: "scheduled" },
        null,
        new Date("2026-12-18T12:00:00Z")
      )
    ).toBe("open");
  });

  it("stays open before kickoff", () => {
    expect(
      getPredictionState(
        { status: "scheduled" },
        new Date("2026-12-18T13:00:00Z"),
        new Date("2026-12-18T12:00:00Z")
      )
    ).toBe("open");
  });

  it("locks at kickoff and after kickoff", () => {
    const kickoff = new Date("2026-12-18T12:00:00Z");
    expect(
      getPredictionState(
        { status: "scheduled" },
        kickoff,
        new Date("2026-12-18T12:00:00Z")
      )
    ).toBe("locked");
    expect(
      getPredictionState(
        { status: "scheduled" },
        kickoff,
        new Date("2026-12-18T12:00:01Z")
      )
    ).toBe("locked");
  });

  it("always reports played for a played match, regardless of kickoff", () => {
    expect(getPredictionState({ status: "played" }, null)).toBe("played");
    expect(
      getPredictionState(
        { status: "played" },
        new Date("2026-12-18T13:00:00Z"),
        new Date("2026-12-18T12:00:00Z")
      )
    ).toBe("played");
  });
});

describe("isValidPick", () => {
  const match = { coachAId: 1, coachBId: 2 };

  it("accepts either coach in the match", () => {
    expect(isValidPick(match, 1)).toBe(true);
    expect(isValidPick(match, 2)).toBe(true);
  });

  it("rejects any other coach", () => {
    expect(isValidPick(match, 3)).toBe(false);
  });
});

describe("getMatchWinner", () => {
  it("returns coachAId when A wins", () => {
    expect(
      getMatchWinner({
        status: "played",
        scoreA: 2,
        scoreB: 1,
        coachAId: 1,
        coachBId: 2,
      })
    ).toBe(1);
  });

  it("returns coachBId when B wins", () => {
    expect(
      getMatchWinner({
        status: "played",
        scoreA: 0,
        scoreB: 2,
        coachAId: 1,
        coachBId: 2,
      })
    ).toBe(2);
  });

  it("returns null for scheduled matches, missing scores or ties", () => {
    expect(
      getMatchWinner({
        status: "scheduled",
        scoreA: 2,
        scoreB: 1,
        coachAId: 1,
        coachBId: 2,
      })
    ).toBeNull();
    expect(
      getMatchWinner({
        status: "played",
        coachAId: 1,
        coachBId: 2,
      })
    ).toBeNull();
    expect(
      getMatchWinner({
        status: "played",
        scoreA: 2,
        scoreB: 2,
        coachAId: 1,
        coachBId: 2,
      })
    ).toBeNull();
  });
});

describe("summarizePredictions", () => {
  it("summarizes a played match from picks", () => {
    expect(
      summarizePredictions(
        {
          status: "played",
          scoreA: 2,
          scoreB: 1,
          coachAId: 1,
          coachBId: 2,
        },
        [1, 1, 2]
      )
    ).toEqual({ winnerCoachId: 1, total: 3, correct: 2, winnerPercent: 67 });
  });

  it("returns null percent with no picks", () => {
    expect(
      summarizePredictions(
        {
          status: "played",
          scoreA: 2,
          scoreB: 1,
          coachAId: 1,
          coachBId: 2,
        },
        []
      )
    ).toEqual({ winnerCoachId: 1, total: 0, correct: 0, winnerPercent: null });
  });

  it("returns null winner and percent when there is no result", () => {
    expect(
      summarizePredictions(
        { status: "scheduled", coachAId: 1, coachBId: 2 },
        [1, 2]
      )
    ).toEqual({ winnerCoachId: null, total: 2, correct: 0, winnerPercent: null });
  });
});
