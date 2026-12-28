import { fr } from "@/lib/i18n/fr";
import { sanitizeRedirectTo } from "@/lib/auth/redirect";

export type SocialAuthProvider = "discord" | "google";
export type SocialAuthMode = "signin" | "link";

const ERROR_MESSAGES = {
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

export function buildSocialCallbackUrl(
  origin: string,
  mode: SocialAuthMode,
  redirectTo?: string
): string {
  const parsedOrigin = new URL(origin);
  if (
    (parsedOrigin.protocol !== "https:" && parsedOrigin.protocol !== "http:") ||
    parsedOrigin.username ||
    parsedOrigin.password ||
    parsedOrigin.pathname !== "/" ||
    parsedOrigin.search ||
    parsedOrigin.hash
  ) {
    throw new Error("Social callback origin must be a plain HTTP or HTTPS origin.");
  }

  const callbackUrl = new URL("/compte", parsedOrigin.origin);

  if (mode === "signin" && redirectTo) {
    const safeRedirect = sanitizeRedirectTo(redirectTo, "/compte");
    if (safeRedirect !== "/compte") {
      callbackUrl.searchParams.set("redirectTo", safeRedirect);
    }
  }

  return callbackUrl.toString();
}

function getErrorField(error: unknown, field: string): string | undefined {
  if (!error || typeof error !== "object") return undefined;

  const value = error as Record<string, unknown>;
  if (typeof value[field] === "string") return value[field];

  const nestedError = value.error;
  if (nestedError && typeof nestedError === "object") {
    const nestedValue = nestedError as Record<string, unknown>;
    if (typeof nestedValue[field] === "string") return nestedValue[field];
  }

  return undefined;
}

export function getSocialAuthErrorMessage(
  error: unknown,
  provider: SocialAuthProvider,
  mode: SocialAuthMode
): string {
  const messages = ERROR_MESSAGES[provider];
  const oauthError = getErrorField(error, "oauthError");
  const code = getErrorField(error, "code");

  if (oauthError === "access_denied") {
    return messages.cancelled;
  }

  if (mode === "link") {
    if (code === "account_already_linked_to_different_user") {
      return messages.alreadyLinked;
    }
    return messages.linkFailed;
  }

  return messages.failed;
}
