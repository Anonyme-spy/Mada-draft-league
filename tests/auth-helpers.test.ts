import { describe, expect, it } from "vitest";
import { sanitizeRedirectTo } from "../lib/auth/redirect";
import { isAdminEmail } from "../lib/admin/emails";

describe("sanitizeRedirectTo", () => {
  it("accepts an internal path", () => {
    expect(sanitizeRedirectTo("/admin")).toBe("/admin");
  });

  it("keeps query and hash on an internal path", () => {
    expect(sanitizeRedirectTo("/pronostics?week=2#top")).toBe(
      "/pronostics?week=2#top"
    );
  });

  it("rejects an external URL", () => {
    expect(sanitizeRedirectTo("https://evil.example/admin")).toBe("/");
  });

  it("rejects a protocol-relative URL", () => {
    expect(sanitizeRedirectTo("//evil.example")).toBe("/");
  });

  it("rejects a backslash path", () => {
    expect(sanitizeRedirectTo("/\\evil.example")).toBe("/");
  });

  it("rejects a relative path without a leading slash", () => {
    expect(sanitizeRedirectTo("admin")).toBe("/");
  });

  it("rejects a path that normalizes to a protocol-relative URL", () => {
    expect(sanitizeRedirectTo("/..//evil.example")).toBe("/");
    expect(sanitizeRedirectTo("/a/..//evil.example")).toBe("/");
    expect(sanitizeRedirectTo("/.//evil.example")).toBe("/");
  });

  it("uses the fallback for a missing value", () => {
    expect(sanitizeRedirectTo(null, "/compte")).toBe("/compte");
  });
});

describe("isAdminEmail", () => {
  it("matches a trimmed, case-insensitive email in a comma-separated allowlist", () => {
    expect(
      isAdminEmail(" Admin@Example.com ", "other@x.com, admin@example.com ,")
    ).toBe(true);
  });

  it("rejects an email not in the allowlist", () => {
    expect(isAdminEmail("user@example.com", "admin@example.com")).toBe(false);
  });

  it("rejects when the allowlist is missing", () => {
    expect(isAdminEmail("admin@example.com", undefined)).toBe(false);
  });

  it("uses the default fallback for an external URL", () => {
    expect(sanitizeRedirectTo("https://evil.example")).toBe("/");
  });

  it("rejects when the allowlist has no entries", () => {
    expect(isAdminEmail("admin@example.com", " , ")).toBe(false);
  });

  it("rejects a blank email", () => {
    expect(isAdminEmail("   ", "a@b.com")).toBe(false);
  });
});
