import { describe, expect, it } from 'vitest';
import { MarketFlow, OrderBook } from '../src/core/orderbook';
import { mulberry32 } from '../src/core/sim';

describe('order book matching', () => {
  it('rests non-crossing limit orders and reports best bid/ask', () => {
    const b = new OrderBook();
    b.limit('buy', 999, 100);
    b.limit('sell', 1001, 200);
    expect(b.bestBid()).toBe(999);
    expect(b.bestAsk()).toBe(1001);
    expect(b.spread()).toBe(2);
    expect(b.trades).toHaveLength(0);
  });

  it('market buy walks the book from the best ask upward', () => {
    const b = new OrderBook();
    b.limit('sell', 5000, 100);
    b.limit('sell', 5002, 200);
    b.limit('sell', 5005, 300);
    const est = b.estimateMarket('buy', 400);
    expect(est.avgPrice).toBeCloseTo((100 * 5000 + 200 * 5002 + 100 * 5005) / 400);
    const r = b.market('buy', 400);
    expect(r.trades.map((t) => [t.price, t.qty])).toEqual([
      [5000, 100],
      [5002, 200],
      [5005, 100],
    ]);
    expect(b.bestAsk()).toBe(5005);
    expect(b.levels('sell')[0].qty).toBe(200);
  });

  it('price-time priority: earlier order at the same price fills first', () => {
    const b = new OrderBook();
    const first = b.limit('sell', 1000, 100, 'market');
    const second = b.limit('sell', 1000, 100, 'you');
    const r = b.market('buy', 150);
    expect(r.trades[0].makerId).toBe(first.id);
    expect(r.trades[0].qty).toBe(100);
    expect(r.trades[1].makerId).toBe(second.id);
    expect(r.trades[1].qty).toBe(50);
  });

  it('crossing limit order trades at the resting price, remainder rests', () => {
    const b = new OrderBook();
    b.limit('sell', 1000, 100);
    const r = b.limit('buy', 1010, 300, 'you');
    expect(r.trades).toHaveLength(1);
    expect(r.trades[0].price).toBe(1000);
    expect(r.restingQty).toBe(200);
    expect(b.bestBid()).toBe(1010);
    expect(b.levels('buy')[0].mine).toBe(200);
  });

  it('cancel removes an order', () => {
    const b = new OrderBook();
    const r = b.limit('buy', 900, 100, 'you');
    expect(b.cancel(r.id)).toBe(true);
    expect(b.bestBid()).toBeNull();
  });

  it('market order with an empty book fills nothing and never rests', () => {
    const b = new OrderBook();
    const r = b.market('sell', 100);
    expect(r.trades).toHaveLength(0);
    expect(b.bids.length + b.asks.length).toBe(0);
  });

  it('background flow keeps a two-sided, non-crossed book', () => {
    const b = new OrderBook();
    const f = new MarketFlow(b, mulberry32(1), 10_000);
    f.seed();
    for (let i = 0; i < 2000; i++) {
      f.step();
      const bid = b.bestBid();
      const ask = b.bestAsk();
      expect(bid).not.toBeNull();
      expect(ask).not.toBeNull();
      expect(bid!).toBeLessThan(ask!);
    }
  });
});
