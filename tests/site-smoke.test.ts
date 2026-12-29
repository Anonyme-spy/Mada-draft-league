import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");

const PUBLIC_PAGE_ROUTES = [
  "",
  "classement",
  "matchs",
  "coachs",
  "pronostics",
  "application",
  "draft",
  "pokemon",
  "transactions",
  "regles",
  "conditions-utilisation",
  "confidentialite",
];

describe("public site smoke", () => {
  it.each(PUBLIC_PAGE_ROUTES)(
    "has a page module for /%s",
    (route) => {
      expect(existsSync(path.join(root, "app", route, "page.tsx"))).toBe(true);
    }
  );

  it.each([
    "app/manifest.ts",
    "app/robots.ts",
    "app/sitemap.ts",
    "public/sw.js",
    "public/icons/icon-192.png",
    "public/icons/icon-512.png",
    "public/icons/icon-maskable-512.png",
  ])("%s exists", (relativePath) => {
    expect(existsSync(path.join(root, relativePath))).toBe(true);
  });
});
