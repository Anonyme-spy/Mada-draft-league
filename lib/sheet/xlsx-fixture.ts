import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";

export type SheetCell = string | number | boolean | null;
export type SheetRows = SheetCell[][];
export type SheetGrid = Record<string, SheetRows>;

const DEFAULT_FIXTURE_PATH = path.join(
  process.cwd(),
  "fixtures",
  "MDG_DL_Saison_3_-_Official.xlsx"
);

export function gridFromWorkbook(workbook: XLSX.WorkBook): SheetGrid {
  const grid: SheetGrid = {};

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const ref = sheet["!ref"];
    if (!ref) {
      grid[sheetName] = [];
      continue;
    }

    const decoded = XLSX.utils.decode_range(ref);
    const fullRange = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: decoded.e,
    });

    const rows = XLSX.utils.sheet_to_json<SheetCell[]>(sheet, {
      header: 1,
      defval: null,
      raw: true,
      range: fullRange,
    });
    grid[sheetName] = rows;
  }

  return grid;
}

export function loadXlsxFixture(fixturePath = DEFAULT_FIXTURE_PATH): SheetGrid {
  const buf = fs.readFileSync(fixturePath);
  const workbook = XLSX.read(buf, { type: "buffer", cellDates: false });
  return gridFromWorkbook(workbook);
}
