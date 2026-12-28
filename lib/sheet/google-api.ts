import * as XLSX from "xlsx";
import {
  gridFromWorkbook,
  type SheetCell,
  type SheetGrid,
} from "@/lib/sheet/xlsx-fixture";

const CORE_TABS = [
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
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/Setup!A1:Z1000`
  );
  setupUrl.searchParams.set("key", apiKey);
  setupUrl.searchParams.set("valueRenderOption", "UNFORMATTED_VALUE");

  const setupRes = await fetch(setupUrl.toString(), {
    cache: "no-store",
  });
  if (!setupRes.ok) {
    throw new Error(`Google Sheets Setup fetch failed (${setupRes.status})`);
  }
  const setupJson = (await setupRes.json()) as { values?: unknown[][] };
  const setupRows = normalizeRows(setupJson.values);

  const playersCount = Number(setupRows[6]?.[6] ?? 14);

  // Logos are =IMAGE() formulas, which only the FORMULA render option returns.
  const logoUrlRequest = new URL(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/Setup!M5:M${4 + playersCount}`
  );
  logoUrlRequest.searchParams.set("key", apiKey);
  logoUrlRequest.searchParams.set("valueRenderOption", "FORMULA");
  const logoRes = await fetch(logoUrlRequest.toString(), { cache: "no-store" });
  if (!logoRes.ok) {
    console.warn(`Google Sheets Setup logo fetch failed (${logoRes.status})`);
    throw new Error(`Google Sheets Setup logo fetch failed (${logoRes.status})`);
  }
  const logoJson = (await logoRes.json()) as { values?: unknown[][] };
  normalizeRows(logoJson.values).forEach((row, i) => {
    const target = setupRows[4 + i];
    if (target && row[0]) target[12] = row[0];
  });

  // Discord IDs are 18-digit snowflakes; formatted values keep them as strings.
  const dataUrl = new URL(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values/Data!A1:ZZ250`
  );
  dataUrl.searchParams.set("key", apiKey);
  dataUrl.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
  const dataRes = await fetch(dataUrl.toString(), { cache: "no-store" });
  if (!dataRes.ok) {
    throw new Error(`Google Sheets Data fetch failed (${dataRes.status})`);
  }
  const dataJson = (await dataRes.json()) as { values?: unknown[][] };
  const dataRows = normalizeRows(dataJson.values);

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
    cache: "no-store",
  });
  if (!batchRes.ok) {
    throw new Error(`Google Sheets batchGet failed (${batchRes.status})`);
  }

  const batchJson = (await batchRes.json()) as {
    valueRanges?: Array<{ range: string; values?: unknown[][] }>;
  };

  const grid: SheetGrid = { Setup: setupRows, Data: dataRows };
  for (const vr of batchJson.valueRanges ?? []) {
    const tabName = extractTabNameFromRange(vr.range);
    grid[tabName] = normalizeRows(vr.values);
  }

  return grid;
}

/**
 * Keyless live fetch for a publicly shared sheet ("anyone with the link").
 * Downloads the whole workbook as xlsx and parses it like the local fixture.
 */
export async function fetchPublicXlsxGrid(sheetId: string): Promise<SheetGrid> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    sheetId
  )}/export?format=xlsx`;
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) {
    throw new Error(`Google Sheets public export failed (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  // Private/unshared sheets answer with an HTML login page, not a zip.
  if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
    throw new Error(
      "Google Sheets public export refused: the sheet is not shared publicly"
    );
  }
  const workbook = XLSX.read(buf, { type: "buffer", cellDates: false });
  return gridFromWorkbook(workbook);
}
