import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/application",
}));

import ApplicationPage, { metadata } from "@/app/application/page";
import { AppShell, getMobileSecondaryNav, SECONDARY_NAV } from "@/components/layout/AppShell";
import { InstallAppPrompt } from "@/components/pwa/InstallAppPrompt";
import { fr } from "@/lib/i18n/fr";
import { isStandaloneWindow, resolveInstallState } from "@/lib/pwa/install";

function decodeHtml(html: string) {
  return html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

function fakeWindow(matches: boolean, iosStandalone?: boolean) {
  return {
    matchMedia: vi.fn(() => ({ matches })),
    navigator: { standalone: iosStandalone },
  } as unknown as Pick<Window, "matchMedia" | "navigator">;
}

describe("PWA standalone detection and install state", () => {
  it("detects standalone display mode", () => {
    expect(isStandaloneWindow(fakeWindow(true))).toBe(true);
    expect(isStandaloneWindow(fakeWindow(true, false))).toBe(true);
  });

  it("detects iOS standalone via navigator.standalone", () => {
    expect(isStandaloneWindow(fakeWindow(false, true))).toBe(true);
  });

  it("returns false for a regular browser tab", () => {
    expect(isStandaloneWindow(fakeWindow(false))).toBe(false);
    expect(isStandaloneWindow(fakeWindow(false, false))).toBe(false);
  });

  it("prioritizes installed state, then install prompt, then manual instructions", () => {
    expect(resolveInstallState(true, true)).toBe("installed");
    expect(resolveInstallState(false, true)).toBe("installed");
    expect(resolveInstallState(true, false)).toBe("prompt");
    expect(resolveInstallState(false, false)).toBe("manual");
  });
});

describe("/application page", () => {
  it("defines French metadata", () => {
    expect(metadata.title).toBe(fr.pwa.title);
    expect(metadata.description).toBe(fr.pwa.metaDescription);
  });

  it("renders the app icon, heading, install prompt and manual iOS/Android steps", () => {
    const body = decodeHtml(renderToStaticMarkup(<ApplicationPage />));

    expect(body).toContain("icon-192.png");
    expect(body).toContain(`alt="${fr.brand.logoAlt}"`);
    expect(body).toContain(fr.brand.name);
    expect(body).toContain(`<h1`);
    expect(body).toContain(fr.pwa.title);
    expect(body).toContain(fr.pwa.subtitle);
    expect(body).toContain(fr.pwa.manualTitle);
    expect(body).toContain(fr.pwa.iosTitle);
    expect(body).toContain("Safari");
    expect(body).toContain("Partager");
    expect(body).toContain("Sur l'écran d'accueil");
    expect(body).toContain(fr.pwa.androidTitle);
    expect(body).toContain("Chrome");
    expect(body).toContain("Installer l'application");
    for (const step of fr.pwa.iosSteps) {
      expect(body).toContain(decodeHtml(step));
    }
    for (const step of fr.pwa.androidSteps) {
      expect(body).toContain(decodeHtml(step));
    }
  });

  it("renders an accessible install button only when the browser offers a prompt", () => {
    const html = decodeHtml(renderToStaticMarkup(<InstallAppPrompt />));

    expect(html).not.toContain("<button");
    expect(html).toContain(fr.pwa.manualHint);
  });
});

describe("mobile Plus drawer navigation", () => {
  it("adds the application tab only to the mobile secondary nav", () => {
    expect(getMobileSecondaryNav(null)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ href: "/application", label: fr.nav.application }),
      ])
    );
    expect(getMobileSecondaryNav({ id: "u1" } as never)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ href: "/application", label: fr.nav.application }),
        expect.objectContaining({ href: "/compte" }),
      ])
    );
    expect(SECONDARY_NAV.some((item) => item.href === "/application")).toBe(false);
  });

  it("highlights the Plus trigger on /application without a desktop nav entry", () => {
    const html = decodeHtml(renderToStaticMarkup(<AppShell><p>Contenu</p></AppShell>));
    const desktopNav = html.slice(html.indexOf('aria-label="Navigation principale"'), html.indexOf("</nav>"));

    expect(desktopNav).not.toContain("/application");
    expect(html).not.toContain('href="/application"');
    const plusButton = html.match(/<button[^>]*aria-haspopup="dialog"[^>]*>/)?.[0];
    expect(plusButton).toContain("text-on-primary-container");
  });
});
