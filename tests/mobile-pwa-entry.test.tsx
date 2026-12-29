import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/pwa",
}));

vi.mock("next/font/google", () => ({
  Barlow: () => ({ variable: "--font-barlow" }),
  Barlow_Condensed: () => ({ variable: "--font-barlow-condensed" }),
  IBM_Plex_Mono: () => ({ variable: "--font-plex-mono" }),
}));

vi.mock("@/components/layout/NavigationLink", () => ({
  default: ({ children, ...props }: React.ComponentProps<"a">) => (
    <a data-client-link="true" {...props}>
      {children}
    </a>
  ),
}));

import RootLayout from "@/app/layout";
import PwaPage, { metadata } from "@/app/pwa/page";
import {
  AppShell,
  getMobileSecondaryNav,
  MobileSecondaryNavTile,
  SECONDARY_NAV,
} from "@/components/layout/AppShell";
import { InstallAppPrompt } from "@/components/pwa/InstallAppPrompt";
import { fr } from "@/lib/i18n/fr";
import {
  captureInstallPrompt,
  clearInstallPrompt,
  earlyInstallPromptScript,
  hasInstalledRelatedApps,
  isStandaloneWindow,
  PWA_PATH,
  resolveInstallState,
  takeInstallPrompt,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa/install";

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

describe("PWA standalone and installed-related-apps detection", () => {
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

  it("returns false when getInstalledRelatedApps is unsupported", async () => {
    expect(await hasInstalledRelatedApps({})).toBe(false);
  });

  it("returns false when no related app is installed", async () => {
    expect(
      await hasInstalledRelatedApps({
        getInstalledRelatedApps: vi.fn().mockResolvedValue([]),
      })
    ).toBe(false);
    expect(
      await hasInstalledRelatedApps({
        getInstalledRelatedApps: vi.fn().mockResolvedValue(null),
      })
    ).toBe(false);
  });

  it("returns true when a related app is installed", async () => {
    const getInstalledRelatedApps = vi.fn().mockResolvedValue([
      { platform: "webapp", url: "https://mdg-draft-league.anonymespy.tech/manifest.webmanifest" },
    ]);

    expect(await hasInstalledRelatedApps({ getInstalledRelatedApps })).toBe(true);
    expect(getInstalledRelatedApps).toHaveBeenCalledTimes(1);
  });

  it("returns false when the related-apps check rejects", async () => {
    expect(
      await hasInstalledRelatedApps({
        getInstalledRelatedApps: vi.fn().mockRejectedValue(new Error("denied")),
      })
    ).toBe(false);
  });

  it("prioritizes installed state, then install prompt, then manual instructions", () => {
    expect(resolveInstallState(true, true)).toBe("installed");
    expect(resolveInstallState(false, true)).toBe("installed");
    expect(resolveInstallState(true, false)).toBe("prompt");
    expect(resolveInstallState(false, false)).toBe("manual");
  });
});

describe("/pwa page", () => {
  it("defines French PWA metadata", () => {
    expect(metadata.title).toBe(fr.pwa.title);
    expect(metadata.description).toBe(fr.pwa.metaDescription);
    expect(fr.pwa.title).toBe("Installer la PWA");
    expect(fr.pwa.installedTitle).toBe("PWA déjà installée");
    expect(fr.pwa.installButton).toBe("Installer la PWA");
  });

  it("renders the app icon, heading, install prompt and manual iOS/Android steps", () => {
    const body = decodeHtml(renderToStaticMarkup(<PwaPage />));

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

  it("renders a neutral initial state on SSR/first paint before hydration and detection", () => {
    const html = decodeHtml(renderToStaticMarkup(<InstallAppPrompt />));
    const page = decodeHtml(renderToStaticMarkup(<PwaPage />));

    expect(html).toBe("");
    expect(html).not.toContain("<button");
    expect(html).not.toContain(fr.pwa.manualHint);
    expect(page).not.toContain(fr.pwa.manualHint);
  });
});

describe("early beforeinstallprompt capture", () => {
  it("prevents the default prompt and stores the event on the host", () => {
    const preventDefault = vi.fn();
    const host: { __mdgInstallPrompt?: BeforeInstallPromptEvent } = {};
    const event = { preventDefault } as unknown as Event;

    const captured = captureInstallPrompt(host, event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(host.__mdgInstallPrompt).toBe(captured);
    expect(captured).toBe(event);
  });

  it("takes and clears a deferred event exactly once", () => {
    const host: { __mdgInstallPrompt?: BeforeInstallPromptEvent } = {};
    const event = { prompt: vi.fn() } as unknown as BeforeInstallPromptEvent;
    host.__mdgInstallPrompt = event;

    expect(takeInstallPrompt(host)).toBe(event);
    expect(host.__mdgInstallPrompt).toBeUndefined();
    expect(takeInstallPrompt(host)).toBeNull();
  });

  it("clears stale deferred events", () => {
    const host: { __mdgInstallPrompt?: BeforeInstallPromptEvent } = {
      __mdgInstallPrompt: { prompt: vi.fn() } as unknown as BeforeInstallPromptEvent,
    };

    clearInstallPrompt(host);

    expect(host.__mdgInstallPrompt).toBeUndefined();
  });

  it("captures early prompts only on /pwa", () => {
    expect(PWA_PATH).toBe("/pwa");

    function runEarlyScript(pathname: string) {
      const listeners: Record<string, ((event: Event) => void)[]> = {};
      const host = {
        __mdgInstallPrompt: undefined as BeforeInstallPromptEvent | undefined,
        addEventListener: (type: string, fn: (event: Event) => void) => {
          (listeners[type] ??= []).push(fn);
        },
      };
      runInNewContext(earlyInstallPromptScript, {
        location: { pathname },
        window: host,
      });
      return { listeners, host };
    }

    const onPwa = runEarlyScript(PWA_PATH);
    const event = { preventDefault: vi.fn() } as unknown as Event;
    expect(onPwa.listeners.beforeinstallprompt).toHaveLength(1);
    onPwa.listeners.beforeinstallprompt[0](event);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(onPwa.host.__mdgInstallPrompt).toBe(event);

    for (const pathname of ["/application", "/", "/classement", "/pronostics"]) {
      const other = runEarlyScript(pathname);
      const otherEvent = { preventDefault: vi.fn() } as unknown as Event;
      expect(other.listeners.beforeinstallprompt).toBeUndefined();
      expect(other.host.__mdgInstallPrompt).toBeUndefined();
      expect(otherEvent.preventDefault).not.toHaveBeenCalled();
    }
  });

  it("injects the early-capture script in the root layout head", () => {
    const html = decodeHtml(renderToStaticMarkup(<RootLayout><p>Contenu</p></RootLayout>));

    expect(html).toContain(earlyInstallPromptScript);
    expect(html.indexOf(earlyInstallPromptScript)).toBeLessThan(html.indexOf("<body"));
  });
});

describe("mobile Plus drawer navigation", () => {
  it("adds the PWA tile only to the mobile secondary nav", () => {
    expect(getMobileSecondaryNav(null)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ href: PWA_PATH, label: fr.nav.pwa, icon: expect.anything() }),
      ])
    );
    expect(getMobileSecondaryNav({ id: "u1" } as never)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ href: PWA_PATH, label: fr.nav.pwa }),
        expect.objectContaining({ href: "/compte" }),
      ])
    );
    expect(fr.nav.pwa).toBe("PWA");
    expect(SECONDARY_NAV.some((item) => item.href === PWA_PATH)).toBe(false);
  });

  it("highlights the Plus trigger on /pwa without a desktop nav entry", () => {
    const html = decodeHtml(renderToStaticMarkup(<AppShell><p>Contenu</p></AppShell>));
    const desktopNav = html.slice(html.indexOf('aria-label="Navigation principale"'), html.indexOf("</nav>"));

    expect(desktopNav).not.toContain(PWA_PATH);
    expect(html).not.toContain('href="/pwa"');
    const plusButton = html.match(/<button[^>]*aria-haspopup="dialog"[^>]*>/)?.[0];
    expect(plusButton).toContain("text-on-primary-container");
  });

  it("uses a full document navigation for /pwa so the head capture script runs", () => {
    const item = getMobileSecondaryNav(null).find((entry) => entry.href === PWA_PATH);
    expect(item).toBeDefined();
    const html = decodeHtml(
      renderToStaticMarkup(
        <MobileSecondaryNavTile item={item!} active onClick={() => {}} />
      )
    );

    expect(html).toContain('href="/pwa"');
    expect(html).toContain("PWA");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("text-on-primary-container");
    expect(html).not.toContain("data-client-link");
  });

  it("keeps client-side Link navigation for other drawer items", () => {
    const item = getMobileSecondaryNav(null).find((entry) => entry.href === "/pronostics");
    expect(item).toBeDefined();
    const html = decodeHtml(
      renderToStaticMarkup(
        <MobileSecondaryNavTile item={item!} active={false} onClick={() => {}} />
      )
    );

    expect(html).toContain('href="/pronostics"');
    expect(html).toContain("data-client-link");
    expect(html).not.toContain('aria-current="page"');
  });
});
