import { isIP } from "node:net";
import { ipAddress } from "@vercel/functions";
import { headers } from "next/headers";
import { getDb } from "@/lib/db/pool";

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const AUTH_ATTEMPT_LIMIT = 10;
export const AUTH_READ_LIMIT = 120;
export const MUTATION_LIMIT = 30;

const CLEANUP_CHANCE = 0.02;

export type RateLimitScope = "auth-attempt" | "auth-read" | "mutation";

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function logLimiterError(context: string, error: unknown): void {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "unknown";
  // Never log the rate-limit key, SQL, or connection details.
  console.error(`rate limiter failed open (${context}):`, code);
}

function firstValidIp(value: string | null): string | undefined {
  return value
    ?.split(",")
    .map((part) => part.trim())
    .find((part) => isIP(part) !== 0);
}

export function getClientIp(source: Headers): string {
  // Vercel overwrites x-real-ip and x-forwarded-for with the real client IP.
  const realIp = ipAddress(source);
  const raw =
    (realIp && isIP(realIp) !== 0 ? realIp : undefined) ??
    firstValidIp(source.get("x-vercel-forwarded-for")) ??
    firstValidIp(source.get("x-forwarded-for"));
  return raw ?? "unknown";
}

export async function checkRateLimit(options: {
  scope: RateLimitScope;
  key: string;
  limit: number;
  windowMs: number;
  now?: number;
}): Promise<RateLimitResult> {
  const { scope, key, limit, windowMs } = options;
  const now = options.now ?? Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const expiresAt = windowStart + windowMs;

  try {
    const { rows } = await getDb().query<{
      hits: string | number;
      expires_at: Date | string;
    }>(
      `INSERT INTO rate_limit_windows (scope, window_key, window_start, hits, expires_at)
       VALUES ($1, $2, to_timestamp($3), 1, to_timestamp($4))
       ON CONFLICT (scope, window_key, window_start)
       DO UPDATE SET hits = rate_limit_windows.hits + 1
       RETURNING hits, expires_at`,
      [scope, key, windowStart / 1000, expiresAt / 1000]
    );

    const hits = Number(rows[0]?.hits ?? 1);
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(
        (new Date(rows[0]?.expires_at ?? expiresAt).getTime() - now) / 1000
      )
    );
    const allowed = hits <= limit;

    if (Math.random() < CLEANUP_CHANCE) {
      getDb()
        .query(
          "DELETE FROM rate_limit_windows WHERE expires_at < NOW() - INTERVAL '1 minute'"
        )
        .catch((error) => logLimiterError("cleanup", error));
    }

    return {
      allowed,
      retryAfterSeconds: allowed ? 0 : retryAfterSeconds,
    };
  } catch (error) {
    logLimiterError("query", error);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export async function checkMutationLimit(
  userId: string | null
): Promise<boolean> {
  const key = userId
    ? `user:${userId}`
    : `ip:${getClientIp(await headers())}`;
  const result = await checkRateLimit({
    scope: "mutation",
    key,
    limit: MUTATION_LIMIT,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });
  return result.allowed;
}
