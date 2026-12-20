import { describe, expect, it } from "vitest";
import {
  parseAntananarivoDateTime,
  formatAntananarivoInput,
  formatAntananarivoDisplay,
} from "../lib/time/antananarivo";

describe("parseAntananarivoDateTime", () => {
  it("converts Antananarivo time to UTC (20:00 Antananarivo = 17:00 UTC)", () => {
    expect(parseAntananarivoDateTime("2026-12-18T20:00")?.toISOString()).toBe(
      "2026-12-18T17:00:00.000Z"
    );
  });

  it("converts crossing midnight (01:30 Antananarivo next day UTC)", () => {
    expect(parseAntananarivoDateTime("2026-12-18T01:30")?.toISOString()).toBe(
      "2026-12-17T22:30:00.000Z"
    );
  });

  it("rejects invalid date (Feb 30)", () => {
    expect(parseAntananarivoDateTime("2026-02-30T10:00")).toBeNull();
  });

  it("rejects invalid hour (25:00)", () => {
    expect(parseAntananarivoDateTime("2026-12-18T25:00")).toBeNull();
  });

  it("rejects non-date string", () => {
    expect(parseAntananarivoDateTime("not-a-date")).toBeNull();
  });
});

describe("formatAntananarivoInput", () => {
  it("converts UTC to Antananarivo for input field", () => {
    expect(formatAntananarivoInput("2026-12-18T17:00:00.000Z")).toBe(
      "2026-12-18T20:00"
    );
  });

  it("returns empty string for invalid input", () => {
    expect(formatAntananarivoInput("invalid")).toBe("");
  });
});

describe("formatAntananarivoDisplay", () => {
  it("formats UTC to Antananarivo display format", () => {
    expect(formatAntananarivoDisplay("2026-12-18T17:00:00.000Z")).toBe(
      "18/12/2026 20:00"
    );
  });
});