import { assertSafePaise, formatINR } from "@/lib/format/currency";
import { formatDisplayDate } from "@/lib/format/dates";
import type { TransactionWithCategory } from "@/lib/types/finance";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escapes a CSV cell according to RFC 4180 and neutralizes spreadsheet
 * formula injection by prefixing values starting with `=`, `+`, `-`, `@`,
 * tab, or CR with a leading single quote.
 */
export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return "";
  }

  let str = String(value);
  if (FORMULA_PREFIX.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Formats integer paise to a plain decimal INR string (`145000.00`) without
 * floating-point arithmetic.
 */
function formatPaiseDecimal(amountPaise: number): string {
  assertSafePaise(amountPaise);
  const sign = amountPaise < 0 ? "-" : "";
  const abs = Math.abs(amountPaise);
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}${whole}.${frac}`;
}

/**
 * Builds a UTF-8 BOM-prefixed CSV string for transactions export.
 */
export function buildTransactionsCsv(
  transactions: TransactionWithCategory[],
): string {
  const headers = [
    "Date",
    "Formatted Date",
    "Description",
    "Category",
    "Type",
    "Amount (INR)",
    "Formatted Amount",
    "Notes",
  ];

  const rows = transactions.map((tx) => [
    escapeCsvCell(tx.occurredOn),
    escapeCsvCell(formatDisplayDate(tx.occurredOn)),
    escapeCsvCell(tx.description),
    escapeCsvCell(tx.category.name),
    escapeCsvCell(tx.type),
    escapeCsvCell(formatPaiseDecimal(tx.amountPaise)),
    escapeCsvCell(formatINR(tx.amountPaise)),
    escapeCsvCell(tx.notes ?? ""),
  ]);

  const lines = [
    headers.map((h) => escapeCsvCell(h)).join(","),
    ...rows.map((row) => row.join(",")),
  ];

  return `\uFEFF${lines.join("\r\n")}`;
}
