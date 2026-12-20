const BASE_URL = "http://localhost";

export function sanitizeRedirectTo(
  value: string | null | undefined,
  fallback = "/"
): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return fallback;
  }

  try {
    const url = new URL(value, BASE_URL);
    if (url.origin !== BASE_URL) return fallback;
    const normalized = `${url.pathname}${url.search}${url.hash}`;
    if (!normalized.startsWith("/") || normalized.startsWith("//")) {
      return fallback;
    }
    return normalized;
  } catch {
    return fallback;
  }
}
