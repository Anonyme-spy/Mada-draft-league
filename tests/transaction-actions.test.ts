import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  listCoachLinksForUser: vi.fn(),
  getLeagueData: vi.fn(),
  createTransactionProposal: vi.fn(),
  revalidatePath: vi.fn(),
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
      coaches: [
        { id: 3, name: "Coach A", teamName: "Team A", slug: "coach-a" },
        { id: 5, name: "Coach B", teamName: "Team B", slug: "coach-b" },
      ],
    });
    mocks.createTransactionProposal.mockResolvedValue({ id: 1 });
  });

  it("creates a free agency proposal for an approved coach and revalidates", async () => {
    const result = await proposeTransactionAction({
      type: "free_agency",
      pokemonOut: "  Gardevoir ",
      pokemonIn: " Kingambit ",
      otherCoachId: 5,
      notes: "  Swap 12 pts  ",
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.createTransactionProposal).toHaveBeenCalledWith({
      userId: "user-1",
      coachId: 3,
      type: "free_agency",
      pokemonOut: "Gardevoir",
      pokemonIn: "Kingambit",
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
});
