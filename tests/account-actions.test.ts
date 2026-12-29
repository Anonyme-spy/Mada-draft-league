import { beforeEach, describe, expect, it, vi } from "vitest";
import { fr } from "../lib/i18n/fr";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getLinkedDiscordAccountId: vi.fn(),
  updateProfile: vi.fn(),
  createCoachLinkRequest: vi.fn(),
  approveCoachLink: vi.fn(),
  getLeagueData: vi.fn(),
  revalidatePath: vi.fn(),
  checkMutationLimit: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
  getLinkedDiscordAccountId: mocks.getLinkedDiscordAccountId,
}));

vi.mock("@/lib/profiles/repository", () => ({
  updateProfile: mocks.updateProfile,
}));

vi.mock("@/lib/coach-links/repository", () => ({
  createCoachLinkRequest: mocks.createCoachLinkRequest,
  approveCoachLink: mocks.approveCoachLink,
}));

vi.mock("@/lib/league/data", () => ({
  getLeagueData: mocks.getLeagueData,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/security/rate-limit", () => ({
  checkMutationLimit: mocks.checkMutationLimit,
}));

import {
  requestCoachLinkAction,
  updateProfileAction,
} from "../app/actions/account";

describe("updateProfileAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      name: "User",
      image: null,
    });
    mocks.getLeagueData.mockResolvedValue({
      coaches: [{ id: 7, name: "Coach", teamName: "Team" }],
    });
    mocks.updateProfile.mockResolvedValue({});
    mocks.checkMutationLimit.mockResolvedValue(true);
  });

  it("normalizes and persists every profile field", async () => {
    const result = await updateProfileAction({
      displayName: "  New Name  ",
      bio: "  Hello there  ",
      favoritePokemon: "  Pikachu  ",
      favoriteCoachId: 7,
      showdownUsername: "  AshKetchum  ",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenCalledWith(
      "user-1",
      "New Name",
      "Hello there",
      "Pikachu",
      7,
      "AshKetchum"
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/compte");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("stores empty optional fields as null without loading league data", async () => {
    const result = await updateProfileAction({
      displayName: "Name",
      bio: "   ",
      favoritePokemon: " ",
      favoriteCoachId: null,
      showdownUsername: " ",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenCalledWith(
      "user-1",
      "Name",
      null,
      null,
      null,
      null
    );
    expect(mocks.getLeagueData).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated, invalid, and unknown-coach updates", async () => {
    mocks.getSessionUser.mockResolvedValueOnce(null);
    expect(
      await updateProfileAction({ displayName: "Name", bio: "" })
    ).toEqual({ ok: false, error: "Vous devez être connecté." });

    expect(
      await updateProfileAction({ displayName: " ", bio: "" })
    ).toEqual({ ok: false, error: "Le nom affiché est requis." });

    expect(
      await updateProfileAction({
        displayName: "Name",
        bio: "",
        favoritePokemon: "x".repeat(61),
      })
    ).toEqual({
      ok: false,
      error: "Le Pokémon favori ne peut pas dépasser 60 caractères.",
    });

    expect(
      await updateProfileAction({
        displayName: "Name",
        bio: "",
        favoriteCoachId: 999,
      })
    ).toEqual({ ok: false, error: "Coach favori invalide." });

    expect(mocks.updateProfile).not.toHaveBeenCalled();
  });

  it("returns a safe error when the database write fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.updateProfile.mockRejectedValueOnce(new Error("db down"));

    expect(
      await updateProfileAction({ displayName: "Name", bio: "" })
    ).toEqual({
      ok: false,
      error: "Une erreur est survenue. Réessayez.",
    });
  });

  it("parses FormData fields and ignores stale notification keys", async () => {
    const fd = new FormData();
    fd.set("displayName", "  Form User  ");
    fd.set("bio", "  Bio text ");
    fd.set("favoritePokemon", " Garchomp ");
    fd.set("favoriteCoachId", "7");
    fd.set("showdownUsername", "  MadaChamp  ");
    fd.set("notifyPredictions", "on");

    const result = await updateProfileAction(fd);
    expect(result).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenCalledWith(
      "user-1",
      "Form User",
      "Bio text",
      "Garchomp",
      7,
      "MadaChamp"
    );

    const fd2 = new FormData();
    fd2.set("displayName", "User 2");
    fd2.set("notifyTransactions", "true");
    expect(await updateProfileAction(fd2)).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenLastCalledWith(
      "user-1",
      "User 2",
      null,
      null,
      null,
      null
    );
  });

  it("never writes notification flags even when passed in object input", async () => {
    const staleInput = {
      displayName: "Name",
      bio: "",
      notifyPredictions: false,
      notifyTransactions: false,
    };
    expect(await updateProfileAction(staleInput)).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenCalledWith(
      "user-1",
      "Name",
      null,
      null,
      null,
      null
    );
  });

  it("returns a rate-limit error without writing when throttled", async () => {
    mocks.checkMutationLimit.mockResolvedValueOnce(false);

    expect(
      await updateProfileAction({ displayName: "Name", bio: "" })
    ).toEqual({ ok: false, error: fr.errors.rateLimited });
    expect(mocks.checkMutationLimit).toHaveBeenCalledWith("user-1");
    expect(mocks.updateProfile).not.toHaveBeenCalled();
  });
});

describe("requestCoachLinkAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      name: "User",
      image: null,
    });
    mocks.getLinkedDiscordAccountId.mockResolvedValue("123456789012345678");
    mocks.getLeagueData.mockResolvedValue({
      coaches: [
        {
          id: 7,
          name: "Coach",
          teamName: "Team",
          discordId: "123456789012345678",
        },
      ],
    });
    mocks.createCoachLinkRequest.mockResolvedValue({
      ok: true,
      link: { id: 10, status: "pending" },
    });
    mocks.approveCoachLink.mockResolvedValue({ ok: true });
  });

  it("auto-approves a request when the Discord ID matches the sheet", async () => {
    expect(await requestCoachLinkAction(7)).toEqual({
      ok: true,
      autoApproved: true,
    });
    expect(mocks.createCoachLinkRequest).toHaveBeenCalledWith({
      userId: "user-1",
      coachId: 7,
      discordAccountId: "123456789012345678",
    });
    expect(mocks.approveCoachLink).toHaveBeenCalledWith(10, "discord-auto-verify");
  });

  it("leaves the link pending when Discord does not match and logs approval failures", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getLinkedDiscordAccountId.mockResolvedValueOnce("999999999999999999");
    expect(await requestCoachLinkAction(7)).toEqual({
      ok: true,
      autoApproved: false,
    });
    expect(mocks.approveCoachLink).not.toHaveBeenCalled();

    mocks.approveCoachLink.mockResolvedValueOnce({
      ok: false,
      error: "conflict",
    });
    expect(await requestCoachLinkAction(7)).toEqual({
      ok: true,
      autoApproved: false,
    });
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("returns a rate-limit error without creating a link when throttled", async () => {
    mocks.checkMutationLimit.mockResolvedValueOnce(false);

    expect(await requestCoachLinkAction(7)).toEqual({
      ok: false,
      error: fr.errors.rateLimited,
    });
    expect(mocks.createCoachLinkRequest).not.toHaveBeenCalled();
  });
});
