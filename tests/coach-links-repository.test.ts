import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  status: "pending" as string,
  queries: [] as string[],
}));

vi.mock("@/lib/db/pool", () => ({
  getDb: mocks.getDb,
}));

function installDb(status: string) {
  mocks.status = status;
  mocks.queries.length = 0;
  const client = {
    query: vi.fn(async (sql: string) => {
      mocks.queries.push(sql);
      if (sql.includes("FOR UPDATE")) {
        const found = status !== "missing";
        return {
          rows: found ? [{ id: 1, status }] : [],
          rowCount: found ? 1 : 0,
        };
      }
      if (sql.includes("UPDATE coach_links")) return { rows: [], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    }),
    release: vi.fn(),
  };
  mocks.getDb.mockReturnValue({ connect: vi.fn(async () => client) });
  return client;
}

import {
  rejectCoachLink,
  revokeCoachLink,
} from "../lib/coach-links/repository";

describe("rejectCoachLink / revokeCoachLink", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a pending link through one transaction", async () => {
    installDb("pending");

    await expect(rejectCoachLink(1, "admin@example.com")).resolves.toEqual({
      ok: true,
    });

    expect(mocks.queries[0]).toBe("BEGIN");
    expect(mocks.queries[1]).toContain("FOR UPDATE");
    expect(mocks.queries[2]).toContain("SET status = 'rejected'");
    expect(mocks.queries[3]).toBe("COMMIT");
  });

  it("returns invalid_state for an approved link without committing", async () => {
    installDb("approved");

    await expect(rejectCoachLink(1, "admin@example.com")).resolves.toEqual({
      ok: false,
      error: "invalid_state",
    });
    expect(mocks.queries).toContain("ROLLBACK");
    expect(mocks.queries).not.toContain("COMMIT");
  });

  it("revokes an approved link through the same transaction", async () => {
    installDb("approved");

    await expect(revokeCoachLink(1, "admin@example.com")).resolves.toEqual({
      ok: true,
    });
    expect(mocks.queries[0]).toBe("BEGIN");
    expect(mocks.queries[1]).toContain("FOR UPDATE");
    expect(mocks.queries[2]).toContain("SET status = 'rejected'");
    expect(mocks.queries[3]).toBe("COMMIT");
  });

  it("returns invalid_state for a pending link on revoke without committing", async () => {
    installDb("pending");

    await expect(revokeCoachLink(1, "admin@example.com")).resolves.toEqual({
      ok: false,
      error: "invalid_state",
    });
    expect(mocks.queries).toContain("ROLLBACK");
    expect(mocks.queries).not.toContain("COMMIT");
  });

  it("returns not_found when the link is missing", async () => {
    installDb("missing");

    await expect(rejectCoachLink(1, "admin@example.com")).resolves.toEqual({
      ok: false,
      error: "not_found",
    });
    expect(mocks.queries).toContain("ROLLBACK");
    expect(mocks.queries).not.toContain("COMMIT");
  });
});
