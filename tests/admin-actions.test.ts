import { beforeEach, describe, expect, it, vi } from "vitest";
import { fr } from "../lib/i18n/fr";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  isAdminSessionUser: vi.fn(),
  getLeagueData: vi.fn(),
  getEffectiveLeagueData: vi.fn(),
  upsertKickoff: vi.fn(),
  refreshLeagueData: vi.fn(),
  revalidatePath: vi.fn(),
  reviewTransactionProposal: vi.fn(),
  upsertMatchResultOverride: vi.fn(),
  upsertDraftState: vi.fn(),
  createAnnouncement: vi.fn(),
  deleteAnnouncement: vi.fn(),
  checkMutationLimit: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
  isAdminSessionUser: mocks.isAdminSessionUser,
}));

vi.mock("@/lib/league/data", () => ({
  getLeagueData: mocks.getLeagueData,
  getEffectiveLeagueData: mocks.getEffectiveLeagueData,
}));

vi.mock("@/lib/league/revalidate", () => ({
  refreshLeagueData: mocks.refreshLeagueData,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/predictions/repository", () => ({
  upsertKickoff: mocks.upsertKickoff,
  deleteKickoff: vi.fn(),
}));

vi.mock("@/lib/coach-links/repository", () => ({
  approveCoachLink: vi.fn(),
  rejectCoachLink: vi.fn(),
  revokeCoachLink: vi.fn(),
}));

vi.mock("@/lib/league/transactions-repo", () => ({
  reviewTransactionProposal: mocks.reviewTransactionProposal,
}));

vi.mock("@/lib/league/match-overrides", () => ({
  upsertMatchResultOverride: mocks.upsertMatchResultOverride,
}));

vi.mock("@/lib/league/draft-state", () => ({
  upsertDraftState: mocks.upsertDraftState,
}));

vi.mock("@/lib/league/announcements", () => ({
  createAnnouncement: mocks.createAnnouncement,
  deleteAnnouncement: mocks.deleteAnnouncement,
}));

vi.mock("@/lib/security/rate-limit", () => ({
  checkMutationLimit: mocks.checkMutationLimit,
}));

import {
  createAnnouncementAction,
  deleteAnnouncementAction,
  publishMatchResultAction,
  refreshLeagueDataAction,
  saveKickoffAction,
  reviewTransactionAction,
  updateDraftStateAction,
} from "../app/admin/actions";

describe("admin actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "admin-1",
      email: "admin@example.com",
      name: "Admin",
      image: null,
    });
    mocks.isAdminSessionUser.mockReturnValue(true);
    const league = {
      coaches: [{ id: 1, name: "Coach A", teamName: "Team A" }],
      matches: [
        {
          id: "w1-1-2",
          week: 1,
          coachAId: 1,
          coachBId: 2,
          status: "scheduled",
        },
      ],
    };
    mocks.getLeagueData.mockResolvedValue(league);
    mocks.getEffectiveLeagueData.mockResolvedValue(league);
    mocks.checkMutationLimit.mockResolvedValue(true);
  });

  it("uses effective league data to refuse kickoffs on overridden played matches", async () => {
    mocks.getEffectiveLeagueData.mockResolvedValue({
      matches: [
        {
          id: "w1-1-2",
          week: 1,
          coachAId: 1,
          coachBId: 2,
          status: "played",
        },
      ],
    });

    expect(
      await saveKickoffAction("w1-1-2", "2026-12-30T18:00")
    ).toEqual({
      ok: false,
      error: "Seuls les matchs programmés peuvent recevoir un horaire.",
    });
    expect(mocks.getEffectiveLeagueData).toHaveBeenCalledTimes(1);
    expect(mocks.upsertKickoff).not.toHaveBeenCalled();
  });

  it("saves kickoffs for scheduled matches", async () => {
    expect(
      await saveKickoffAction("w1-1-2", "2026-12-30T18:00")
    ).toEqual({ ok: true });
    expect(mocks.upsertKickoff).toHaveBeenCalledTimes(1);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/pronostics");
  });

  it("denies non-admin callers on every new action", async () => {
    mocks.isAdminSessionUser.mockReturnValue(false);

    expect(await reviewTransactionAction(1, "approved")).toEqual({
      ok: false,
      error: "Accès refusé.",
    });
    expect(
      await publishMatchResultAction({
        matchKey: "w1-1-2",
        scoreA: 2,
        scoreB: 0,
        diffA: 3,
      })
    ).toEqual({ ok: false, error: "Accès refusé." });
    expect(
      await updateDraftStateAction({
        status: "live",
        currentRound: 1,
        currentPick: 1,
        currentCoachId: 1,
      })
    ).toEqual({ ok: false, error: "Accès refusé." });
    expect(
      await createAnnouncementAction({
        title: "Test",
        body: "Body",
        category: "info",
      })
    ).toEqual({ ok: false, error: "Accès refusé." });
    expect(await deleteAnnouncementAction(1)).toEqual({
      ok: false,
      error: "Accès refusé.",
    });
  });

  it("reviews pending transactions and revalidates /admin and /transactions", async () => {
    mocks.reviewTransactionProposal.mockResolvedValueOnce({ id: 5 });

    const res = await reviewTransactionAction(5, "approved");
    expect(res).toEqual({ ok: true });
    expect(mocks.reviewTransactionProposal).toHaveBeenCalledWith({
      id: 5,
      status: "approved",
      reviewedBy: "admin@example.com",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/transactions");
  });

  it("publishes match result overrides and revalidates affected routes", async () => {
    mocks.upsertMatchResultOverride.mockResolvedValueOnce({});

    const badUrl = await publishMatchResultAction({
      matchKey: "w1-1-2",
      scoreA: 2,
      scoreB: 1,
      diffA: 1,
      replayUrl: "javascript:alert(1)",
    });
    expect(badUrl.ok).toBe(false);

    const res = await publishMatchResultAction({
      matchKey: "w1-1-2",
      scoreA: 2,
      scoreB: 1,
      diffA: 2,
      replayUrl: "https://replay.pokemonshowdown.com/gen9vgc-1",
    });
    expect(res).toEqual({ ok: true });
    expect(mocks.upsertMatchResultOverride).toHaveBeenCalledWith({
      matchKey: "w1-1-2",
      scoreA: 2,
      scoreB: 1,
      diffA: 2,
      replayUrl: "https://replay.pokemonshowdown.com/gen9vgc-1",
      updatedBy: "admin@example.com",
    });
    for (const path of [
      "/",
      "/matchs",
      "/classement",
      "/coachs",
      "/pronostics",
      "/admin",
    ]) {
      expect(mocks.revalidatePath).toHaveBeenCalledWith(path);
    }
    expect(mocks.revalidatePath).toHaveBeenCalledWith(
      "/coachs/[slug]",
      "page"
    );
  });

  it("updates draft state and revalidates /draft, /, and /admin", async () => {
    mocks.upsertDraftState.mockResolvedValueOnce({});

    const res = await updateDraftStateAction({
      status: "live",
      currentRound: 2,
      currentPick: 15,
      currentCoachId: 1,
    });
    expect(res).toEqual({ ok: true });
    expect(mocks.upsertDraftState).toHaveBeenCalledWith({
      status: "live",
      currentRound: 2,
      currentPick: 15,
      currentCoachId: 1,
      updatedBy: "admin@example.com",
    });
    for (const path of ["/draft", "/", "/admin"]) {
      expect(mocks.revalidatePath).toHaveBeenCalledWith(path);
    }
  });

  it("creates and deletes announcements and revalidates / and /admin", async () => {
    mocks.createAnnouncement.mockResolvedValueOnce({ id: 9 });
    mocks.deleteAnnouncement.mockResolvedValueOnce(true);

    expect(
      await createAnnouncementAction({
        title: "  Playoffs  ",
        body: "  Début samedi  ",
        category: "urgent",
      })
    ).toEqual({ ok: true });
    expect(mocks.createAnnouncement).toHaveBeenCalledWith({
      title: "Playoffs",
      body: "Début samedi",
      category: "urgent",
      createdBy: "admin@example.com",
    });

    expect(await deleteAnnouncementAction(9)).toEqual({ ok: true });
    expect(mocks.deleteAnnouncement).toHaveBeenCalledWith(9);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("refreshes league data from the admin action", async () => {
    mocks.refreshLeagueData.mockResolvedValueOnce(undefined);

    expect(await refreshLeagueDataAction()).toEqual({ ok: true });
    expect(mocks.refreshLeagueData).toHaveBeenCalledTimes(1);
  });

  it("returns a rate-limit error and skips admin mutations when throttled", async () => {
    mocks.checkMutationLimit.mockResolvedValue(false);

    expect(await saveKickoffAction("w1-1-2", "2026-12-30T18:00")).toEqual({
      ok: false,
      error: fr.errors.rateLimited,
    });
    expect(
      await createAnnouncementAction({
        title: "Test",
        body: "Body",
        category: "info",
      })
    ).toEqual({ ok: false, error: fr.errors.rateLimited });
    expect(await deleteAnnouncementAction(1)).toEqual({
      ok: false,
      error: fr.errors.rateLimited,
    });
    expect(await refreshLeagueDataAction()).toEqual({
      ok: false,
      error: fr.errors.rateLimited,
    });
    expect(mocks.checkMutationLimit).toHaveBeenCalledWith("admin-1");
    expect(mocks.upsertKickoff).not.toHaveBeenCalled();
    expect(mocks.createAnnouncement).not.toHaveBeenCalled();
    expect(mocks.deleteAnnouncement).not.toHaveBeenCalled();
    expect(mocks.refreshLeagueData).not.toHaveBeenCalled();
  });
});
