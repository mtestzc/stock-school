// Statistics helpers used by the quant lessons, backtester and risk simulator.

export function mean(xs: number[]): number {
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
}

/** Sample standard deviation (divides by n - 1). */
export function stdev(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

/** Simple returns r_t = P_t / P_{t-1} - 1. */
export function simpleReturns(prices: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < prices.length; i++) out.push(prices[i] / prices[i - 1] - 1);
  return out;
}

/** Log returns ln(P_t / P_{t-1}). These add up over time. */
export function logReturns(prices: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < prices.length; i++) out.push(Math.log(prices[i] / prices[i - 1]));
  return out;
}

export function annualizedVol(dailyReturns: number[], periods = 252): number {
  return stdev(dailyReturns) * Math.sqrt(periods);
}

/** Compound annual growth rate from a start/end value over `years`. */
export function cagr(start: number, end: number, years: number): number {
  if (start <= 0 || years <= 0) return 0;
  return (end / start) ** (1 / years) - 1;
}

/** Largest peak-to-trough fall, as a positive fraction (0.25 = -25%). */
export function maxDrawdown(values: number[]): number {
  let peak = -Infinity;
  let mdd = 0;
  for (const v of values) {
    if (v > peak) peak = v;
    if (peak > 0) mdd = Math.max(mdd, (peak - v) / peak);
  }
  return mdd;
}

export function drawdownSeries(values: number[]): number[] {
  let peak = -Infinity;
  return values.map((v) => {
    if (v > peak) peak = v;
    return peak > 0 ? -(peak - v) / peak : 0;
  });
}

/** Annualized Sharpe ratio of daily returns with a daily risk-free rate (default 0). */
export function sharpe(dailyReturns: number[], rfDaily = 0, periods = 252): number {
  const ex = dailyReturns.map((r) => r - rfDaily);
  const sd = stdev(ex);
  return sd === 0 ? 0 : (mean(ex) / sd) * Math.sqrt(periods);
}

export function covariance(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let s = 0;
  for (let i = 0; i < n; i++) s += (xs[i] - mx) * (ys[i] - my);
  return s / (n - 1);
}

export function correlation(xs: number[], ys: number[]): number {
  const sx = stdev(xs);
  const sy = stdev(ys);
  return sx && sy ? covariance(xs, ys) / (sx * sy) : 0;
}

/** Ordinary least squares y = a + b x. */
export function ols(xs: number[], ys: number[]): { alpha: number; beta: number; r2: number } {
  const vx = covariance(xs, xs);
  const beta = vx ? covariance(xs, ys) / vx : 0;
  const alpha = mean(ys) - beta * mean(xs);
  const r = correlation(xs, ys);
  return { alpha, beta, r2: r * r };
}

/** Linear-interpolated quantile, q in [0, 1]. */
export function quantile(xs: number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

export function histogram(xs: number[], bins: number, min?: number, max?: number) {
  const lo = min ?? Math.min(...xs);
  const hi = max ?? Math.max(...xs);
  const w = (hi - lo) / bins || 1;
  const counts = new Array(bins).fill(0);
  for (const x of xs) {
    const i = Math.min(bins - 1, Math.max(0, Math.floor((x - lo) / w)));
    counts[i]++;
  }
  return counts.map((c, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, count: c }));
}
