// All money in this app is stored as integer cents to avoid floating point
// errors such as 0.1 + 0.2 !== 0.3. Convert to dollars only for display.

export type Cents = number;

export function dollarsToCents(dollars: number): Cents {
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: Cents): number {
  return cents / 100;
}

/** Format cents as a US dollar string, e.g. 123456 -> "$1,234.56". */
export function fmtMoney(cents: Cents, opts: { sign?: boolean } = {}): string {
  const neg = cents < 0;
  const abs = Math.abs(cents) / 100;
  const s = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (neg) return `-$${s}`;
  return opts.sign && cents > 0 ? `+$${s}` : `$${s}`;
}

/** Format a plain dollar number (not cents). */
export function fmtDollars(dollars: number, digits = 2): string {
  const neg = dollars < 0;
  const s = Math.abs(dollars).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return neg ? `-$${s}` : `$${s}`;
}

export function fmtPct(fraction: number, digits = 2, sign = false): string {
  const v = (fraction * 100).toFixed(digits);
  return sign && fraction > 0 ? `+${v}%` : `${v}%`;
}

/** Multiply a cents price by a share count; result stays integer. */
export function lineTotal(priceCents: Cents, qty: number): Cents {
  return priceCents * qty;
}
