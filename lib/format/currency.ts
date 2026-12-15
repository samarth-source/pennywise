const indianIntegerFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export interface FormatINROptions {
  showDecimals?: boolean;
  showSign?: boolean;
}

/**
 * Validates that a monetary amount is a safe integer in paise.
 */
export function assertSafePaise(value: number, label = "amountPaise"): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(
      `Invalid monetary value for ${label}: expected safe integer paise, received ${value}`,
    );
  }
  return value;
}

/**
 * Sums an array of integer paise amounts while validating safe-integer bounds.
 */
export function sumPaise(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    assertSafePaise(value);
    total += value;
    assertSafePaise(total, "sumPaise");
  }
  return total;
}

/**
 * Subtracts integer paise amounts (`a - b`) with safe-integer validation.
 */
export function subtractPaise(a: number, b: number): number {
  assertSafePaise(a, "minuend");
  assertSafePaise(b, "subtrahend");
  return assertSafePaise(a - b, "difference");
}

/**
 * Computes percentage rounded to one decimal place (e.g. 84.5) using integer scaling.
 */
export function calculatePercentageTenths(
  partPaise: number,
  totalPaise: number,
): number {
  assertSafePaise(partPaise, "partPaise");
  assertSafePaise(totalPaise, "totalPaise");

  if (totalPaise <= 0 || partPaise === 0) {
    return 0;
  }

  return Math.round((partPaise * 1000) / totalPaise) / 10;
}

/**
 * Computes month-over-month percentage change rounded to one decimal place.
 * Returns `null` when `previousPaise` is zero or negative.
 */
export function calculatePercentDelta(
  currentPaise: number,
  previousPaise: number,
): number | null {
  assertSafePaise(currentPaise, "currentPaise");
  assertSafePaise(previousPaise, "previousPaise");

  if (previousPaise <= 0) {
    return null;
  }

  return Math.round(((currentPaise - previousPaise) * 1000) / previousPaise) / 10;
}

/**
 * Formats integer paise in Indian Rupees (e.g. `12500000` -> `₹1,25,000.00`)
 * without performing floating-point division on the monetary value.
 */
export function formatINR(
  amountPaise: number,
  options: FormatINROptions = {},
): string {
  assertSafePaise(amountPaise);
  const { showDecimals = true, showSign = false } = options;

  const isNegative = amountPaise < 0;
  const absPaise = Math.abs(amountPaise);

  let prefix = "";
  if (isNegative) {
    prefix = "-";
  } else if (showSign && amountPaise > 0) {
    prefix = "+";
  }

  if (!showDecimals) {
    const roundedRupees = Math.trunc((absPaise + 50) / 100);
    return `${prefix}₹${indianIntegerFormatter.format(roundedRupees)}`;
  }

  const wholeRupees = Math.trunc(absPaise / 100);
  const remainderPaise = absPaise % 100;
  const formattedWhole = indianIntegerFormatter.format(wholeRupees);
  const formattedPaise = String(remainderPaise).padStart(2, "0");

  return `${prefix}₹${formattedWhole}.${formattedPaise}`;
}

/**
 * Formats integer paise in compact Indian units (`Cr`, `L`, `K`) for chart axes.
 */
export function formatCompactINR(amountPaise: number): string {
  assertSafePaise(amountPaise);

  const sign = amountPaise < 0 ? "-" : "";
  const absPaise = Math.abs(amountPaise);
  const absRupees = Math.trunc((absPaise + 50) / 100);

  if (absRupees >= 10_000_000) {
    const tenthsCr = Math.round((absRupees * 10) / 10_000_000);
    const whole = Math.trunc(tenthsCr / 10);
    const dec = tenthsCr % 10;
    return `${sign}₹${dec === 0 ? whole : `${whole}.${dec}`}Cr`;
  }

  if (absRupees >= 100_000) {
    const tenthsL = Math.round((absRupees * 10) / 100_000);
    const whole = Math.trunc(tenthsL / 10);
    const dec = tenthsL % 10;
    return `${sign}₹${dec === 0 ? whole : `${whole}.${dec}`}L`;
  }

  if (absRupees >= 1_000) {
    const tenthsK = Math.round((absRupees * 10) / 1_000);
    const whole = Math.trunc(tenthsK / 10);
    const dec = tenthsK % 10;
    return `${sign}₹${dec === 0 ? whole : `${whole}.${dec}`}K`;
  }

  return `${sign}₹${absRupees}`;
}

/**
 * Formats integer paise into a plain decimal string (e.g. `14500000` -> `"145000.00"`)
 * for CSV export and form inputs without floating-point arithmetic.
 */
export function formatPaiseDecimal(amountPaise: number): string {
  assertSafePaise(amountPaise);
  const sign = amountPaise < 0 ? "-" : "";
  const abs = Math.abs(amountPaise);
  const whole = Math.trunc(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}${whole}.${frac}`;
}

/**
 * Deterministically parses an INR rupee string (e.g. `"₹1,25,000.50"`, `"4500"`,
 * `"-250.5"`) into integer paise without using floating-point multiplication.
 */
export function parseRupeesToPaise(input: string): number {
  const cleaned = input.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) {
    throw new Error("Monetary input cannot be empty.");
  }

  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) {
    throw new Error(`Invalid INR amount format: "${input}"`);
  }

  const [, signSymbol, wholePart, fracPart = ""] = match;
  if (fracPart.length > 2) {
    throw new Error(
      `Invalid INR precision: "${input}" has more than 2 decimal places.`,
    );
  }

  const rupees = Number(wholePart);
  const paiseDigits = Number(fracPart.padEnd(2, "0"));
  const combined = rupees * 100 + paiseDigits;
  const signed = signSymbol === "-" ? -combined : combined;

  return assertSafePaise(signed, "parsedPaise");
}
