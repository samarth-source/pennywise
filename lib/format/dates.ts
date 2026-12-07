const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function parseDateParts(isoDate: string): {
  year: number;
  month: number;
  day: number;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Invalid ISO date "${isoDate}". Expected YYYY-MM-DD.`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Out-of-range ISO date "${isoDate}".`);
  }

  return { year, month, day };
}

function parseMonthParts(monthOrDate: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(monthOrDate.trim());
  if (!match) {
    throw new Error(
      `Invalid month key "${monthOrDate}". Expected YYYY-MM or YYYY-MM-DD.`,
    );
  }

  const year = Number(match[1]);
  const month = Number(match[2]);

  if (month < 1 || month > 12) {
    throw new Error(`Out-of-range month in "${monthOrDate}".`);
  }

  return { year, month };
}

/**
 * Formats an ISO `YYYY-MM-DD` date string as `07 Dec 2026` without local timezone shift.
 */
export function formatDisplayDate(isoDate: string): string {
  const { year, month, day } = parseDateParts(isoDate);
  const dd = String(day).padStart(2, "0");
  return `${dd} ${SHORT_MONTHS[month - 1]} ${year}`;
}

/**
 * Formats an ISO `YYYY-MM-DD` date string as `07 Dec`.
 */
export function formatShortDate(isoDate: string): string {
  const { month, day } = parseDateParts(isoDate);
  const dd = String(day).padStart(2, "0");
  return `${dd} ${SHORT_MONTHS[month - 1]}`;
}

/**
 * Formats `YYYY-MM` or `YYYY-MM-01` as `Dec 2026` (or `December 2026` when `full` is true).
 */
export function formatMonthLabel(monthKey: string, full = false): string {
  const { year, month } = parseMonthParts(monthKey);
  const name = full ? FULL_MONTHS[month - 1] : SHORT_MONTHS[month - 1];
  return `${name} ${year}`;
}

/**
 * Formats `YYYY-MM` or `YYYY-MM-01` as a short month name (`Dec`).
 */
export function formatMonthShort(monthKey: string): string {
  const { month } = parseMonthParts(monthKey);
  return SHORT_MONTHS[month - 1];
}

/**
 * Extracts `YYYY-MM` from an ISO `YYYY-MM-DD` date string.
 */
export function getMonthKeyFromDate(isoDate: string): string {
  const { year, month } = parseDateParts(isoDate);
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Normalizes `YYYY-MM` or `YYYY-MM-DD` to the first day of that month (`YYYY-MM-01`).
 */
export function toMonthStartDate(monthOrDate: string): string {
  const { year, month } = parseMonthParts(monthOrDate);
  return `${year}-${String(month).padStart(2, "0")}-01`;
}
