import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
  getLeagueData: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/league/data", () => ({
  getLeagueData: mocks.getLeagueData,
}));

import { refreshLeagueData } from "../lib/league/revalidate";

describe("refreshLeagueData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("expires league caches before fetching fresh data immediately", async () => {
    const data = {
      source: "google-sheets" as const,
      updatedAt: "2026-12-26T12:00:00.000Z",
    };
    mocks.getLeagueData.mockResolvedValue(data);

    await expect(refreshLeagueData()).resolves.toBe(data);

    expect(mocks.revalidateTag).toHaveBeenCalledWith("league-data", {
      expire: 0,
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/api/data-status");
    expect(mocks.getLeagueData).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.getLeagueData.mock.invocationCallOrder[0]
    );
  });
});
