// Simplified US federal tax math for the taxes lesson.
// Source: IRS Rev. Proc. 2025-32 (tax year 2026), single filers only.
// https://www.irs.gov/pub/irs-drop/rp-25-32.pdf
// Ignores state tax, the 3.8% Net Investment Income Tax, AMT, credits, etc.

export const TAX_YEAR = 2026;
export const STANDARD_DEDUCTION_SINGLE = 16_100;

/** [upper bound of bracket, rate]. Single filers, 2026. */
export const ORDINARY_BRACKETS_SINGLE: [number, number][] = [
  [12_400, 0.1],
  [50_400, 0.12],
  [105_700, 0.22],
  [201_775, 0.24],
  [256_225, 0.32],
  [640_600, 0.35],
  [Infinity, 0.37],
];

/** Long-term capital gains: 0% up to this taxable income, 15% up to the next, 20% above. */
export const LTCG_SINGLE = { zeroMax: 49_450, fifteenMax: 545_500 };

export function ordinaryTax(taxable: number): number {
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of ORDINARY_BRACKETS_SINGLE) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return tax;
}

/**
 * Tax on a long-term gain that sits "on top of" other taxable income
 * (gains fill the brackets after ordinary income).
 */
export function longTermGainTax(otherTaxable: number, gain: number): number {
  if (gain <= 0) return 0;
  const start = Math.max(0, otherTaxable);
  const end = start + gain;
  const zeroPart = Math.max(0, Math.min(end, LTCG_SINGLE.zeroMax) - start);
  const fifteenPart = Math.max(0, Math.min(end, LTCG_SINGLE.fifteenMax) - Math.max(start, LTCG_SINGLE.zeroMax));
  const twentyPart = gain - zeroPart - fifteenPart;
  return fifteenPart * 0.15 + twentyPart * 0.2;
}

/** Short-term gains are taxed like wages: extra ordinary tax caused by the gain. */
export function shortTermGainTax(otherTaxable: number, gain: number): number {
  if (gain <= 0) return 0;
  return ordinaryTax(otherTaxable + gain) - ordinaryTax(otherTaxable);
}

/** Long-term means held MORE than one year (IRS Topic 409). */
export function isLongTerm(buy: Date, sell: Date): boolean {
  const anniversary = new Date(buy);
  anniversary.setFullYear(anniversary.getFullYear() + 1);
  return sell.getTime() > anniversary.getTime();
}

/** Net capital loss you can deduct against other income per year (single). */
export const CAPITAL_LOSS_LIMIT = 3_000;
