import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGoogleSheetGrid } from "../lib/sheet/google-api";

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
});
