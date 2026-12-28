import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  query: vi.fn(),
}));

vi.mock("@/lib/db/pool", () => ({
  getDb: mocks.getDb,
}));

import { updateProfile } from "../lib/profiles/repository";

describe("updateProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getDb.mockReturnValue({ query: mocks.query });
    mocks.query.mockResolvedValue({
      rows: [
        {
          userId: "user-1",
          displayName: "Name",
          bio: null,
          favoritePokemon: null,
          favoriteCoachId: null,
          showdownUsername: null,
          notifyPredictions: false,
          notifyTransactions: true,
          updatedAt: new Date(),
        },
      ],
    });
  });

  it("leaves stored notification columns untouched on insert and conflict update", async () => {
    const profile = await updateProfile(
      "user-1",
      "Name",
      null,
      null,
      null,
      null
    );

    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql.split("RETURNING")[0]).not.toMatch(
      /notify_predictions|notify_transactions/
    );
    expect(params).toEqual(["user-1", "Name", null, null, null, null]);
    expect(profile.notifyPredictions).toBe(false);
    expect(profile.notifyTransactions).toBe(true);
  });
});
