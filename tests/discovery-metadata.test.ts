import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getLeagueData: vi.fn(),
}));

vi.mock("@/lib/league/data", () => ({
  getLeagueData: mocks.getLeagueData,
}));

import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { getSiteUrl } from "../lib/site-url";

const STATIC_PUBLIC_PATHS = [
  "/",
  "/classement",
  "/matchs",
  "/coachs",
  "/pronostics",
  "/draft",
  "/pokemon",
  "/transactions",
  "/regles",
  "/conditions-utilisation",
  "/confidentialite",
];

const PRIVATE_PATHS = ["/admin", "/compte", "/api", "/connexion", "/inscription"];

describe("getSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("falls back to the production domain when NEXT_PUBLIC_SITE_URL is unset or blank", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(getSiteUrl()).toBe("https://mdg-draft-league.anonymespy.tech");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "   ");
    expect(getSiteUrl()).toBe("https://mdg-draft-league.anonymespy.tech");
  });

  it("trims the configured URL and removes trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "  https://preview.example.test///  ");
    expect(getSiteUrl()).toBe("https://preview.example.test");
  });
});

describe("robots", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example.test/");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("allows public pages, blocks private routes, and points at the sitemap", () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const rule = rules.find((entry) => entry.userAgent === "*");

    expect(rule?.allow).toContain("/");
    expect(rule?.disallow).toEqual(expect.arrayContaining(PRIVATE_PATHS));
    for (const publicPath of STATIC_PUBLIC_PATHS) {
      expect(rule?.disallow).not.toContain(publicPath);
    }
    expect(result.sitemap).toBe("https://preview.example.test/sitemap.xml");
  });
});

describe("sitemap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example.test/");
    mocks.getLeagueData.mockResolvedValue({
      coaches: [
        { id: 1, slug: "anonymespy" },
        { id: 2, slug: "coach-é" },
      ],
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("lists public routes and encoded coach profiles using the configured site URL", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toEqual(
      expect.arrayContaining([
        ...STATIC_PUBLIC_PATHS.map((path) =>
          path === "/"
            ? "https://preview.example.test/"
            : `https://preview.example.test${path}`
        ),
        "https://preview.example.test/coachs/anonymespy",
        "https://preview.example.test/coachs/coach-%C3%A9",
      ])
    );
    expect(urls).toHaveLength(STATIC_PUBLIC_PATHS.length + 2);
    for (const url of urls) {
      expect(url.startsWith("https://preview.example.test/")).toBe(true);
      expect(url).not.toContain("//coachs");
    }
    for (const privatePath of PRIVATE_PATHS) {
      expect(urls.some((url) => new URL(url).pathname.startsWith(privatePath))).toBe(false);
    }
  });

  it("still returns the static public routes when sheet data is unavailable", async () => {
    mocks.getLeagueData.mockRejectedValue(new Error("sheet offline"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const entries = await sitemap();

    expect(entries.map((entry) => entry.url)).toEqual(
      STATIC_PUBLIC_PATHS.map((path) =>
        path === "/"
          ? "https://preview.example.test/"
          : `https://preview.example.test${path}`
      )
    );
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
