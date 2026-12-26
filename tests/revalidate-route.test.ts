import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  refreshLeagueData: vi.fn(),
}));

vi.mock("@/lib/league/revalidate", () => ({
  refreshLeagueData: mocks.refreshLeagueData,
}));

import { POST } from "../app/api/revalidate/route";

function request(token?: string): Request {
  const headers = new Headers();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers,
  });
}

const refreshResult = {
  source: "google-sheets",
  updatedAt: "2026-12-26T12:00:00.000Z",
};

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("REVALIDATE_SECRET", "sheet-secret");
    vi.stubEnv("CRON_SECRET", "cron-secret");
    mocks.refreshLeagueData.mockResolvedValue(refreshResult);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects missing, wrong, or unconfigured secrets", async () => {
    for (const token of [undefined, "wrong-secret"]) {
      const res = await POST(request(token));
      expect(res.status).toBe(401);
    }

    vi.stubEnv("REVALIDATE_SECRET", "");
    vi.stubEnv("CRON_SECRET", "");
    expect((await POST(request("sheet-secret"))).status).toBe(401);
    expect(mocks.refreshLeagueData).not.toHaveBeenCalled();
  });

  it.each([
    ["sheet updater", "sheet-secret"],
    ["Vercel schedule", "cron-secret"],
  ])("refreshes data for the %s", async (_label, token) => {
    const res = await POST(request(token));

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      revalidated: true,
      source: refreshResult.source,
      updatedAt: refreshResult.updatedAt,
    });
    expect(mocks.refreshLeagueData).toHaveBeenCalledTimes(1);
  });
});
