import { auth } from "@/lib/auth/server";
import {
  AUTH_ATTEMPT_LIMIT,
  AUTH_READ_LIMIT,
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/security/rate-limit";

// Only these GET endpoints are read-only; every other auth request uses the
// stricter attempt bucket.
const AUTH_READ_PREFIXES = new Set([
  "get-session",
  "list-sessions",
  "list-accounts",
  "ok",
  "jwks",
]);

function normalizeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

type AuthHandler = (
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) => Promise<Response>;

const handlers = auth.handler();

function withRateLimit(handler: AuthHandler): AuthHandler {
  return async (request, context) => {
    const { path } = await context.params;
    const firstSegment = normalizeSegment(path?.[0] ?? "");
    const isRead =
      request.method.toUpperCase() === "GET" &&
      AUTH_READ_PREFIXES.has(firstSegment);
    const result = await checkRateLimit({
      scope: isRead ? "auth-read" : "auth-attempt",
      key: `ip:${getClientIp(request.headers)}`,
      limit: isRead ? AUTH_READ_LIMIT : AUTH_ATTEMPT_LIMIT,
      windowMs: RATE_LIMIT_WINDOW_MS,
    });
    if (!result.allowed) {
      return Response.json(
        { error: "Trop de tentatives. Réessayez dans un instant." },
        {
          status: 429,
          headers: { "Retry-After": String(result.retryAfterSeconds) },
        }
      );
    }
    return handler(request, context);
  };
}

export const GET = withRateLimit(handlers.GET);
export const POST = withRateLimit(handlers.POST);
export const PUT = withRateLimit(handlers.PUT);
export const PATCH = withRateLimit(handlers.PATCH);
export const DELETE = withRateLimit(handlers.DELETE);
