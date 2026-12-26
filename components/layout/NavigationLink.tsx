"use client";

import Link from "next/link";
import { isInternalNavigation } from "@/lib/navigation";
import {
  NAVIGATION_START_EVENT,
  withNavigationProgress,
} from "@/lib/navigation-progress";

type NavigationLinkProps = React.ComponentProps<typeof Link>;

export function NavigationLink({
  href,
  onNavigate,
  ...props
}: NavigationLinkProps) {
  const handleNavigate = withNavigationProgress(onNavigate, () => {
    if (typeof window === "undefined") return;
    // shortcut: UrlObject hrefs are treated as internal; add formatting if hash-only object hrefs appear
    if (
      typeof href === "string" &&
      !isInternalNavigation(href, window.location.href)
    ) {
      return;
    }
    window.dispatchEvent(new Event(NAVIGATION_START_EVENT));
  });

  return <Link {...props} href={href} onNavigate={handleNavigate} />;
}

export default NavigationLink;
