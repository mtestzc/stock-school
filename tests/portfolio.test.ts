import { describe, expect, it } from 'vitest';
import {
  availableShares,
  buyingPower,
  cancelOrder,
  createAccount,
  equity,
  fillPriceForBar,
  placeOrder,
  processBar,
  realizedPnl,
  unrealizedPnl,
  type Order,
} from '../src/core/portfolio';
import type { Bar, Quote } from '../src/core/sim';
import { quoteFor } from '../src/core/sim';

const q = (bid: number, ask: number): Quote => ({ bid, ask, mid: (bid + ask) / 2 });
const bar = (day: number, open: number, high: number, low: number, close: number): Bar => ({ day, open, high, low, close, volume: 0 });

describe('cash and shares', () => {
  it('starts with $10,000 and no shares', () => {
    const a = createAccount();
    expect(a.cash).toBe(1_000_000);
    expect(a.positions).toEqual({});
    expect(equity(a, {})).toBe(1_000_000);
  });

  it('market buy pays the ask and adds shares', () => {
    const a = createAccount();
    const r = placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(9_990, 10_010), 0);
    expect(r.ok).toBe(true);
    expect(r.fill!.price).toBe(10_010);
    expect(a.cash).toBe(1_000_000 - 100_100);
    expect(a.positions.X).toEqual({ qty: 10, cost: 100_100 });
  });

  it('market sell receives the bid and removes shares', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(9_990, 10_010), 0);
    placeOrder(a, { symbol: 'X', side: 'sell', type: 'market', qty: 10 }, q(9_990, 10_010), 0);
    expect(a.positions.X).toBeUndefined();
    // Round trip loses exactly the spread: 10 shares x 20 cents.
    expect(a.cash).toBe(1_000_000 - 200);
    expect(realizedPnl(a)).toBe(-200);
  });

  it('rejects buying more than cash allows (no margin)', () => {
    const a = createAccount(10_000);
    const r = placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 2 }, q(4_999, 5_001), 0);
    expect(r.ok).toBe(false);
    expect(a.cash).toBe(10_000);
  });

  it('rejects selling shares you do not own (no shorting)', () => {
    const a = createAccount();
    const r = placeOrder(a, { symbol: 'X', side: 'sell', type: 'market', qty: 1 }, q(100, 101), 0);
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Short selling is not allowed/);
  });

  it('rejects fractional or zero quantities', () => {
    const a = createAccount();
    expect(placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 1.5 }, q(100, 101), 0).ok).toBe(false);
    expect(placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 0 }, q(100, 101), 0).ok).toBe(false);
  });
});

describe('profit and loss', () => {
  it('tracks unrealized P&L against average cost', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(9_900, 10_000), 0);
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(11_900, 12_000), 1);
    expect(a.positions.X.cost).toBe(220_000); // avg $110
    expect(unrealizedPnl(a, { X: 13_000 })).toBe(20 * 13_000 - 220_000);
  });

  it('realizes P&L on a partial sell using average cost', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(9_900, 10_000), 0);
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(11_900, 12_000), 1);
    const r = placeOrder(a, { symbol: 'X', side: 'sell', type: 'market', qty: 5 }, q(15_000, 15_010), 2);
    expect(r.fill!.realized).toBe(5 * 15_000 - 55_000);
    expect(a.positions.X).toEqual({ qty: 15, cost: 165_000 });
  });

  it('includes commissions in cost basis and proceeds', () => {
    const a = createAccount(1_000_000, { perOrder: 100, perShare: 0 });
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(10_000, 10_000), 0);
    expect(a.cash).toBe(1_000_000 - 100_000 - 100);
    expect(a.positions.X.cost).toBe(100_100);
    const r = placeOrder(a, { symbol: 'X', side: 'sell', type: 'market', qty: 10 }, q(10_000, 10_000), 0);
    expect(r.fill!.realized).toBe(-200);
    expect(a.cash).toBe(1_000_000 - 200);
  });

  it('equity = cash + market value', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 3 }, q(1_000, 1_000), 0);
    expect(equity(a, { X: 2_000 })).toBe(1_000_000 - 3_000 + 6_000);
  });
});

describe('orders', () => {
  it('marketable buy limit fills now at the ask (price improvement)', () => {
    const a = createAccount();
    const r = placeOrder(a, { symbol: 'X', side: 'buy', type: 'limit', qty: 1, limit: 10_500 }, q(9_990, 10_010), 0);
    expect(r.fill!.price).toBe(10_010);
  });

  it('non-marketable limit rests, reserves cash, fills when price comes to it', () => {
    const a = createAccount();
    const r = placeOrder(a, { symbol: 'X', side: 'buy', type: 'limit', qty: 10, limit: 9_500, tif: 'gtc' }, q(9_990, 10_010), 0);
    expect(r.fill).toBeUndefined();
    expect(buyingPower(a)).toBe(1_000_000 - 95_000);
    processBar(a, 'X', bar(1, 9_900, 10_000, 9_600, 9_700), 0); // low 96 > 95: no fill
    expect(a.orders[0].status).toBe('open');
    const fills = processBar(a, 'X', bar(2, 9_700, 9_800, 9_400, 9_450), 0);
    expect(fills).toHaveLength(1);
    expect(fills[0].price).toBe(9_500);
  });

  it('limit buy fills at the open if the stock gaps below the limit', () => {
    const o = { side: 'buy', type: 'limit', limit: 9_500 } as Order;
    expect(fillPriceForBar(o, bar(1, 9_000, 9_200, 8_900, 9_100), 0)).toBe(9_000);
  });

  it('day orders expire after one session; GTC orders stay', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'limit', qty: 1, limit: 5_000, tif: 'day' }, q(9_990, 10_010), 0);
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'limit', qty: 1, limit: 5_000, tif: 'gtc' }, q(9_990, 10_010), 0);
    processBar(a, 'X', bar(1, 10_000, 10_100, 9_900, 10_000), 0);
    expect(a.orders.map((o) => o.status)).toEqual(['expired', 'open']);
  });

  it('sell stop triggers and fills below the stop (slippage), and gaps fill at the open', () => {
    const o = { side: 'sell', type: 'stop', stop: 9_000 } as Order;
    expect(fillPriceForBar(o, bar(1, 9_500, 9_600, 8_900, 9_000), 0.001)).toBe(8_991);
    expect(fillPriceForBar(o, bar(1, 8_000, 8_200, 7_900, 8_100), 0)).toBe(8_000);
    expect(fillPriceForBar(o, bar(1, 9_500, 9_600, 9_100, 9_200), 0)).toBeNull();
  });

  it('sell stop-limit does NOT fill if the price gaps below the limit', () => {
    const o = { side: 'sell', type: 'stop_limit', stop: 9_000, limit: 8_900 } as Order;
    expect(fillPriceForBar(o, bar(1, 8_000, 8_500, 7_800, 8_200), 0)).toBeNull();
    expect(o.triggered).toBe(true);
    // Later the price recovers to the limit: now it fills.
    expect(fillPriceForBar(o, bar(2, 8_500, 8_950, 8_400, 8_900), 0)).toBe(8_900);
  });

  it('sell orders reserve shares so they cannot be sold twice', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 10 }, q(10_000, 10_000), 0);
    placeOrder(a, { symbol: 'X', side: 'sell', type: 'stop', qty: 10, stop: 9_000, tif: 'gtc' }, q(10_000, 10_000), 0);
    expect(availableShares(a, 'X')).toBe(0);
    expect(placeOrder(a, { symbol: 'X', side: 'sell', type: 'market', qty: 1 }, q(10_000, 10_000), 0).ok).toBe(false);
  });

  it('rejects a sell stop above the current price', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 1 }, q(10_000, 10_000), 0);
    expect(placeOrder(a, { symbol: 'X', side: 'sell', type: 'stop', qty: 1, stop: 11_000 }, q(10_000, 10_000), 0).ok).toBe(false);
  });

  it('cancel frees reserved cash', () => {
    const a = createAccount();
    const r = placeOrder(a, { symbol: 'X', side: 'buy', type: 'limit', qty: 10, limit: 5_000, tif: 'gtc' }, q(9_990, 10_010), 0);
    expect(buyingPower(a)).toBe(950_000);
    expect(cancelOrder(a, r.order!.id, 0)).toBe(true);
    expect(buyingPower(a)).toBe(1_000_000);
    expect(cancelOrder(a, r.order!.id, 0)).toBe(false);
  });

  it('orders placed on a day are not checked against that same day bar', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'limit', qty: 1, limit: 9_000, tif: 'gtc' }, q(9_990, 10_010), 5);
    expect(processBar(a, 'X', bar(5, 8_000, 8_000, 8_000, 8_000), 0)).toHaveLength(0);
  });

  it('writes the trade reason into the journal', () => {
    const a = createAccount();
    placeOrder(a, { symbol: 'X', side: 'buy', type: 'market', qty: 1, note: 'Testing a small position' }, q(100, 101), 0);
    expect(a.journal[0]).toMatchObject({ kind: 'plan', text: 'Testing a small position', symbol: 'X' });
  });
});

describe('quotes', () => {
  it('bid < ask, at least one cent apart', () => {
    const qq = quoteFor(10_000, 0);
    expect(qq.ask - qq.bid).toBeGreaterThanOrEqual(1);
    const w = quoteFor(10_000, 0.01);
    expect(w.ask - w.bid).toBe(100);
  });
});
