import { beforeEach, describe, expect, it, vi } from "vitest";
import { fr } from "../lib/i18n/fr";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  listCoachLinksForUser: vi.fn(),
  getLeagueData: vi.fn(),
  createTransactionProposal: vi.fn(),
  revalidatePath: vi.fn(),
  checkMutationLimit: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: mocks.getSessionUser,
}));

vi.mock("@/lib/coach-links/repository", () => ({
  listCoachLinksForUser: mocks.listCoachLinksForUser,
}));

vi.mock("@/lib/league/data", () => ({
  getLeagueData: mocks.getLeagueData,
}));

vi.mock("@/lib/league/transactions-repo", () => ({
  createTransactionProposal: mocks.createTransactionProposal,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/security/rate-limit", () => ({
  checkMutationLimit: mocks.checkMutationLimit,
}));

import { proposeTransactionAction } from "../app/transactions/actions";

describe("proposeTransactionAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getSessionUser.mockResolvedValue({
      id: "user-1",
      email: "coach@example.com",
      name: "Coach",
      image: null,
    });
    mocks.listCoachLinksForUser.mockResolvedValue([
      {
        id: 10,
        userId: "user-1",
        coachId: 3,
        discordAccountId: "123",
        status: "approved",
        requestedAt: new Date(),
        reviewedBy: "admin",
        reviewedAt: new Date(),
      },
    ]);
    mocks.getLeagueData.mockResolvedValue({
      league: { pointsBudget: 100 },
      coaches: [
        { id: 3, name: "Coach A", teamName: "Team A", slug: "coach-a", faRemaining: 2 },
        { id: 5, name: "Coach B", teamName: "Team B", slug: "coach-b", faRemaining: 2 },
      ],
      rosters: {
        "3": [
          {
            coachId: 3,
            round: 1,
            cost: 10,
            pokemon: { displayName: "Gardevoir", spriteId: "gardevoir", types: [] },
            isMegaCaptain: false,
          },
        ],
        "5": [
          {
            coachId: 5,
            round: 1,
            cost: 20,
            pokemon: { displayName: "Kingambit", spriteId: "kingambit", types: [] },
            isMegaCaptain: false,
          },
        ],
      },
      draftPool: [
        { pokemon: "Gholdengo", cost: 8 },
        { pokemon: "Bannedmon", cost: 99 },
      ],
    });
    mocks.createTransactionProposal.mockResolvedValue({ id: 1 });
    mocks.checkMutationLimit.mockResolvedValue(true);
  });

  it("creates a free agency proposal for an approved coach and revalidates", async () => {
    const result = await proposeTransactionAction({
      type: "free_agency",
      pokemonOut: "  Gardevoir ",
      pokemonIn: " Gholdengo ",
      otherCoachId: 5,
      notes: "  Swap 12 pts  ",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.createTransactionProposal).toHaveBeenCalledWith({
      userId: "user-1",
      coachId: 3,
      type: "free_agency",
      pokemonOut: "Gardevoir",
      pokemonIn: "Gholdengo",
      otherCoachId: null,
      notes: "Swap 12 pts",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/transactions");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("validates trade partner and creates a trade proposal", async () => {
    const sameCoach = await proposeTransactionAction({
      type: "trade",
      pokemonOut: "Gardevoir",
      pokemonIn: "Kingambit",
      otherCoachId: 3,
    });
    expect(sameCoach.ok).toBe(false);

    const unknownCoach = await proposeTransactionAction({
      type: "trade",
      pokemonOut: "Gardevoir",
      pokemonIn: "Kingambit",
      otherCoachId: 99,
    });
    expect(unknownCoach.ok).toBe(false);

    const validTrade = await proposeTransactionAction({
      type: "trade",
      pokemonOut: "Gardevoir",
      pokemonIn: "Kingambit",
      otherCoachId: 5,
      notes: "   ",
    });
    expect(validTrade).toEqual({ ok: true });
    expect(mocks.createTransactionProposal).toHaveBeenCalledWith({
      userId: "user-1",
      coachId: 3,
      type: "trade",
      pokemonOut: "Gardevoir",
      pokemonIn: "Kingambit",
      otherCoachId: 5,
      notes: null,
    });
  });

  it("rejects invalid free agency and trade proposals", async () => {
    const cases = [
      { type: "free_agency" as const, pokemonOut: "Mewtwo", pokemonIn: "Gholdengo" },
      { type: "free_agency" as const, pokemonOut: "Gardevoir", pokemonIn: "Bannedmon" },
      { type: "free_agency" as const, pokemonOut: "Gardevoir", pokemonIn: "Missingno" },
      { type: "free_agency" as const, pokemonOut: "Gardevoir", pokemonIn: "Kingambit" },
      { type: "trade" as const, pokemonOut: "Gardevoir", pokemonIn: "Gholdengo", otherCoachId: 5 },
    ];
    for (const input of cases) {
      expect((await proposeTransactionAction(input)).ok).toBe(false);
    }

    mocks.getLeagueData.mockResolvedValueOnce({
      league: { pointsBudget: 5 },
      coaches: [{ id: 3, name: "Coach A", teamName: "Team A", slug: "coach-a", faRemaining: 1 }],
      rosters: {
        "3": [
          {
            coachId: 3,
            round: 1,
            cost: 10,
            pokemon: { displayName: "Gardevoir", spriteId: "gardevoir", types: [] },
            isMegaCaptain: false,
          },
        ],
      },
      draftPool: [{ pokemon: "Gholdengo", cost: 8 }],
    });
    expect(
      (
        await proposeTransactionAction({
          type: "free_agency",
          pokemonOut: "Gardevoir",
          pokemonIn: "Gholdengo",
        })
      ).ok
    ).toBe(false);

    mocks.getLeagueData.mockResolvedValueOnce({
      league: { pointsBudget: 100 },
      coaches: [{ id: 3, name: "Coach A", teamName: "Team A", slug: "coach-a", faRemaining: 2 }],
      rosters: {
        "3": [
          {
            coachId: 3,
            round: 1,
            cost: 10,
            pokemon: { displayName: "Gardevoir", spriteId: "gardevoir", types: [] },
            isMegaCaptain: false,
          },
        ],
      },
    });
    expect(
      (
        await proposeTransactionAction({
          type: "free_agency",
          pokemonOut: "Gardevoir",
          pokemonIn: "Gholdengo",
        })
      ).ok
    ).toBe(false);

    mocks.getLeagueData.mockResolvedValueOnce({
      league: { pointsBudget: 100 },
      coaches: [{ id: 3, name: "Coach A", teamName: "Team A", slug: "coach-a", faRemaining: 2 }],
      rosters: {},
      draftPool: [],
    });
    expect(
      (
        await proposeTransactionAction({
          type: "free_agency",
          pokemonOut: "Gardevoir",
          pokemonIn: "Gholdengo",
        })
      ).ok
    ).toBe(false);

    expect(mocks.createTransactionProposal).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated users, non-approved coaches, and empty fields", async () => {
    mocks.getSessionUser.mockResolvedValueOnce(null);
    expect(
      await proposeTransactionAction({
        type: "free_agency",
        pokemonOut: "A",
        pokemonIn: "B",
      })
    ).toEqual({
      ok: false,
      error: "Vous devez être connecté pour proposer une transaction.",
    });

    mocks.listCoachLinksForUser.mockResolvedValueOnce([
      { id: 1, userId: "user-1", coachId: 3, status: "pending" },
    ]);
    const notApproved = await proposeTransactionAction({
      type: "free_agency",
      pokemonOut: "A",
      pokemonIn: "B",
    });
    expect(notApproved.ok).toBe(false);

    const emptyOut = await proposeTransactionAction({
      type: "free_agency",
      pokemonOut: "   ",
      pokemonIn: "B",
    });
    expect(emptyOut.ok).toBe(false);

    expect(mocks.createTransactionProposal).not.toHaveBeenCalled();
  });

  it("returns a rate-limit error without creating a proposal when throttled", async () => {
    mocks.checkMutationLimit.mockResolvedValueOnce(false);

    expect(
      await proposeTransactionAction({
        type: "free_agency",
        pokemonOut: "Gardevoir",
        pokemonIn: "Gholdengo",
      })
    ).toEqual({ ok: false, error: fr.errors.rateLimited });
    expect(mocks.checkMutationLimit).toHaveBeenCalledWith("user-1");
    expect(mocks.createTransactionProposal).not.toHaveBeenCalled();
  });
});
