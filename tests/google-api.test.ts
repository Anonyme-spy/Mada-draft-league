import { afterEach, describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import {
  fetchGoogleSheetGrid,
  fetchPublicXlsxGrid,
} from "../lib/sheet/google-api";

describe("fetchPublicXlsxGrid", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses a public XLSX export into its sheet grid", async () => {
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([
      ["Coach", "Wins"],
      ["Anonymespy", 3],
    ]);
    XLSX.utils.book_append_sheet(workbook, sheet, "Data");
    const bytes = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(Buffer.from(bytes), { status: 200 }))
    );

    const grid = await fetchPublicXlsxGrid("public-sheet-id");

    expect(grid.Data).toEqual([
      ["Coach", "Wins"],
      ["Anonymespy", 3],
    ]);
  });
});

describe("fetchGoogleSheetGrid", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches the full Setup draft pool and formatted Discord IDs", async () => {
    const requests: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      requests.push(url);
      if (url.includes("/values/Setup!A1")) {
        return new Response(JSON.stringify({ values: [] }), { status: 200 });
      }
      if (url.includes("valueRenderOption=FORMULA")) {
        return new Response(JSON.stringify({ values: [] }), { status: 200 });
      }
      if (url.includes("/values/Data")) {
        return new Response(
          JSON.stringify({ values: [["", "", "", "886534508411777054"]] }),
          { status: 200 }
        );
      }
      if (url.includes("values:batchGet")) {
        return new Response(JSON.stringify({ valueRanges: [] }), { status: 200 });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const grid = await fetchGoogleSheetGrid("sheet-id", "api-key");

    const setupRequest = requests.find((url) =>
      url.includes("/values/Setup!A1")
    );
    expect(setupRequest).toContain("Setup!A1:Z1000");

    const dataRequest = requests.find((url) => url.includes("/values/Data"));
    expect(dataRequest).toContain("valueRenderOption=FORMATTED_VALUE");
    expect(grid.Data?.[0]?.[3]).toBe("886534508411777054");
  });

  it("rejects when the Setup logo request fails without fetching other tabs", async () => {
    const requests: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        requests.push(url);
        if (url.includes("/values/Setup!A1")) {
          return new Response(JSON.stringify({ values: [] }), { status: 200 });
        }
        if (url.includes("valueRenderOption=FORMULA")) {
          return new Response("rate limited", { status: 500 });
        }
        throw new Error(`Unexpected request: ${url}`);
      })
    );

    await expect(fetchGoogleSheetGrid("sheet-id", "api-key")).rejects.toThrow(
      "Google Sheets Setup logo fetch failed (500)"
    );
    expect(requests.some((url) => url.includes("values:batchGet"))).toBe(false);
  });
});
