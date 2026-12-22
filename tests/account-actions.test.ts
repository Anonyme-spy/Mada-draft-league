import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getLinkedDiscordAccountId: vi.fn(),
  updateProfile: vi.fn(),
  createCoachLinkRequest: vi.fn(),
  getLeagueData: vi.fn(),
  revalidatePath: vi.fn(),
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
}));

vi.mock("@/lib/league/data", () => ({
  getLeagueData: mocks.getLeagueData,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

import { updateProfileAction } from "../app/actions/account";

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
  });

  it("normalizes and persists every profile field", async () => {
    const result = await updateProfileAction({
      displayName: "  New Name  ",
      bio: "  Hello there  ",
      favoritePokemon: "  Pikachu  ",
      favoriteCoachId: 7,
      showdownUsername: "  AshKetchum  ",
      notifyPredictions: false,
      notifyTransactions: true,
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenCalledWith(
      "user-1",
      "New Name",
      "Hello there",
      "Pikachu",
      7,
      "AshKetchum",
      false,
      true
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
      null,
      true,
      true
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

  it("parses FormData checkboxes ('on', 'true', absent) and showdownUsername", async () => {
    const fd = new FormData();
    fd.set("displayName", "  Form User  ");
    fd.set("bio", "  Bio text ");
    fd.set("favoritePokemon", " Garchomp ");
    fd.set("favoriteCoachId", "7");
    fd.set("showdownUsername", "  MadaChamp  ");
    fd.set("notifyPredictions", "on");
    // notifyTransactions omitted (unchecked checkbox -> false)

    const result = await updateProfileAction(fd);
    expect(result).toEqual({ ok: true });
    expect(mocks.updateProfile).toHaveBeenCalledWith(
      "user-1",
      "Form User",
      "Bio text",
      "Garchomp",
      7,
      "MadaChamp",
      true,
      false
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
      null,
      false,
      true
    );
  });
});
