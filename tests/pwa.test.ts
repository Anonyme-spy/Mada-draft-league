import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { headers } from "next/headers";
import manifest from "../app/manifest";
import nextConfig from "../next.config";
import { shouldRegisterServiceWorker } from "../lib/pwa/registration";

vi.mock("next/headers", () => ({ headers: vi.fn() }));

const mockedHeaders = vi.mocked(headers);

afterEach(() => {
  mockedHeaders.mockReset();
  vi.unstubAllEnvs();
});

function pngSize(filePath: string) {
  const buffer = readFileSync(filePath);
  expect(buffer.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

const root = path.resolve(__dirname, "..");

describe("web app manifest", () => {
  it("uses the forwarded origin for absolute PWA identity and self-reference", async () => {
    mockedHeaders.mockResolvedValue(
      new Headers({
        host: "internal.example.invalid",
        "x-forwarded-host": "preview.example.com",
        "x-forwarded-proto": "http",
      })
    );
    const appManifest = await manifest();

    expect(appManifest.id).toBe("http://preview.example.com/");
    expect(appManifest.related_applications).toEqual([
      {
        platform: "webapp",
        url: "http://preview.example.com/manifest.webmanifest",
        id: "http://preview.example.com/",
      },
    ]);
    expect(appManifest.prefer_related_applications).not.toBe(true);
  });

  it("uses host with HTTPS by default and the configured site URL without a host", async () => {
    mockedHeaders.mockResolvedValue(new Headers({ host: "direct.example.com" }));
    const hostManifest = await manifest();
    expect(hostManifest.id).toBe("https://direct.example.com/");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://configured.example.com/");
    mockedHeaders.mockResolvedValue(new Headers());
    const fallbackManifest = await manifest();
    expect(fallbackManifest.id).toBe("https://configured.example.com/");
    expect(fallbackManifest.related_applications?.[0].url).toBe(
      "https://configured.example.com/manifest.webmanifest"
    );
  });

  it("declares a French standalone app scoped to the site root", async () => {
    mockedHeaders.mockResolvedValue(new Headers({ host: "example.com" }));
    const appManifest = await manifest();

    expect(appManifest.lang).toBe("fr");
    expect(appManifest.start_url).toBe("/");
    expect(appManifest.scope).toBe("/");
    expect(appManifest.display).toBe("standalone");
    expect(appManifest.name).toContain("MDG Draft League");
    expect(appManifest.short_name).toBeTruthy();
    expect(appManifest.description).toBeTruthy();
    expect(appManifest.theme_color).toBe("#0C1513");
    expect(appManifest.background_color).toBe("#0C1513");
  });

  it("references 192, 512 and maskable 512 icons", async () => {
    mockedHeaders.mockResolvedValue(new Headers({ host: "example.com" }));
    const appManifest = await manifest();
    const icons = appManifest.icons ?? [];
    expect(icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }),
        expect.objectContaining({ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }),
        expect.objectContaining({
          src: "/icons/icon-maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        }),
      ])
    );
  });
});

describe("PWA icon assets", () => {
  it.each([
    ["public/icons/icon-192.png", 192],
    ["public/icons/icon-512.png", 512],
    ["public/icons/icon-maskable-512.png", 512],
    ["public/icons/apple-touch-icon.png", 180],
  ])("%s is a %ipx PNG", (relativePath, size) => {
    expect(pngSize(path.join(root, relativePath))).toEqual({
      width: size,
      height: size,
    });
  });
});

describe("service worker", () => {
  const source = readFileSync(path.join(root, "public/sw.js"), "utf8");

  it("is network-only and never caches responses", () => {
    expect(source).not.toMatch(/caches\.open|cache\.put|\.addAll|\.respondWith\(/);
    expect(source).toContain('addEventListener("fetch"');
  });

  it("skips waiting and clears runtime state on update", () => {
    expect(source).toContain("skipWaiting");
    expect(source).toContain("clients.claim");
    expect(source).toContain("caches.keys");
    expect(source).toContain("caches.delete");
  });
});

describe("service worker registration", () => {
  it("registers only in production and when supported", () => {
    expect(shouldRegisterServiceWorker("production", true)).toBe(true);
    expect(shouldRegisterServiceWorker("development", true)).toBe(false);
    expect(shouldRegisterServiceWorker("test", true)).toBe(false);
    expect(shouldRegisterServiceWorker("production", false)).toBe(false);
    expect(shouldRegisterServiceWorker(undefined, true)).toBe(false);
  });
});

describe("service worker cache headers", () => {
  it("serves /sw.js without caching and keeps baseline security headers", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const security = rules.find((rule) => rule.source === "/:path*");
    const sw = rules.find((rule) => rule.source === "/sw.js");

    for (const key of [
      "X-Content-Type-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "X-Frame-Options",
    ]) {
      expect(security?.headers.map((header) => header.key)).toContain(key);
    }

    const cacheControl = sw?.headers.find(
      (header) => header.key.toLowerCase() === "cache-control"
    )?.value;
    expect(cacheControl).toContain("no-cache");
    expect(cacheControl).toContain("no-store");
  });
});

describe("legacy /application redirect", () => {
  it("permanently redirects /application to /pwa", async () => {
    const rules = (await nextConfig.redirects?.()) ?? [];
    expect(rules).toContainEqual({
      source: "/application",
      destination: "/pwa",
      permanent: true,
    });
  });
});
