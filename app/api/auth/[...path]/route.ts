import { auth } from "@/lib/auth/server";
import {
  AUTH_ATTEMPT_LIMIT,
  AUTH_READ_LIMIT,
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/security/rate-limit";

const AUTH_ATTEMPT_PREFIXES = new Set([
  "sign-in",
  "sign-up",
  "link-social",
  "unlink-account",
  "callback",
  "sign-out",
]);

type AuthHandler = (
  request: Request,
  context: { params: Promise<{ path: string[] }> }
) => Promise<Response>;

const handlers = auth.handler();

function withRateLimit(handler: AuthHandler): AuthHandler {
  return async (request, context) => {
    const firstSegment =
      new URL(request.url).pathname.replace(/^\/api\/auth\//, "").split("/")[0] ??
      "";
    const isAttempt = AUTH_ATTEMPT_PREFIXES.has(firstSegment);
    const result = await checkRateLimit({
      scope: isAttempt ? "auth-attempt" : "auth-read",
      key: `ip:${getClientIp(request.headers)}`,
      limit: isAttempt ? AUTH_ATTEMPT_LIMIT : AUTH_READ_LIMIT,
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
