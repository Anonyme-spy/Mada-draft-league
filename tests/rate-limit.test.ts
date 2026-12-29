import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  query: vi.fn(),
  headers: vi.fn(),
}));

vi.mock("@/lib/db/pool", () => ({
  getDb: mocks.getDb,
}));

vi.mock("next/headers", () => ({
  headers: mocks.headers,
}));

import {
  checkMutationLimit,
  checkRateLimit,
  getClientIp,
  MUTATION_LIMIT,
} from "../lib/security/rate-limit";

type WindowRow = {
  scope: string;
  window_key: string;
  startMs: number;
  hits: number;
  expiresMs: number;
};

let windows: Map<string, WindowRow>;

function fakeQuery(sql: string, params: unknown[] = []) {
  if (sql.includes("INSERT INTO rate_limit_windows")) {
    const [scope, key, startSec, expiresSec] = params as [
      string,
      string,
      number,
      number,
    ];
    const startMs = startSec * 1000;
    const expiresMs = expiresSec * 1000;
    const id = `${scope}|${key}|${startMs}`;
    const existing = windows.get(id);
    const hits = existing ? existing.hits + 1 : 1;
    windows.set(id, {
      scope,
      window_key: key,
      startMs,
      hits,
      expiresMs,
    });
    return Promise.resolve({
      rows: [{ hits, expires_at: new Date(expiresMs) }],
    });
  }
  if (sql.includes("DELETE FROM rate_limit_windows")) {
    for (const [id, row] of windows) {
      if (row.expiresMs < Date.now() - 60_000) windows.delete(id);
    }
    return Promise.resolve({ rows: [] });
  }
  return Promise.reject(new Error(`unexpected SQL: ${sql}`));
}

const NOW = Date.UTC(2026, 11, 28, 12, 0, 0);
const WINDOW_MS = 60_000;

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    windows = new Map();
    mocks.getDb.mockReturnValue({ query: mocks.query });
    mocks.query.mockImplementation(fakeQuery);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
  });

  it("allows requests up to the limit and denies the next one with Retry-After", async () => {
    const options = {
      scope: "auth-attempt" as const,
      key: "ip:203.0.113.10",
      limit: 3,
      windowMs: WINDOW_MS,
      now: NOW,
    };

    expect(await checkRateLimit(options)).toEqual({
      allowed: true,
      retryAfterSeconds: 0,
    });
    expect(await checkRateLimit(options)).toEqual({
      allowed: true,
      retryAfterSeconds: 0,
    });
    expect(await checkRateLimit(options)).toEqual({
      allowed: true,
      retryAfterSeconds: 0,
    });

    const denied = await checkRateLimit(options);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterSeconds).toBeGreaterThan(0);
    expect(denied.retryAfterSeconds).toBeLessThanOrEqual(60);
    expect(windows.size).toBe(1);
  });

  it("isolates limits by key and by scope", async () => {
    const base = { limit: 1, windowMs: WINDOW_MS, now: NOW };
    expect(
      (await checkRateLimit({ ...base, scope: "auth-attempt", key: "ip:1.1.1.1" }))
        .allowed
    ).toBe(true);
    expect(
      (await checkRateLimit({ ...base, scope: "auth-attempt", key: "ip:1.1.1.1" }))
        .allowed
    ).toBe(false);
    expect(
      (await checkRateLimit({ ...base, scope: "auth-attempt", key: "ip:2.2.2.2" }))
        .allowed
    ).toBe(true);
    expect(
      (await checkRateLimit({ ...base, scope: "auth-read", key: "ip:1.1.1.1" }))
        .allowed
    ).toBe(true);
    expect(
      (await checkRateLimit({ ...base, scope: "mutation", key: "user:42" }))
        .allowed
    ).toBe(true);
  });

  it("resets the counter once the fixed window expires", async () => {
    const options = {
      scope: "mutation" as const,
      key: "user:42",
      limit: 1,
      windowMs: WINDOW_MS,
      now: NOW,
    };

    expect((await checkRateLimit(options)).allowed).toBe(true);
    expect((await checkRateLimit(options)).allowed).toBe(false);

    const nextWindow = await checkRateLimit({
      ...options,
      now: NOW + WINDOW_MS,
    });
    expect(nextWindow.allowed).toBe(true);
    expect(nextWindow.retryAfterSeconds).toBe(0);
    expect(windows.size).toBe(2);
  });

  it("fails open with a server-side error log when the table is missing (42P01)", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const pgError = Object.assign(new Error("relation does not exist"), {
      code: "42P01",
    });
    mocks.query.mockRejectedValueOnce(pgError);

    expect(
      await checkRateLimit({
        scope: "auth-attempt",
        key: "ip:203.0.113.10",
        limit: 1,
        windowMs: WINDOW_MS,
        now: NOW,
      })
    ).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0]?.join(" ")).toContain("42P01");
    expect(errorSpy.mock.calls[0]?.join(" ")).not.toContain("203.0.113.10");
  });

  it("fails open when the database pool cannot be created", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getDb.mockImplementationOnce(() => {
      throw new Error("DATABASE_URL is not set in environment.");
    });

    expect(
      await checkRateLimit({
        scope: "mutation",
        key: "user:42",
        limit: 1,
        windowMs: WINDOW_MS,
        now: NOW,
      })
    ).toEqual({ allowed: true, retryAfterSeconds: 0 });
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0]?.join(" ")).not.toContain("DATABASE_URL");
  });

  it("cleans up expired windows opportunistically without failing the request", async () => {
    vi.mocked(Math.random).mockReturnValue(0.01);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.query.mockImplementation(async (sql: string, params: unknown[]) => {
      if (sql.includes("DELETE FROM rate_limit_windows")) {
        throw Object.assign(new Error("cleanup failed"), { code: "42P01" });
      }
      return fakeQuery(sql, params);
    });

    const result = await checkRateLimit({
      scope: "auth-attempt",
      key: "ip:203.0.113.10",
      limit: 1,
      windowMs: WINDOW_MS,
      now: NOW,
    });

    expect(result.allowed).toBe(true);
    expect(mocks.query).toHaveBeenCalledTimes(2);
    expect(mocks.query.mock.calls[1]?.[0]).toContain(
      "DELETE FROM rate_limit_windows"
    );
    // Allow the detached cleanup promise rejection handler to run.
    await Promise.resolve();
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0]?.join(" ")).toContain("42P01");
  });
});

describe("getClientIp", () => {
  it("prefers Vercel's x-real-ip over spoofable forwarded values", () => {
    const headers = new Headers({
      "x-real-ip": "203.0.113.10",
      "x-forwarded-for": "1.2.3.4, 5.6.7.8",
      "x-client-ip": "9.9.9.9",
    });
    expect(getClientIp(headers)).toBe("203.0.113.10");
  });

  it("falls back to the first forwarded IP and ignores spoofed non-IP values", () => {
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" }))
    ).toBe("198.51.100.7");
    expect(
      getClientIp(
        new Headers({ "x-forwarded-for": "evil-host, 198.51.100.7" })
      )
    ).toBe("198.51.100.7");
    expect(getClientIp(new Headers({ "x-client-ip": "203.0.113.9" }))).toBe(
      "unknown"
    );
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("checkMutationLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    windows = new Map();
    mocks.getDb.mockReturnValue({ query: mocks.query });
    mocks.query.mockImplementation(fakeQuery);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    mocks.headers.mockResolvedValue(
      new Headers({ "x-real-ip": "203.0.113.20" })
    );
  });

  it("limits authenticated users by user id and isolates different users", async () => {
    for (let i = 0; i < MUTATION_LIMIT; i++) {
      expect(await checkMutationLimit("user-1")).toBe(true);
    }
    expect(await checkMutationLimit("user-1")).toBe(false);
    expect(await checkMutationLimit("user-2")).toBe(true);
    expect(
      [...windows.values()].every((row) => row.window_key === "user:user-1" || row.window_key === "user:user-2")
    ).toBe(true);
  });

  it("falls back to the client IP when no user id is available", async () => {
    for (let i = 0; i < MUTATION_LIMIT; i++) {
      expect(await checkMutationLimit(null)).toBe(true);
    }
    expect(await checkMutationLimit(null)).toBe(false);
    expect([...windows.values()][0]?.window_key).toBe("ip:203.0.113.20");
  });
});
