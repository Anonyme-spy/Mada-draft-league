import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  query: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
  revalidateTag: mocks.revalidateTag,
}));

vi.mock("@/lib/db/pool", () => ({
  getDb: mocks.getDb,
}));

const proposalRow = {
  id: "7",
  userId: "user-1",
  coachId: "3",
  type: "free_agency",
  pokemonOut: "Gardevoir",
  pokemonIn: "Gholdengo",
  otherCoachId: "5",
  notes: null,
  status: "pending",
  createdAt: new Date("2026-12-28T00:00:00Z"),
  reviewedBy: null,
  reviewedAt: null,
};

const mappedProposal = {
  ...proposalRow,
  id: 7,
  coachId: 3,
  otherCoachId: 5,
};

import {
  listTransactionProposals,
  createTransactionProposal,
  reviewTransactionProposal,
} from "../lib/league/transactions-repo";

describe("transactions repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DATABASE_URL", "postgres://test");
    mocks.getDb.mockReturnValue({ query: mocks.query });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("lists and maps cached proposal rows", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [proposalRow] });

    await expect(listTransactionProposals()).resolves.toEqual([mappedProposal]);
    expect(mocks.query).toHaveBeenCalledWith(
      expect.stringContaining("FROM transaction_proposals")
    );
  });

  it("returns [] without a database connection", async () => {
    vi.stubEnv("DATABASE_URL", "");

    await expect(listTransactionProposals()).resolves.toEqual([]);
    expect(mocks.getDb).not.toHaveBeenCalled();
  });

  it("invalidates the proposals tag after insert", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [proposalRow] });

    await expect(
      createTransactionProposal({
        userId: "user-1",
        coachId: 3,
        type: "free_agency",
        pokemonOut: "Gardevoir",
        pokemonIn: "Gholdengo",
      })
    ).resolves.toEqual(mappedProposal);
    expect(mocks.revalidateTag).toHaveBeenCalledWith("proposals", {
      expire: 0,
    });
  });

  it("invalidates the proposals tag after a successful review", async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{ ...proposalRow, status: "approved" }],
    });

    await expect(
      reviewTransactionProposal({
        id: 7,
        status: "approved",
        reviewedBy: "admin@example.com",
      })
    ).resolves.toEqual({ ...mappedProposal, status: "approved" });
    expect(mocks.revalidateTag).toHaveBeenCalledWith("proposals", {
      expire: 0,
    });
  });

  it("does not invalidate when review updates no row", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [] });

    await expect(
      reviewTransactionProposal({
        id: 7,
        status: "approved",
        reviewedBy: "admin@example.com",
      })
    ).resolves.toBeNull();
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
  });
});
