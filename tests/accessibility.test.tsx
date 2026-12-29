import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import { AppShell } from "@/components/layout/AppShell";

describe("AppShell landmarks", () => {
  it("renders a skip link before the header that targets a focusable main landmark", () => {
    const html = renderToStaticMarkup(
      <AppShell>
        <p>Contenu</p>
      </AppShell>
    );

    const skipLink = html.match(/<a[^>]*href="#main-content"[^>]*>(.*?)<\/a>/);
    expect(skipLink).not.toBeNull();
    expect(skipLink?.[1]).toContain("Aller au contenu principal");
    expect(html.indexOf('href="#main-content"')).toBeLessThan(
      html.indexOf("<header")
    );

    const mainTags = html.match(/<main\b[^>]*>/g) ?? [];
    expect(mainTags).toHaveLength(1);
    expect(mainTags[0]).toContain('id="main-content"');
    expect(mainTags[0]).toContain('tabindex="-1"');
  });
});
