import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "../app/manifest";
import nextConfig from "../next.config";
import { shouldRegisterServiceWorker } from "../lib/pwa/registration";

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
  const appManifest = manifest();

  it("declares a French standalone app scoped to the site root", () => {
    expect(appManifest.lang).toBe("fr");
    expect(appManifest.id).toBe("/");
    expect(appManifest.start_url).toBe("/");
    expect(appManifest.scope).toBe("/");
    expect(appManifest.display).toBe("standalone");
    expect(appManifest.name).toContain("MDG Draft League");
    expect(appManifest.short_name).toBeTruthy();
    expect(appManifest.description).toBeTruthy();
    expect(appManifest.theme_color).toBe("#0C1513");
    expect(appManifest.background_color).toBe("#0C1513");
  });

  it("self-references the PWA in related_applications for installed detection", () => {
    expect(appManifest.related_applications).toEqual([
      { platform: "webapp", url: "/manifest.webmanifest", id: "/" },
    ]);
    expect(appManifest.prefer_related_applications).not.toBe(true);
  });

  it("references 192, 512 and maskable 512 icons", () => {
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
