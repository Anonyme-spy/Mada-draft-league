export const DEFAULT_SITE_URL = "https://mdg-draft-league.anonymespy.tech";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || DEFAULT_SITE_URL).replace(/\/+$/, "");
}
