import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  query: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
}));

vi.mock("@/lib/db/pool", () => ({
  getDb: mocks.getDb,
}));

vi.mock("@/lib/auth/server", () => ({
  auth: {
    handler: () => ({ GET: mocks.get, POST: mocks.post }),
  },
}));

import { GET, POST } from "../app/api/auth/[...path]/route";
import { AUTH_ATTEMPT_LIMIT, AUTH_READ_LIMIT } from "../lib/security/rate-limit";

const NOW = Date.UTC(2026, 11, 28, 12, 0, 0);
const WINDOW_MS = 60_000;

let windows: Map<string, number>;

function fakeQuery(sql: string, params: unknown[] = []) {
  if (sql.includes("INSERT INTO rate_limit_windows")) {
    const [scope, key, startSec] = params as [string, string, number];
    const id = `${scope}|${key}|${startSec * 1000}`;
    const hits = (windows.get(id) ?? 0) + 1;
    windows.set(id, hits);
    return Promise.resolve({
      rows: [{ hits, expires_at: new Date(startSec * 1000 + WINDOW_MS) }],
    });
  }
  return Promise.resolve({ rows: [] });
}

function authRequest(path: string, ip: string, method = "POST"): Request {
  return new Request(`https://example.invalid/api/auth/${path}`, {
    method,
    headers: { "x-real-ip": ip },
  });
}

function routeContext(path: string) {
  return { params: Promise.resolve({ path: path.split("/") }) };
}

describe("/api/auth/[...path] rate limiting", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.clearAllMocks();
    windows = new Map();
    mocks.getDb.mockReturnValue({ query: mocks.query });
    mocks.query.mockImplementation(fakeQuery);
    mocks.get.mockResolvedValue(new Response("session", { status: 200 }));
    mocks.post.mockResolvedValue(new Response("sign-in", { status: 200 }));
    vi.spyOn(Math, "random").mockReturnValue(0.99);
  });

  it("returns 429 with Retry-After after repeated auth attempts from one IP", async () => {
    for (let i = 0; i < AUTH_ATTEMPT_LIMIT; i++) {
      const res = await POST(
        authRequest("sign-in/social", "203.0.113.10"),
        routeContext("sign-in/social")
      );
      expect(res.status).toBe(200);
    }

    const denied = await POST(
      authRequest("sign-in/social", "203.0.113.10"),
      routeContext("sign-in/social")
    );
    expect(denied.status).toBe(429);
    expect(Number(denied.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(Number(denied.headers.get("retry-after"))).toBeLessThanOrEqual(60);
    expect(mocks.post).toHaveBeenCalledTimes(AUTH_ATTEMPT_LIMIT);
  });

  it("isolates limits by IP and by path scope", async () => {
    for (let i = 0; i < AUTH_ATTEMPT_LIMIT; i++) {
      await POST(
        authRequest("sign-in/social", "203.0.113.10"),
        routeContext("sign-in/social")
      );
    }

    expect(
      (
        await POST(
          authRequest("sign-in/social", "203.0.113.11"),
          routeContext("sign-in/social")
        )
      ).status
    ).toBe(200);
    expect(
      (
        await GET(
          authRequest("get-session", "203.0.113.10", "GET"),
          routeContext("get-session")
        )
      ).status
    ).toBe(200);
  });

  it("still bounds read-only auth polling with a generous limit", async () => {
    for (let i = 0; i < AUTH_READ_LIMIT; i++) {
      const res = await GET(
        authRequest("get-session", "203.0.113.10", "GET"),
        routeContext("get-session")
      );
      expect(res.status).toBe(200);
    }
    const denied = await GET(
      authRequest("get-session", "203.0.113.10", "GET"),
      routeContext("get-session")
    );
    expect(denied.status).toBe(429);
    expect(denied.headers.has("retry-after")).toBe(true);
  });

  it("uses the decoded route param, not the encoded URL, to classify auth attempts", async () => {
    for (let i = 0; i < AUTH_ATTEMPT_LIMIT; i++) {
      const res = await POST(
        authRequest("%73ign-in/email", "203.0.113.10"),
        routeContext("sign-in/email")
      );
      expect(res.status).toBe(200);
    }

    const denied = await POST(
      authRequest("%73ign-in/email", "203.0.113.10"),
      routeContext("sign-in/email")
    );
    expect(denied.status).toBe(429);
    expect(Number(denied.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(mocks.post).toHaveBeenCalledTimes(AUTH_ATTEMPT_LIMIT);
  });

  it("treats non-GET requests to unlisted auth endpoints as attempts", async () => {
    for (let i = 0; i < AUTH_ATTEMPT_LIMIT; i++) {
      const res = await POST(
        authRequest("change-password", "203.0.113.10"),
        routeContext("change-password")
      );
      expect(res.status).toBe(200);
    }

    const denied = await POST(
      authRequest("change-password", "203.0.113.10"),
      routeContext("change-password")
    );
    expect(denied.status).toBe(429);
    expect(denied.headers.get("retry-after")).toBeTruthy();
    expect(mocks.post).toHaveBeenCalledTimes(AUTH_ATTEMPT_LIMIT);
  });

  it("fails open when the rate limit table does not exist", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.query.mockRejectedValue(
      Object.assign(new Error("relation does not exist"), { code: "42P01" })
    );

    const res = await POST(
      authRequest("sign-in/social", "203.0.113.10"),
      routeContext("sign-in/social")
    );
    expect(res.status).toBe(200);
    expect(mocks.post).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();
  });
});
