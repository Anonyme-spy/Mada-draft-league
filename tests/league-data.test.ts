import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchGoogleSheetGrid: vi.fn(),
  fetchPublicXlsxGrid: vi.fn(),
  loadXlsxFixture: vi.fn(),
  cacheClears: [] as Array<() => void>,
}));

vi.mock("next/cache", () => ({
  unstable_cache: <T extends () => Promise<unknown>>(fn: T) => {
    let cached: { value: unknown } | null = null;
    mocks.cacheClears.push(() => {
      cached = null;
    });
    return async () => {
      if (cached) return cached.value;
      const value = await fn();
      cached = { value };
      return value;
    };
  },
}));

vi.mock("@/lib/sheet/google-api", () => ({
  fetchGoogleSheetGrid: mocks.fetchGoogleSheetGrid,
  fetchPublicXlsxGrid: mocks.fetchPublicXlsxGrid,
}));

vi.mock("@/lib/sheet/parser", () => ({
  parseSheetGrid: (grid: unknown, source: string) => ({ ...(grid as object), source }),
}));

vi.mock("@/lib/sheet/xlsx-fixture", () => ({
  loadXlsxFixture: mocks.loadXlsxFixture,
}));

describe("getLeagueData", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mocks.cacheClears.length = 0;
    vi.stubEnv("GOOGLE_SHEETS_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws on production cold-start failure without loading the fixture or caching the failure", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.fetchGoogleSheetGrid.mockRejectedValueOnce(new Error("Sheets timeout"));

    const { getLeagueData } = await import("../lib/league/data");
    await expect(getLeagueData()).rejects.toThrow("Sheets timeout");
    expect(mocks.loadXlsxFixture).not.toHaveBeenCalled();

    mocks.fetchGoogleSheetGrid.mockResolvedValueOnce({ live: true });
    await expect(getLeagueData()).resolves.toEqual({
      live: true,
      source: "google-sheets",
    });
  });

  it("falls back to the local fixture outside production", async () => {
    mocks.fetchGoogleSheetGrid.mockRejectedValueOnce(new Error("offline"));
    mocks.loadXlsxFixture.mockReturnValueOnce({ fixture: true });

    const { getLeagueData } = await import("../lib/league/data");
    await expect(getLeagueData()).resolves.toEqual({
      fixture: true,
      source: "fixture",
    });
    expect(mocks.loadXlsxFixture).toHaveBeenCalledTimes(1);
  });

  it("serves last good live data on a later cache miss failure without loading the fixture", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.fetchGoogleSheetGrid.mockResolvedValueOnce({ live: true });

    const { getLeagueData } = await import("../lib/league/data");
    await expect(getLeagueData()).resolves.toEqual({
      live: true,
      source: "google-sheets",
    });

    mocks.cacheClears[0]!();
    mocks.fetchGoogleSheetGrid.mockRejectedValueOnce(new Error("Sheets timeout"));
    await expect(getLeagueData()).resolves.toEqual({
      live: true,
      source: "google-sheets",
    });
    expect(mocks.loadXlsxFixture).not.toHaveBeenCalled();
  });
});
