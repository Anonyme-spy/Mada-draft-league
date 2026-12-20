const ANANADIRVUTO_UTC_OFFSET_MINUTES = 180; // UTC+3, no DST

/**
 * Parse Antananarivo datetime string (YYYY-MM-DDTHH:mm) to Date.
 * Returns null for invalid or impossible dates.
 */
export function parseAntananarivoDateTime(
  value: string | null | undefined
): Date | null {
  if (!value) return null;

  // Validate format: YYYY-MM-DDTHH:mm
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  const y = parseInt(year, 10);
  const m = parseInt(month, 10);
  const d = parseInt(day, 10);
  const h = parseInt(hour, 10);
  const min = parseInt(minute, 10);

  // Validate time ranges
  if (h < 0 || h > 23) return null;
  if (min < 0 || min > 59) return null;

  // Construct UTC date by subtracting 3 hours (Antananarivo offset)
  const date = new Date(Date.UTC(y, m - 1, d, h - 3, min));

  if (isNaN(date.getTime())) return null;

  // Round-trip check: convert back to Antananarivo and compare
  if (formatAntananarivoInput(date) !== value) return null;

  return date;
}

/**
 * Format Date or UTC string to Antananarivo datetime-local input format (YYYY-MM-DDTHH:mm).
 * Returns empty string for invalid input.
 */
export function formatAntananarivoInput(
  value: Date | string | null | undefined
): string {
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    date = new Date(value);
    if (isNaN(date.getTime())) return "";
  } else {
    return "";
  }

  // Compute local Antananarivo time by adding offset
  const localMs = date.getTime() + ANANADIRVUTO_UTC_OFFSET_MINUTES * 60 * 1000;
  const localDate = new Date(localMs);

  const year = localDate.getUTCFullYear();
  const month = String(localDate.getUTCMonth() + 1).padStart(2, "0");
  const day = String(localDate.getUTCDate()).padStart(2, "0");
  const hour = String(localDate.getUTCHours()).padStart(2, "0");
  const minute = String(localDate.getUTCMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hour}:${minute}`;
}

/**
 * Format Date or UTC string to Antananarivo display format (DD/MM/YYYY HH:mm).
 */
export function formatAntananarivoDisplay(
  value: Date | string | null | undefined
): string {
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string") {
    date = new Date(value);
    if (isNaN(date.getTime())) return "";
  } else {
    return "";
  }

  // Compute local Antananarivo time by adding offset
  const localMs = date.getTime() + ANANADIRVUTO_UTC_OFFSET_MINUTES * 60 * 1000;
  const localDate = new Date(localMs);

  const day = String(localDate.getUTCDate()).padStart(2, "0");
  const month = String(localDate.getUTCMonth() + 1).padStart(2, "0");
  const year = localDate.getUTCFullYear();
  const hour = String(localDate.getUTCHours()).padStart(2, "0");
  const minute = String(localDate.getUTCMinutes()).padStart(2, "0");

  return `${day}/${month}/${year} ${hour}:${minute}`;
}