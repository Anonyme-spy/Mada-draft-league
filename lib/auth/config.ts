type AuthEnvironment = Partial<
  Pick<
    NodeJS.ProcessEnv,
    "NEON_AUTH_BASE_URL" | "NEON_AUTH_COOKIE_SECRET" | "NODE_ENV"
  >
>;

export function getNeonAuthConfig(env: AuthEnvironment = process.env) {
  const baseUrl = env.NEON_AUTH_BASE_URL?.trim();
  const cookieSecret = env.NEON_AUTH_COOKIE_SECRET;

  if (!baseUrl) {
    throw new Error("NEON_AUTH_BASE_URL must be configured to use authentication.");
  }

  if (!cookieSecret || cookieSecret.length < 32) {
    throw new Error(
      "NEON_AUTH_COOKIE_SECRET must be configured with at least 32 characters."
    );
  }

  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(baseUrl);
  } catch {
    throw new Error("NEON_AUTH_BASE_URL must be a valid absolute URL.");
  }

  const isLocalDevelopmentHost =
    env.NODE_ENV === "development" &&
    (parsedBaseUrl.hostname === "localhost" ||
      parsedBaseUrl.hostname === "127.0.0.1" ||
      parsedBaseUrl.hostname === "[::1]");

  if (
    (parsedBaseUrl.protocol !== "https:" &&
      !(parsedBaseUrl.protocol === "http:" && isLocalDevelopmentHost)) ||
    parsedBaseUrl.username ||
    parsedBaseUrl.password ||
    parsedBaseUrl.search ||
    parsedBaseUrl.hash
  ) {
    throw new Error(
      "NEON_AUTH_BASE_URL must use HTTPS and must not contain credentials, a query, or a fragment."
    );
  }

  return {
    baseUrl: parsedBaseUrl.toString().replace(/\/$/, ""),
    cookieSecret,
    sameSite: env.NODE_ENV === "development" ? ("none" as const) : ("lax" as const),
  };
}
