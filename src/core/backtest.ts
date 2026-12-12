// Backtester. Long-or-flat strategies on daily closes, with trading costs and a
// chronological train/test split.
//
// Timing rule (the honest way): the signal computed from the close of day t
// sets the position held from t to t+1. So it can only earn day t+1's return.
// The `lookahead` flag deliberately breaks this rule to show how a tiny bug
// creates fake profits.
import { rsi, sma } from './indicators';
import { cagr, maxDrawdown, sharpe, stdev } from './stats';

export type StrategyKind = 'sma_cross' | 'momentum' | 'rsi_reversion' | 'breakout' | 'buy_hold';

export interface StrategySpec {
  kind: StrategyKind;
  /** sma_cross: fast, slow. momentum: lookback. rsi_reversion: period, buyBelow, sellAbove. breakout: lookback. */
  params: Record<string, number>;
}

export interface Costs {
  /** Half the bid/ask spread you pay on each trade, in basis points (1 bp = 0.01%). */
  spreadBps: number;
  /** Extra price slippage per trade, in basis points. */
  slippageBps: number;
  /** Flat commission per trade in dollars. */
  commission: number;
}

export const DEFAULT_COSTS: Costs = { spreadBps: 5, slippageBps: 5, commission: 0 };

export const STRATEGY_INFO: Record<StrategyKind, { label: string; params: { key: string; label: string; min: number; max: number; step: number; def: number }[]; explain: string }> = {
  sma_cross: {
    label: 'Moving-average crossover',
    params: [
      { key: 'fast', label: 'Fast SMA days', min: 2, max: 100, step: 1, def: 20 },
      { key: 'slow', label: 'Slow SMA days', min: 5, max: 300, step: 5, def: 100 },
    ],
    explain: 'Hold the stock when the fast average is above the slow average (an uptrend), otherwise hold cash.',
  },
  momentum: {
    label: 'Time-series momentum',
    params: [{ key: 'lookback', label: 'Lookback days', min: 5, max: 300, step: 5, def: 126 }],
    explain: 'Hold the stock if its price is higher than it was N days ago, otherwise hold cash.',
  },
  rsi_reversion: {
    label: 'RSI mean reversion',
    params: [
      { key: 'period', label: 'RSI period', min: 2, max: 30, step: 1, def: 14 },
      { key: 'buyBelow', label: 'Buy when RSI below', min: 5, max: 50, step: 1, def: 30 },
      { key: 'sellAbove', label: 'Sell when RSI above', min: 50, max: 95, step: 1, def: 55 },
    ],
    explain: 'Buy after a sharp drop (low RSI), sell after a bounce (high RSI). Bets that moves reverse.',
  },
  breakout: {
    label: 'Channel breakout',
    params: [{ key: 'lookback', label: 'Channel days', min: 5, max: 250, step: 5, def: 55 }],
    explain: 'Buy when price closes at a new N-day high; sell when it closes at a new N/2-day low.',
  },
  buy_hold: {
    label: 'Buy and hold',
    params: [],
    explain: 'Buy on the first day and never sell. The benchmark every strategy must beat after costs.',
  },
};

/** Target position (0 = cash, 1 = fully invested) decided at each close, using data up to that close only. */
export function signals(closes: number[], spec: StrategySpec): number[] {
  const n = closes.length;
  const pos = new Array(n).fill(0);
  const p = spec.params;
  switch (spec.kind) {
    case 'buy_hold':
      return pos.fill(1);
    case 'sma_cross': {
      const f = sma(closes, Math.max(1, Math.round(p.fast)));
      const s = sma(closes, Math.max(1, Math.round(p.slow)));
      for (let i = 0; i < n; i++) pos[i] = f[i] > s[i] ? 1 : 0;
      return pos;
    }
    case 'momentum': {
      const L = Math.max(1, Math.round(p.lookback));
      for (let i = L; i < n; i++) pos[i] = closes[i] > closes[i - L] ? 1 : 0;
      return pos;
    }
    case 'rsi_reversion': {
      const r = rsi(closes, Math.max(2, Math.round(p.period)));
      let held = 0;
      for (let i = 0; i < n; i++) {
        if (!Number.isNaN(r[i])) {
          if (held === 0 && r[i] < p.buyBelow) held = 1;
          else if (held === 1 && r[i] > p.sellAbove) held = 0;
        }
        pos[i] = held;
      }
      return pos;
    }
    case 'breakout': {
      const L = Math.max(2, Math.round(p.lookback));
      const X = Math.max(1, Math.round(L / 2));
      let held = 0;
      for (let i = L; i < n; i++) {
        let hi = -Infinity;
        for (let j = i - L; j < i; j++) hi = Math.max(hi, closes[j]);
        let lo = Infinity;
        for (let j = i - X; j < i; j++) lo = Math.min(lo, closes[j]);
        if (held === 0 && closes[i] > hi) held = 1;
        else if (held === 1 && closes[i] < lo) held = 0;
        pos[i] = held;
      }
      return pos;
    }
  }
}

export interface SegmentStats {
  start: number;
  end: number;
  totalReturn: number;
  cagr: number;
  vol: number;
  sharpe: number;
  maxDrawdown: number;
  trades: number;
  exposure: number;
  costsPaid: number;
}

export interface BacktestResult {
  equity: number[];
  buyHold: number[];
  position: number[];
  /** Indices where the position changed. */
  tradeDays: number[];
  splitIndex: number;
  train: { strategy: SegmentStats; buyHold: SegmentStats };
  test: { strategy: SegmentStats; buyHold: SegmentStats };
  all: { strategy: SegmentStats; buyHold: SegmentStats };
}

export interface BacktestOptions {
  initial: number;
  costs: Costs;
  /** Fraction of the data used for training, e.g. 0.7. The rest is the test period. */
  trainFraction: number;
  /** BUG DEMO: trade on the same close the signal uses. Never do this. */
  lookahead?: boolean;
}

/** Run positions through prices. Costs are charged whenever the position changes. */
export function simulate(
  closes: number[],
  pos: number[],
  initial: number,
  costs: Costs,
  lookahead = false,
): { equity: number[]; costs: number[]; held: number[] } {
  const n = closes.length;
  const equity = new Array(n).fill(initial);
  const costArr = new Array(n).fill(0);
  const held = new Array(n).fill(0);
  let prevHeld = 0;
  const rate = (costs.spreadBps + costs.slippageBps) / 10_000;
  for (let t = 1; t < n; t++) {
    // Position held over (t-1, t]. Honest: decided at close t-1. Lookahead bug: decided at close t.
    const h = lookahead ? pos[t] : pos[t - 1];
    held[t] = h;
    let e = equity[t - 1];
    const change = Math.abs(h - prevHeld);
    let c = 0;
    if (change > 0) {
      c = e * change * rate + costs.commission;
      e -= c;
    }
    const r = closes[t] / closes[t - 1] - 1;
    e = e * (1 + h * r);
    equity[t] = e;
    costArr[t] = c;
    prevHeld = h;
  }
  return { equity, costs: costArr, held };
}

function segment(equity: number[], held: number[], costArr: number[], start: number, end: number): SegmentStats {
  const vals = equity.slice(start, end + 1);
  const rets: number[] = [];
  for (let i = 1; i < vals.length; i++) rets.push(vals[i] / vals[i - 1] - 1);
  let trades = 0;
  let exposed = 0;
  let costsPaid = 0;
  for (let t = start + 1; t <= end; t++) {
    if (held[t] !== held[t - 1]) trades++;
    if (held[t] > 0) exposed++;
    costsPaid += costArr[t];
  }
  const years = (end - start) / 252;
  return {
    start,
    end,
    totalReturn: vals[vals.length - 1] / vals[0] - 1,
    cagr: cagr(vals[0], vals[vals.length - 1], years),
    vol: stdev(rets) * Math.sqrt(252),
    sharpe: sharpe(rets),
    maxDrawdown: maxDrawdown(vals),
    trades,
    exposure: end > start ? exposed / (end - start) : 0,
    costsPaid,
  };
}

export function backtest(closes: number[], spec: StrategySpec, opts: BacktestOptions): BacktestResult {
  const n = closes.length;
  if (n < 3) throw new Error('Need at least 3 prices to backtest.');
  const pos = signals(closes, spec);
  const sim = simulate(closes, pos, opts.initial, opts.costs, !!opts.lookahead);
  const bhPos = new Array(n).fill(1);
  const bh = simulate(closes, bhPos, opts.initial, opts.costs, false);
  const split = Math.min(n - 2, Math.max(1, Math.floor((n - 1) * opts.trainFraction)));
  const tradeDays: number[] = [];
  for (let t = 1; t < n; t++) if (sim.held[t] !== sim.held[t - 1]) tradeDays.push(t);
  return {
    equity: sim.equity,
    buyHold: bh.equity,
    position: sim.held,
    tradeDays,
    splitIndex: split,
    train: {
      strategy: segment(sim.equity, sim.held, sim.costs, 0, split),
      buyHold: segment(bh.equity, bh.held, bh.costs, 0, split),
    },
    test: {
      strategy: segment(sim.equity, sim.held, sim.costs, split, n - 1),
      buyHold: segment(bh.equity, bh.held, bh.costs, split, n - 1),
    },
    all: {
      strategy: segment(sim.equity, sim.held, sim.costs, 0, n - 1),
      buyHold: segment(bh.equity, bh.held, bh.costs, 0, n - 1),
    },
  };
}

/**
 * Grid-search parameters on the TRAINING data only, pick the best Sharpe,
 * then report how that choice did on the unseen test data.
 */
export function optimizeOnTrain(
  closes: number[],
  kind: StrategyKind,
  opts: BacktestOptions,
  maxCombos = 400,
): { best: StrategySpec; trainSharpe: number; tried: { params: Record<string, number>; train: number; test: number }[] } {
  const info = STRATEGY_INFO[kind];
  const grids = info.params.map((p) => {
    const steps = Math.max(2, Math.min(12, Math.round((p.max - p.min) / p.step) + 1));
    const vals: number[] = [];
    for (let i = 0; i < steps; i++) vals.push(Math.round((p.min + ((p.max - p.min) * i) / (steps - 1)) / p.step) * p.step);
    return { key: p.key, vals: [...new Set(vals)] };
  });
  let combos: Record<string, number>[] = [{}];
  for (const g of grids) {
    const next: Record<string, number>[] = [];
    for (const c of combos) for (const v of g.vals) next.push({ ...c, [g.key]: v });
    combos = next;
  }
  combos = combos.filter((c) => kind !== 'sma_cross' || c.fast < c.slow).slice(0, maxCombos);
  const tried: { params: Record<string, number>; train: number; test: number }[] = [];
  let best: StrategySpec = { kind, params: combos[0] ?? {} };
  let bestSharpe = -Infinity;
  for (const params of combos) {
    const r = backtest(closes, { kind, params }, opts);
    tried.push({ params, train: r.train.strategy.sharpe, test: r.test.strategy.sharpe });
    if (r.train.strategy.sharpe > bestSharpe) {
      bestSharpe = r.train.strategy.sharpe;
      best = { kind, params };
    }
  }
  return { best, trainSharpe: bestSharpe, tried };
}

