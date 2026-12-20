export function isAdminEmail(
  email: string | null | undefined,
  allowlist: string | undefined
): boolean {
  if (!email || !allowlist) return false;

  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const entries = allowlist
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return entries.includes(normalized);
}