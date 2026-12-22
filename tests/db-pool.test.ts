import { describe, expect, it } from "vitest";
import { isUndefinedTableError } from "../lib/db/pool";

describe("isUndefinedTableError", () => {
  it("recognizes PostgreSQL undefined-table errors", () => {
    const error = Object.assign(new Error("relation does not exist"), {
      code: "42P01",
    });

    expect(isUndefinedTableError(error)).toBe(true);
  });

  it("does not classify unrelated errors as missing tables", () => {
    const error = Object.assign(new Error("connection failed"), {
      code: "08006",
    });

    expect(isUndefinedTableError(error)).toBe(false);
    expect(isUndefinedTableError(new Error("unknown error"))).toBe(false);
    expect(isUndefinedTableError(null)).toBe(false);
  });
});
