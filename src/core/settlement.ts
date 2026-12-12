// US stock trades settle T+1 (one business day after the trade) since May 28, 2024.
// Source: https://www.sec.gov/oiea/investor-alerts-and-bulletins/new-t1-settlement-cycle-what-investors-need-know-investor
// Simplification: skips weekends only, not market holidays.

export function isWeekend(d: Date): boolean {
  const w = d.getUTCDay();
  return w === 0 || w === 6;
}

export function addBusinessDays(d: Date, n: number): Date {
  const out = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  let left = n;
  while (left > 0) {
    out.setUTCDate(out.getUTCDate() + 1);
    if (!isWeekend(out)) left--;
  }
  return out;
}

export function settlementDate(trade: Date, cycle = 1): Date {
  return addBusinessDays(trade, cycle);
}
