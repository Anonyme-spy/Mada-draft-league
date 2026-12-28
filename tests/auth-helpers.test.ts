import { describe, expect, it } from "vitest";
import { getNeonAuthConfig } from "../lib/auth/config";
import {
  buildSocialCallbackUrl,
  getSocialAuthErrorMessage,
} from "../lib/auth/social";
import { sanitizeRedirectTo } from "../lib/auth/redirect";
import { isAdminEmail } from "../lib/admin/emails";
import { fr } from "../lib/i18n/fr";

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

describe("getNeonAuthConfig", () => {
  const validConfig = {
    NEON_AUTH_BASE_URL: "https://auth.example.com/",
    NEON_AUTH_COOKIE_SECRET: "a".repeat(32),
    NODE_ENV: "production",
  } as const;

  it("normalizes the auth URL and keeps production cookies first-party", () => {
    expect(getNeonAuthConfig(validConfig)).toEqual({
      baseUrl: "https://auth.example.com",
      cookieSecret: "a".repeat(32),
      sameSite: "lax",
    });
  });

  it("requires both managed auth values without revealing the secret", () => {
    expect(() =>
      getNeonAuthConfig({
        NEON_AUTH_BASE_URL: undefined,
        NEON_AUTH_COOKIE_SECRET: "sensitive-value",
        NODE_ENV: "production",
      })
    ).toThrow("NEON_AUTH_BASE_URL must be configured");

    let thrown: unknown;
    try {
      getNeonAuthConfig({
        NEON_AUTH_BASE_URL: "https://auth.example.com",
        NEON_AUTH_COOKIE_SECRET: "sensitive-value",
        NODE_ENV: "production",
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).not.toContain("sensitive-value");
  });

  it("rejects short secrets and non-HTTPS remote auth URLs", () => {
    expect(() =>
      getNeonAuthConfig({
        ...validConfig,
        NEON_AUTH_COOKIE_SECRET: "short",
      })
    ).toThrow("at least 32 characters");

    expect(() =>
      getNeonAuthConfig({
        ...validConfig,
        NEON_AUTH_BASE_URL: "http://auth.example.com",
      })
    ).toThrow("must use HTTPS");
  });

  it("allows the secure cross-site cookie mode for local development", () => {
    expect(
      getNeonAuthConfig({
        NEON_AUTH_BASE_URL: "http://localhost:4000",
        NEON_AUTH_COOKIE_SECRET: "a".repeat(32),
        NODE_ENV: "development",
      }).sameSite
    ).toBe("none");
  });
});

describe("social OAuth helpers", () => {
  const providers = ["discord", "google"] as const;

  it("builds an internal callback with a sanitized redirect destination", () => {
    for (const _provider of providers) {
      const callback = new URL(
        buildSocialCallbackUrl(
          "https://mdg.example",
          "signin",
          "/classement?week=2#top"
        )
      );

      expect(callback.origin).toBe("https://mdg.example");
      expect(callback.pathname).toBe("/compte");
      expect(callback.searchParams.get("redirectTo")).toBe(
        "/classement?week=2#top"
      );
    }
  });

  it("rejects external redirects and omits redirects from account linking", () => {
    for (const _provider of providers) {
      const externalRedirect = new URL(
        buildSocialCallbackUrl(
          "https://mdg.example",
          "signin",
          "https://attacker.example"
        )
      );
      const linkingCallback = new URL(
        buildSocialCallbackUrl("https://mdg.example", "link", "/admin")
      );

      expect(externalRedirect.search).toBe("");
      expect(linkingCallback.search).toBe("");
    }
  });

  it("rejects callback origins with non-web protocols or credentials", () => {
    expect(() =>
      buildSocialCallbackUrl("javascript:alert(1)", "signin")
    ).toThrow("HTTP or HTTPS");
    expect(() =>
      buildSocialCallbackUrl("https://user:pass@mdg.example", "signin")
    ).toThrow("HTTP or HTTPS");
  });

  it("maps known errors to safe provider-specific user-facing messages", () => {
    const expected = {
      discord: {
        cancelled: fr.auth.errors.discordCancelled,
        alreadyLinked: fr.auth.errors.discordAlreadyLinked,
        linkFailed: fr.auth.errors.discordLinkFailed,
        failed: fr.auth.errors.discordFailed,
      },
      google: {
        cancelled: fr.auth.errors.googleCancelled,
        alreadyLinked: fr.auth.errors.googleAlreadyLinked,
        linkFailed: fr.auth.errors.googleLinkFailed,
        failed: fr.auth.errors.googleFailed,
      },
    } as const;

    for (const provider of providers) {
      const messages = expected[provider];
      expect(
        getSocialAuthErrorMessage(
          { oauthError: "access_denied" },
          provider,
          "signin"
        )
      ).toBe(messages.cancelled);
      expect(
        getSocialAuthErrorMessage(
          { error: { code: "account_already_linked_to_different_user" } },
          provider,
          "link"
        )
      ).toBe(messages.alreadyLinked);
      expect(
        getSocialAuthErrorMessage(
          { message: "provider-secret-and-token", code: "unexpected" },
          provider,
          "link"
        )
      ).toBe(messages.linkFailed);
      expect(
        getSocialAuthErrorMessage(
          { message: "provider-secret-and-token" },
          provider,
          "signin"
        )
      ).toBe(messages.failed);
    }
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

  it("rejects when the allowlist has no entries", () => {
    expect(isAdminEmail("admin@example.com", " , ")).toBe(false);
  });

  it("rejects a blank email", () => {
    expect(isAdminEmail("   ", "a@b.com")).toBe(false);
  });
});
