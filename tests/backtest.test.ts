import { describe, expect, it } from 'vitest';
import { backtest, optimizeOnTrain, signals, simulate } from '../src/core/backtest';
import { closes, simulatedDataset } from '../src/core/data';

const noCosts = { spreadBps: 0, slippageBps: 0, commission: 0 };

describe('backtester', () => {
  it('buy and hold with no costs ends at initial * last/first price', () => {
    const px = [100, 110, 99, 120];
    const r = backtest(px, { kind: 'buy_hold', params: {} }, { initial: 10_000, costs: noCosts, trainFraction: 0.5 });
    expect(r.equity[r.equity.length - 1]).toBeCloseTo(12_000, 6);
    expect(r.buyHold[r.buyHold.length - 1]).toBeCloseTo(12_000, 6);
  });

  it('charges costs every time the position changes', () => {
    const px = [100, 100, 100, 100, 100];
    const pos = [1, 0, 1, 0, 0];
    const r = simulate(px, pos, 10_000, { spreadBps: 50, slippageBps: 50, commission: 1 });
    // Changes happen entering day 1 (0->1), day 2 (1->0), day 3 (0->1), day 4 (1->0): 4 trades.
    const paid = r.costs.reduce((s, c) => s + c, 0);
    expect(r.costs.filter((c) => c > 0)).toHaveLength(4);
    expect(r.equity[4]).toBeCloseTo(10_000 - paid, 6);
    expect(r.equity[4]).toBeLessThan(10_000 * 0.99 ** 4);
  });

  it('honest timing: a signal can only earn the NEXT day return', () => {
    const px = [100, 200, 100]; // +100% then -50%
    // Perfect hindsight signal: in on day 1 only.
    const pos = [0, 1, 0];
    const honest = simulate(px, pos, 1, noCosts, false);
    const cheat = simulate(px, pos, 1, noCosts, true);
    // Honest: position decided at close of day 1 earns day 2 (-50%).
    expect(honest.equity[2]).toBeCloseTo(0.5, 9);
    // Lookahead bug: earns the +100% it already "saw".
    expect(cheat.equity[2]).toBeCloseTo(2, 9);
  });

  it('signals use only past and present data (changing the future does not change the past)', () => {
    const ds = simulatedDataset('ACMR', 600);
    const px = closes(ds);
    const spec = { kind: 'sma_cross' as const, params: { fast: 10, slow: 50 } };
    const a = signals(px, spec);
    const altered = [...px.slice(0, 400), ...px.slice(400).map((p) => p * 3)];
    const b = signals(altered, spec);
    expect(b.slice(0, 400)).toEqual(a.slice(0, 400));
  });

  it('splits train and test chronologically without overlap beyond the split day', () => {
    const px = closes(simulatedDataset('SIMX', 1000));
    const r = backtest(px, { kind: 'momentum', params: { lookback: 50 } }, { initial: 10_000, costs: noCosts, trainFraction: 0.7 });
    expect(r.train.strategy.start).toBe(0);
    expect(r.train.strategy.end).toBe(r.splitIndex);
    expect(r.test.strategy.start).toBe(r.splitIndex);
    expect(r.test.strategy.end).toBe(999);
    const whole = r.equity[999] / r.equity[0];
    const parts = (1 + r.train.strategy.totalReturn) * (1 + r.test.strategy.totalReturn);
    expect(parts).toBeCloseTo(whole, 9);
  });

  it('optimizer picks parameters using training data only', () => {
    const px = closes(simulatedDataset('NOVA', 800));
    const opts = { initial: 10_000, costs: noCosts, trainFraction: 0.6 };
    const o = optimizeOnTrain(px, 'momentum', opts);
    const maxTrain = Math.max(...o.tried.map((t) => t.train));
    expect(o.trainSharpe).toBe(maxTrain);
    // Changing only the test-period prices must not change the chosen parameters.
    const split = Math.floor(799 * 0.6);
    const altered = [...px.slice(0, split + 1), ...px.slice(split + 1).map((p, i) => p * (1 + 0.01 * Math.sin(i)))];
    expect(optimizeOnTrain(altered, 'momentum', opts).best).toEqual(o.best);
  });
});
