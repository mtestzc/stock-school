import { describe, expect, it } from 'vitest';
import { ReplaySession } from '../src/core/replay';
import type { Bar } from '../src/core/sim';

const bars: Bar[] = Array.from({ length: 50 }, (_, i) => ({ day: i, open: 10_000 + i * 100, high: 10_100 + i * 100, low: 9_900 + i * 100, close: 10_050 + i * 100, volume: 1 }));

describe('historical replay', () => {
  it('never shows bars after the cursor', () => {
    const r = new ReplaySession(bars, 20, 10);
    expect(r.visible()).toHaveLength(21);
    expect(r.visible().at(-1)!.day).toBe(20);
    r.step();
    expect(r.visible()).toHaveLength(22);
    expect(r.visible().some((b) => b.day > r.s.cursor)).toBe(false);
  });

  it('executes queued orders at the NEXT open with costs, not at the seen close', () => {
    const r = new ReplaySession(bars, 20, 10, 10_000, 10);
    r.queue('buy', 1);
    const res = r.step();
    const open21 = bars[21].open / 100;
    expect(res.executed!.price).toBeCloseTo(open21 * 1.001, 9);
    expect(r.s.shares).toBe(Math.floor(10_000 / (open21 * 1.001)));
    expect(r.s.cash).toBeGreaterThanOrEqual(0);
  });

  it('cash + shares accounting is consistent with equity history', () => {
    const r = new ReplaySession(bars, 5, 20, 10_000, 0, 1);
    r.queue('buy', 0.5);
    r.step();
    r.step();
    r.queue('sell', 1);
    r.step();
    const hist = r.equityHistory();
    expect(hist.you.at(-1)).toBeCloseTo(r.equity(), 6);
    expect(r.s.shares).toBe(0);
  });

  it('stops at the end', () => {
    const r = new ReplaySession(bars, 40, 100);
    while (!r.done()) r.step();
    expect(r.s.cursor).toBe(49);
    expect(r.step()).toEqual({});
  });
});
