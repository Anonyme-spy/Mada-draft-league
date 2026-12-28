import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DRAFTBOT_SIGNATURE_HEADER,
  DRAFTBOT_TIMESTAMP_HEADER,
  signDraftBotBody,
} from "../lib/webhook/draftbot";

const mocks = vi.hoisted(() => ({
  refreshLeagueData: vi.fn(),
  afterCallbacks: [] as Array<() => Promise<unknown> | unknown>,
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: vi.fn((cb: () => Promise<unknown> | unknown) => {
      mocks.afterCallbacks.push(cb);
    }),
  };
});

vi.mock("@/lib/league/revalidate", () => ({
  refreshLeagueData: mocks.refreshLeagueData,
}));

import { POST } from "../app/api/revalidate/route";

function bearerRequest(token?: string): Request {
  const headers = new Headers();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers,
  });
}

function draftBotRequest(body: string, secret = "draftbot-secret", ts = Math.floor(Date.now() / 1000)): Request {
  const raw = Buffer.from(body, "utf8");
  const timestamp = String(ts);
  const headers = new Headers({
    "content-type": "application/json",
    [DRAFTBOT_TIMESTAMP_HEADER]: timestamp,
    [DRAFTBOT_SIGNATURE_HEADER]: signDraftBotBody(secret, timestamp, raw),
  });
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers,
    body: raw,
  });
}

const refreshResult = {
  source: "google-sheets",
  updatedAt: "2026-12-26T12:00:00.000Z",
};

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.afterCallbacks.length = 0;
    vi.stubEnv("DRAFTBOT_WEBHOOK_SECRET", "draftbot-secret");
    vi.stubEnv("REVALIDATE_SECRET", "sheet-secret");
    vi.stubEnv("CRON_SECRET", "cron-secret");
    mocks.refreshLeagueData.mockResolvedValue(refreshResult);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects missing, wrong, or unconfigured Bearer secrets", async () => {
    for (const token of [undefined, "wrong-secret"]) {
      const res = await POST(bearerRequest(token));
      expect(res.status).toBe(401);
    }

    vi.stubEnv("REVALIDATE_SECRET", "");
    vi.stubEnv("CRON_SECRET", "");
    expect((await POST(bearerRequest("sheet-secret"))).status).toBe(401);
    expect(mocks.refreshLeagueData).not.toHaveBeenCalled();
  });

  it.each([
    ["sheet updater", "sheet-secret"],
    ["Vercel schedule", "cron-secret"],
  ])("refreshes data for the %s", async (_label, token) => {
    const res = await POST(bearerRequest(token));

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      revalidated: true,
      source: refreshResult.source,
      updatedAt: refreshResult.updatedAt,
    });
    expect(mocks.refreshLeagueData).toHaveBeenCalledTimes(1);
  });

  it("accepts a signed DraftBot webhook, responds immediately, and refreshes via after()", async () => {
    const payload = JSON.stringify({
      version: 1,
      event: "sheet_changed",
      pool: "A",
      sent_at: "2026-12-28T06:00:10Z",
    });

    const res = await POST(draftBotRequest(payload));

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      accepted: true,
      event: "sheet_changed",
      pool: "A",
    });
    expect(mocks.refreshLeagueData).not.toHaveBeenCalled();
    expect(mocks.afterCallbacks).toHaveLength(1);

    await mocks.afterCallbacks[0]!();
    expect(mocks.refreshLeagueData).toHaveBeenCalledTimes(1);
  });

  it("rejects DraftBot webhooks with bad signatures or stale timestamps", async () => {
    const payload = JSON.stringify({ version: 1, event: "sheet_changed", pool: "A" });
    const badSig = await POST(draftBotRequest(payload, "wrong-secret"));
    expect(badSig.status).toBe(401);

    const stale = await POST(
      draftBotRequest(payload, "draftbot-secret", Math.floor(Date.now() / 1000) - 600)
    );
    expect(stale.status).toBe(401);
    expect(mocks.afterCallbacks).toHaveLength(0);
    expect(mocks.refreshLeagueData).not.toHaveBeenCalled();
  });

  it.each([
    ["non-JSON", "{not-json"],
    ["empty", ""],
  ])("accepts a validly signed %s body with null metadata and still refreshes", async (_label, body) => {
    const res = await POST(draftBotRequest(body));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      accepted: true,
      event: null,
      pool: null,
    });
    expect(mocks.afterCallbacks).toHaveLength(1);
    expect(mocks.refreshLeagueData).not.toHaveBeenCalled();

    await mocks.afterCallbacks[0]!();
    expect(mocks.refreshLeagueData).toHaveBeenCalledTimes(1);
  });

  it("rejects missing secret or stale timestamp before reading the body", async () => {
    const arrayBufferSpy = vi.spyOn(Request.prototype, "arrayBuffer");
    try {
      vi.stubEnv("DRAFTBOT_WEBHOOK_SECRET", "");
      expect((await POST(draftBotRequest("{}"))).status).toBe(401);

      vi.stubEnv("DRAFTBOT_WEBHOOK_SECRET", "   ");
      expect((await POST(draftBotRequest("{}"))).status).toBe(401);

      vi.stubEnv("DRAFTBOT_WEBHOOK_SECRET", "draftbot-secret");
      const stale = await POST(
        draftBotRequest("{}", "draftbot-secret", Math.floor(Date.now() / 1000) - 600)
      );
      expect(stale.status).toBe(401);
      expect(arrayBufferSpy).not.toHaveBeenCalled();
    } finally {
      arrayBufferSpy.mockRestore();
    }
  });
});
