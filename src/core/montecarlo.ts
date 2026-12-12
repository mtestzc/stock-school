// Monte Carlo risk simulation: run thousands of possible futures and look at
// the spread of outcomes, not a single forecast.
import { mulberry32, randn } from './sim';
import { maxDrawdown, quantile } from './stats';

export interface MCOptions {
  initial: number;
  /** Added at the end of each month. */
  monthlyContribution: number;
  years: number;
  paths: number;
  seed: number;
  method: 'normal' | 'bootstrap';
  /** For 'normal': expected annual return and volatility. */
  mu?: number;
  sigma?: number;
  /** For 'bootstrap': historical daily returns to resample from. */
  dailyReturns?: number[];
  /** Annual fees as a fraction, e.g. 0.001 for 0.1%. */
  annualFee?: number;
}

export interface MCResult {
  /** Month index for each step (0..months). */
  months: number[];
  bands: { p5: number[]; p25: number[]; p50: number[]; p75: number[]; p95: number[] };
  finals: number[];
  contributed: number;
  probLoss: number;
  maxDrawdowns: number[];
  samplePaths: number[][];
  var95: number;
  cvar95: number;
}

const DAYS_PER_MONTH = 21;

export function runMonteCarlo(o: MCOptions): MCResult {
  const rng = mulberry32(o.seed);
  const months = Math.round(o.years * 12);
  const steps = months * DAYS_PER_MONTH;
  const dt = 1 / 252;
  const feeDaily = (o.annualFee ?? 0) / 252;
  const mu = o.mu ?? 0.07;
  const sigma = o.sigma ?? 0.16;
  const hist = o.dailyReturns && o.dailyReturns.length > 20 ? o.dailyReturns : null;
  if (o.method === 'bootstrap' && !hist) throw new Error('Bootstrap needs at least 20 historical daily returns.');
  const byMonth: number[][] = Array.from({ length: months + 1 }, () => new Array(o.paths));
  const finals: number[] = [];
  const mdds: number[] = [];
  const samplePaths: number[][] = [];
  const contributed = o.initial + o.monthlyContribution * months;
  for (let p = 0; p < o.paths; p++) {
    let v = o.initial;
    const path = [v];
    let peak = v;
    let mdd = 0;
    byMonth[0][p] = v;
    for (let s = 1; s <= steps; s++) {
      let r: number;
      if (o.method === 'bootstrap') r = hist![Math.floor(rng() * hist!.length)];
      else r = Math.exp((mu - 0.5 * sigma * sigma) * dt + sigma * Math.sqrt(dt) * randn(rng)) - 1;
      v = v * (1 + r - feeDaily);
      if (v > peak) peak = v;
      if (peak > 0) mdd = Math.max(mdd, (peak - v) / peak);
      if (s % DAYS_PER_MONTH === 0) {
        v += o.monthlyContribution;
        if (v > peak) peak = v;
        const m = s / DAYS_PER_MONTH;
        byMonth[m][p] = v;
        if (p < 40) path.push(v);
      }
    }
    finals.push(v);
    mdds.push(mdd);
    if (p < 40) samplePaths.push(path);
  }
  const band = (q: number) => byMonth.map((vals) => quantile(vals, q));
  const losses = finals.map((f) => contributed - f).sort((a, b) => b - a);
  const tail = losses.slice(0, Math.max(1, Math.floor(o.paths * 0.05)));
  return {
    months: byMonth.map((_, i) => i),
    bands: { p5: band(0.05), p25: band(0.25), p50: band(0.5), p75: band(0.75), p95: band(0.95) },
    finals,
    contributed,
    probLoss: finals.filter((f) => f < contributed).length / o.paths,
    maxDrawdowns: mdds,
    samplePaths,
    var95: quantile(losses, 0.05) > 0 ? quantile(losses, 0.05) : 0,
    cvar95: Math.max(0, tail.reduce((s, x) => s + x, 0) / tail.length),
  };
}

export interface TradeRiskOptions {
  startEquity: number;
  /** Fraction of equity risked per trade, e.g. 0.01 = 1%. */
  riskPerTrade: number;
  winRate: number;
  /** Average win as a multiple of the amount risked (reward:risk). */
  rewardRisk: number;
  trades: number;
  paths: number;
  seed: number;
  /** Equity level counted as "ruin", as a fraction of start, e.g. 0.5. */
  ruinLevel: number;
  /** Trading costs per trade, in R (fraction of the amount risked). */
  costR?: number;
}

/** Simulate sequences of trades to see streaks, drawdowns and risk of ruin. */
export function runTradeRisk(o: TradeRiskOptions) {
  const rng = mulberry32(o.seed);
  const finals: number[] = [];
  const mdds: number[] = [];
  const streaks: number[] = [];
  const samplePaths: number[][] = [];
  let ruined = 0;
  for (let p = 0; p < o.paths; p++) {
    let e = o.startEquity;
    const path = [e];
    let streak = 0;
    let worst = 0;
    let hitRuin = false;
    for (let t = 0; t < o.trades; t++) {
      const risk = e * o.riskPerTrade;
      e -= risk * (o.costR ?? 0);
      if (rng() < o.winRate) {
        e += risk * o.rewardRisk;
        streak = 0;
      } else {
        e -= risk;
        streak++;
        worst = Math.max(worst, streak);
      }
      if (e <= o.startEquity * o.ruinLevel) hitRuin = true;
      path.push(e);
    }
    if (hitRuin) ruined++;
    finals.push(e);
    mdds.push(maxDrawdown(path));
    streaks.push(worst);
    if (p < 40) samplePaths.push(path);
  }
  const expectancyR = o.winRate * o.rewardRisk - (1 - o.winRate) - (o.costR ?? 0);
  return {
    finals,
    maxDrawdowns: mdds,
    worstStreaks: streaks,
    samplePaths,
    riskOfRuin: ruined / o.paths,
    expectancyR,
    medianFinal: quantile(finals, 0.5),
  };
}
