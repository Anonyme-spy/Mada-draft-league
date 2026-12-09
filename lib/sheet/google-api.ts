import type { SheetCell, SheetGrid } from "@/lib/sheet/xlsx-fixture";

const CORE_TABS = [
  "Setup",
  "Draft",
  "Schedule",
  "Transactions",
  "Match Stats",
];

function extractTabNameFromRange(range: string): string {
  const bangIdx = range.indexOf("!");
  if (bangIdx === -1) return range;
  return range.slice(0, bangIdx).replace(/^'(.*)'$/, "$1");
}

function normalizeRows(values: unknown[][] | undefined): SheetCell[][] {
  if (!values) return [];
  return values.map((row) =>
    row.map((cell) => {
      if (cell === "" || cell === undefined || cell === null) return null;
      if (typeof cell === "number" || typeof cell === "boolean") return cell;
      return String(cell);
    })
  );
}

export async function fetchGoogleSheetGrid(
  sheetId: string,
  apiKey: string
): Promise<SheetGrid> {
  // First fetch Setup to discover the canonical coach tab names
  const setupUrl = new URL(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/Setup!A1:Z30`
  );
  setupUrl.searchParams.set("key", apiKey);
  setupUrl.searchParams.set("valueRenderOption", "UNFORMATTED_VALUE");

  const setupRes = await fetch(setupUrl.toString(), {
    next: { revalidate: 3600, tags: ["league-data"] },
  });
  if (!setupRes.ok) {
    throw new Error(`Google Sheets Setup fetch failed (${setupRes.status})`);
  }
  const setupJson = (await setupRes.json()) as { values?: unknown[][] };
  const setupRows = normalizeRows(setupJson.values);

  const playersCount = Number(setupRows[6]?.[6] ?? 14);
  const coachNames: string[] = [];
  for (let r = 4; r < 4 + playersCount; r += 1) {
    const name = setupRows[r]?.[10];
    if (typeof name === "string" && name.trim()) {
      coachNames.push(name.trim());
    }
  }

  const tabsToFetch = [...CORE_TABS, ...coachNames];
  const batchUrl = new URL(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchGet`
  );
  batchUrl.searchParams.set("key", apiKey);
  batchUrl.searchParams.set("valueRenderOption", "UNFORMATTED_VALUE");
  for (const tab of tabsToFetch) {
    batchUrl.searchParams.append("ranges", `'${tab.replace(/'/g, "''")}'!A1:ZZ250`);
  }

  const batchRes = await fetch(batchUrl.toString(), {
    next: { revalidate: 3600, tags: ["league-data"] },
  });
  if (!batchRes.ok) {
    throw new Error(`Google Sheets batchGet failed (${batchRes.status})`);
  }

  const batchJson = (await batchRes.json()) as {
    valueRanges?: Array<{ range: string; values?: unknown[][] }>;
  };

  const grid: SheetGrid = { Setup: setupRows };
  for (const vr of batchJson.valueRanges ?? []) {
    const tabName = extractTabNameFromRange(vr.range);
    grid[tabName] = normalizeRows(vr.values);
  }

  return grid;
}
