import { describe, expect, it } from 'vitest';
import { parsePriceCsv, datasetFromTiingo, simulatedDataset } from '../src/core/data';
import { atr, ema, rsi, sma } from '../src/core/indicators';
import { accuracy, baselineAccuracy, makeFeatures, trainLogistic } from '../src/core/ml';
import { runMonteCarlo, runTradeRisk } from '../src/core/montecarlo';
import { fmtMoney, dollarsToCents } from '../src/core/money';
import { settlementDate } from '../src/core/settlement';
import { generateBars, SIM_INSTRUMENTS } from '../src/core/sim';
import { cagr, maxDrawdown, ols, quantile, stdev } from '../src/core/stats';
import { isLongTerm, longTermGainTax, ordinaryTax, shortTermGainTax } from '../src/core/tax';

describe('money', () => {
  it('avoids float errors by using cents', () => {
    expect(dollarsToCents(0.1) + dollarsToCents(0.2)).toBe(dollarsToCents(0.3));
    expect(fmtMoney(123456)).toBe('$1,234.56');
    expect(fmtMoney(-5)).toBe('-$0.05');
  });
});

describe('simulated data', () => {
  it('is deterministic for a seed and has valid OHLC', () => {
    const a = generateBars(1, SIM_INSTRUMENTS[1], 500);
    const b = generateBars(1, SIM_INSTRUMENTS[1], 500);
    expect(a).toEqual(b);
    for (const x of a) {
      expect(x.high).toBeGreaterThanOrEqual(Math.max(x.open, x.close));
      expect(x.low).toBeLessThanOrEqual(Math.min(x.open, x.close));
      expect(x.low).toBeGreaterThan(0);
    }
  });
  it('is labelled simulated with no fake calendar dates', () => {
    const d = simulatedDataset('SIMX', 10);
    expect(d.kind).toBe('simulated');
    expect(d.dates).toBeNull();
  });
});

describe('indicators', () => {
  it('sma and ema basics', () => {
    expect(sma([1, 2, 3, 4], 2).slice(1)).toEqual([1.5, 2.5, 3.5]);
    expect(Number.isNaN(sma([1, 2], 3)[1])).toBe(true);
    const e = ema([1, 1, 1, 1, 1], 3);
    expect(e[4]).toBeCloseTo(1);
  });
  it('rsi is 100 when prices only rise and in [0,100]', () => {
    const up = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(rsi(up, 14)[29]).toBe(100);
    const wiggle = Array.from({ length: 60 }, (_, i) => 100 + Math.sin(i));
    for (const v of rsi(wiggle, 14).filter((x) => !Number.isNaN(x))) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
  it('atr of constant-range bars equals the range', () => {
    const h = new Array(20).fill(11);
    const l = new Array(20).fill(9);
    const c = new Array(20).fill(10);
    expect(atr(h, l, c, 5)[19]).toBeCloseTo(2);
  });
});

describe('stats', () => {
  it('max drawdown, cagr, quantile, stdev, ols', () => {
    expect(maxDrawdown([100, 120, 60, 130])).toBeCloseTo(0.5);
    expect(cagr(100, 121, 2)).toBeCloseTo(0.1);
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(stdev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    const r = ols([1, 2, 3, 4], [3, 5, 7, 9]);
    expect(r.beta).toBeCloseTo(2);
    expect(r.alpha).toBeCloseTo(1);
    expect(r.r2).toBeCloseTo(1);
  });
});

describe('taxes (2026, single)', () => {
  it('ordinary brackets', () => {
    expect(ordinaryTax(12_400)).toBeCloseTo(1_240);
    expect(ordinaryTax(50_400)).toBeCloseTo(5_800);
    expect(ordinaryTax(105_700)).toBeCloseTo(17_966);
  });
  it('long-term gains stack on top of other income', () => {
    expect(longTermGainTax(20_000, 10_000)).toBe(0);
    expect(longTermGainTax(40_000, 15_000)).toBeCloseTo(5_550 * 0.15);
    expect(longTermGainTax(600_000, 1_000)).toBeCloseTo(200);
  });
  it('short-term gains taxed as ordinary income', () => {
    expect(shortTermGainTax(40_000, 15_000)).toBeCloseTo(ordinaryTax(55_000) - ordinaryTax(40_000));
  });
  it('long-term means held MORE than one year', () => {
    expect(isLongTerm(new Date('2025-03-10'), new Date('2026-03-10'))).toBe(false);
    expect(isLongTerm(new Date('2025-03-10'), new Date('2026-03-11'))).toBe(true);
  });
});

describe('settlement T+1', () => {
  it('Thursday settles Friday, Friday settles Monday', () => {
    expect(settlementDate(new Date('2026-12-10')).toISOString().slice(0, 10)).toBe('2026-12-11');
    expect(settlementDate(new Date('2026-12-11')).toISOString().slice(0, 10)).toBe('2026-12-14');
  });
});

describe('CSV and Tiingo parsing', () => {
  it('parses a CSV, prefers adjusted close, sorts by date', () => {
    const csv = 'Date,Open,High,Low,Close,Adj Close,Volume\n2024-01-03,10,11,9,10,5,100\n2024-01-02,10,12,9,11,5.5,200\n';
    const r = parsePriceCsv(csv);
    expect(r.adjusted).toBe(true);
    expect(r.dates).toEqual(['2024-01-02', '2024-01-03']);
    expect(r.bars[0].close).toBe(550);
    expect(r.bars[0].high).toBe(600);
  });
  it('rejects files without date/close', () => {
    expect(() => parsePriceCsv('a,b\n1,2\n3,4\n')).toThrow();
  });
  it('builds a REAL dataset from Tiingo rows', () => {
    const d = datasetFromTiingo('aapl', [
      { date: '2024-01-03T00:00:00.000Z', adjOpen: 2, adjHigh: 3, adjLow: 1, adjClose: 2.5, adjVolume: 9 },
      { date: '2024-01-02T00:00:00.000Z', adjOpen: 1, adjHigh: 2, adjLow: 1, adjClose: 1.5, adjVolume: 9 },
    ]);
    expect(d.kind).toBe('real');
    expect(d.symbol).toBe('AAPL');
    expect(d.dates).toEqual(['2024-01-02', '2024-01-03']);
  });
});

describe('monte carlo', () => {
  it('is reproducible and bands are ordered', () => {
    const o = { initial: 10_000, monthlyContribution: 0, years: 2, paths: 300, seed: 7, method: 'normal' as const, mu: 0.07, sigma: 0.2 };
    const a = runMonteCarlo(o);
    const b = runMonteCarlo(o);
    expect(a.finals).toEqual(b.finals);
    const m = a.months.length - 1;
    expect(a.bands.p5[m]).toBeLessThanOrEqual(a.bands.p50[m]);
    expect(a.bands.p50[m]).toBeLessThanOrEqual(a.bands.p95[m]);
    expect(a.probLoss).toBeGreaterThan(0);
    expect(a.probLoss).toBeLessThan(1);
  });
  it('zero volatility gives a certain outcome', () => {
    const r = runMonteCarlo({ initial: 1000, monthlyContribution: 100, years: 1, paths: 20, seed: 1, method: 'normal', mu: 0, sigma: 0 });
    for (const f of r.finals) expect(f).toBeCloseTo(2200, 6);
  });
  it('trade risk expectancy formula', () => {
    const r = runTradeRisk({ startEquity: 10_000, riskPerTrade: 0.01, winRate: 0.4, rewardRisk: 2, trades: 50, paths: 50, seed: 3, ruinLevel: 0.5 });
    expect(r.expectancyR).toBeCloseTo(0.2);
  });
});

describe('simple ML', () => {
  it('builds lagged features without using the label day', () => {
    const rets = [0.01, -0.02, 0.03, -0.01, 0.02];
    const { X, y } = makeFeatures(rets, 2);
    expect(X[0]).toEqual([-2, 1]);
    expect(y[0]).toBe(1); // rets[2] > 0
    expect(X.length).toBe(y.length);
  });
  it('learns a real pattern when one exists', () => {
    // Synthetic: tomorrow up iff today up.
    const rets: number[] = [];
    let s = 1;
    for (let i = 0; i < 400; i++) {
      s = Math.sin(i * 12.9898) > -0.6 ? s : -s;
      rets.push(0.01 * s);
    }
    const { X, y } = makeFeatures(rets, 1);
    const m = trainLogistic(X.slice(0, 300), y.slice(0, 300), 200, 0.5);
    expect(accuracy(m, X.slice(300), y.slice(300))).toBeGreaterThan(0.6);
    expect(baselineAccuracy(y.slice(0, 300), y.slice(300))).toBeLessThan(1);
  });
});
