import { describe, expect, it } from "vitest";
import { formatWinRate } from "../lib/league/pokemon-stats";

describe("formatWinRate", () => {
  it("rounds the win percentage", () => {
    expect(formatWinRate(1, 7)).toBe("14%");
    expect(formatWinRate(3, 4)).toBe("75%");
    expect(formatWinRate(0, 5)).toBe("0%");
  });

  it("returns an em dash when no games were played", () => {
    expect(formatWinRate(0, 0)).toBe("—");
  });

  it("returns an em dash when gamesWon is missing from stale data", () => {
    expect(formatWinRate(undefined, 7)).toBe("—");
  });
});
