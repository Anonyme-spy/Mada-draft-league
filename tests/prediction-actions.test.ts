import { beforeEach, describe, expect, it, vi } from "vitest";
import { fr } from "../lib/i18n/fr";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getEffectiveLeagueData: vi.fn(),
  getKickoff: vi.fn(),
  savePrediction: vi.fn(),
  revalidatePath: vi.fn(),
  checkMutationLimit: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/lib/league/data", () => ({
  getEffectiveLeagueData: mocks.getEffectiveLeagueData,
}));

vi.mock("@/lib/predictions/repository", () => ({
  getKickoff: mocks.getKickoff,
  savePrediction: mocks.savePrediction,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/security/rate-limit", () => ({
  checkMutationLimit: mocks.checkMutationLimit,
}));

import { savePredictionAction } from "../app/pronostics/actions";

const MATCH = {
  id: "w1-1-2",
  week: 1,
  coachAId: 1,
  coachBId: 2,
  status: "scheduled",
};

describe("savePredictionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({ id: "user-1" });
    mocks.getEffectiveLeagueData.mockResolvedValue({ matches: [MATCH] });
    mocks.getKickoff.mockResolvedValue(null);
    mocks.savePrediction.mockResolvedValue(undefined);
    mocks.checkMutationLimit.mockResolvedValue(true);
  });

  it("requires authentication before loading league data", async () => {
    mocks.getSessionUser.mockResolvedValue(null);

    expect(await savePredictionAction("w1-1-2", 1)).toEqual({
      ok: false,
      error: fr.predictions.errors.loginRequired,
    });
    expect(mocks.getEffectiveLeagueData).not.toHaveBeenCalled();
  });

  it("rejects invalid picks and unknown matches", async () => {
    expect(await savePredictionAction("w1-1-2", 999)).toEqual({
      ok: false,
      error: fr.predictions.errors.invalidPick,
    });
    expect(await savePredictionAction("unknown", 1)).toEqual({
      ok: false,
      error: fr.predictions.errors.matchNotFound,
    });
    expect(mocks.savePrediction).not.toHaveBeenCalled();
  });

  it("locks a scheduled match whose kickoff has passed", async () => {
    mocks.getKickoff.mockResolvedValue(new Date("2020-01-01T00:00:00Z"));

    expect(await savePredictionAction("w1-1-2", 1)).toEqual({
      ok: false,
      error: fr.predictions.errors.locked,
    });
    expect(mocks.savePrediction).not.toHaveBeenCalled();
  });

  it("locks a match marked played by an admin override", async () => {
    mocks.getEffectiveLeagueData.mockResolvedValue({
      matches: [{ ...MATCH, status: "played" }],
    });

    expect(await savePredictionAction("w1-1-2", 1)).toEqual({
      ok: false,
      error: fr.predictions.errors.locked,
    });
    expect(mocks.getEffectiveLeagueData).toHaveBeenCalledTimes(1);
    expect(mocks.savePrediction).not.toHaveBeenCalled();
  });

  it("saves a prediction for an open match and revalidates /pronostics", async () => {
    expect(await savePredictionAction("w1-1-2", 2)).toEqual({ ok: true });
    expect(mocks.savePrediction).toHaveBeenCalledWith("user-1", "w1-1-2", 2);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/pronostics");
  });

  it("returns a rate-limit error without saving a prediction when throttled", async () => {
    mocks.checkMutationLimit.mockResolvedValueOnce(false);

    expect(await savePredictionAction("w1-1-2", 2)).toEqual({
      ok: false,
      error: fr.errors.rateLimited,
    });
    expect(mocks.checkMutationLimit).toHaveBeenCalledWith("user-1");
    expect(mocks.savePrediction).not.toHaveBeenCalled();
  });
});
