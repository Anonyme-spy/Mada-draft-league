export function getRouteKey(pathname: string, search: string): string {
  const normalized = search.startsWith("?") ? search.slice(1) : search;
  return `${pathname}?${normalized}`;
}

export function isInternalNavigation(href: string, baseUrl: string): boolean {
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("#")) return false;

  try {
    const url = new URL(trimmed, baseUrl);
    const base = new URL(baseUrl);
    if (url.origin !== base.origin) return false;
    return getRouteKey(url.pathname, url.search) !== getRouteKey(base.pathname, base.search);
  } catch {
    return false;
  }
}
