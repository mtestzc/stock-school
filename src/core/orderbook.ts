// A limit order book with price-time priority, like a real exchange's matching
// engine (simplified: one symbol, whole shares, no hidden orders).
// Prices are integer cents.

export type BookSide = 'buy' | 'sell';

export interface BookOrder {
  id: number;
  side: BookSide;
  price: number;
  qty: number;
  /** Arrival sequence; earlier orders at the same price fill first. */
  seq: number;
  owner: 'you' | 'market';
}

export interface Trade {
  id: number;
  price: number;
  qty: number;
  /** Side of the incoming (aggressive) order. */
  aggressor: BookSide;
  makerId: number;
  takerId: number;
  makerOwner: 'you' | 'market';
  takerOwner: 'you' | 'market';
  time: number;
}

export interface Level {
  price: number;
  qty: number;
  orders: number;
  mine: number;
}

export class OrderBook {
  bids: BookOrder[] = []; // sorted: best (highest) first, then by seq
  asks: BookOrder[] = []; // sorted: best (lowest) first, then by seq
  trades: Trade[] = [];
  private seq = 0;
  private nextId = 1;
  private nextTrade = 1;
  time = 0;

  bestBid(): number | null {
    return this.bids[0]?.price ?? null;
  }
  bestAsk(): number | null {
    return this.asks[0]?.price ?? null;
  }
  spread(): number | null {
    const b = this.bestBid();
    const a = this.bestAsk();
    return b != null && a != null ? a - b : null;
  }
  mid(): number | null {
    const b = this.bestBid();
    const a = this.bestAsk();
    return b != null && a != null ? (a + b) / 2 : null;
  }
  lastPrice(): number | null {
    return this.trades.length ? this.trades[this.trades.length - 1].price : null;
  }

  private insert(o: BookOrder) {
    const book = o.side === 'buy' ? this.bids : this.asks;
    const better = (x: BookOrder) =>
      o.side === 'buy' ? x.price < o.price : x.price > o.price;
    let i = book.findIndex(better);
    if (i === -1) i = book.length;
    book.splice(i, 0, o);
  }

  /**
   * Submit a limit order. Any part that crosses the spread trades immediately
   * (price improvement goes to the incoming order: it trades at the resting price).
   * The rest of the order rests in the book.
   */
  limit(side: BookSide, price: number, qty: number, owner: 'you' | 'market' = 'market'): {
    id: number;
    trades: Trade[];
    restingQty: number;
  } {
    return this.submit(side, qty, owner, price);
  }

  /** Market order: takes liquidity until filled or the book runs out. Never rests. */
  market(side: BookSide, qty: number, owner: 'you' | 'market' = 'market') {
    return this.submit(side, qty, owner, null);
  }

  private submit(side: BookSide, qty: number, owner: 'you' | 'market', price: number | null) {
    if (!Number.isInteger(qty) || qty <= 0) throw new Error('qty must be a positive integer');
    const id = this.nextId++;
    const trades: Trade[] = [];
    let remaining = qty;
    const opp = side === 'buy' ? this.asks : this.bids;
    while (remaining > 0 && opp.length) {
      const best = opp[0];
      const crosses = price == null || (side === 'buy' ? best.price <= price : best.price >= price);
      if (!crosses) break;
      const q = Math.min(remaining, best.qty);
      best.qty -= q;
      remaining -= q;
      const t: Trade = {
        id: this.nextTrade++,
        price: best.price,
        qty: q,
        aggressor: side,
        makerId: best.id,
        takerId: id,
        makerOwner: best.owner,
        takerOwner: owner,
        time: this.time,
      };
      trades.push(t);
      this.trades.push(t);
      if (best.qty === 0) opp.shift();
    }
    if (this.trades.length > 500) this.trades.splice(0, this.trades.length - 500);
    if (remaining > 0 && price != null) {
      this.insert({ id, side, price, qty: remaining, seq: this.seq++, owner });
    }
    return { id, trades, restingQty: price != null ? remaining : 0 };
  }

  cancel(id: number): boolean {
    for (const book of [this.bids, this.asks]) {
      const i = book.findIndex((o) => o.id === id);
      if (i >= 0) {
        book.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  myOrders(): BookOrder[] {
    return [...this.bids, ...this.asks].filter((o) => o.owner === 'you');
  }

  /** Aggregate orders into price levels for display. */
  levels(side: BookSide, depth = 10): Level[] {
    const book = side === 'buy' ? this.bids : this.asks;
    const out: Level[] = [];
    for (const o of book) {
      const last = out[out.length - 1];
      if (last && last.price === o.price) {
        last.qty += o.qty;
        last.orders++;
        if (o.owner === 'you') last.mine += o.qty;
      } else {
        if (out.length === depth) break;
        out.push({ price: o.price, qty: o.qty, orders: 1, mine: o.owner === 'you' ? o.qty : 0 });
      }
    }
    return out;
  }

  /** Average price and cost to buy/sell `qty` right now with a market order (does not trade). */
  estimateMarket(side: BookSide, qty: number): { filled: number; avgPrice: number | null; worst: number | null } {
    const opp = side === 'buy' ? this.asks : this.bids;
    let rem = qty;
    let cost = 0;
    let worst: number | null = null;
    for (const o of opp) {
      if (rem <= 0) break;
      const q = Math.min(rem, o.qty);
      cost += q * o.price;
      rem -= q;
      worst = o.price;
    }
    const filled = qty - rem;
    return { filled, avgPrice: filled ? cost / filled : null, worst };
  }
}

/**
 * Background "market participants" that keep the book alive: market makers
 * quoting both sides, and random traders who sometimes take liquidity.
 * All of this is simulated.
 */
export class MarketFlow {
  private fair: number;
  constructor(
    public book: OrderBook,
    private rng: () => number,
    startPrice: number,
    private tick = 1,
    private vol = 0.0015,
  ) {
    this.fair = startPrice;
  }

  fairValue() {
    return this.fair;
  }

  seed(levels = 12) {
    for (let i = 1; i <= levels; i++) {
      this.book.limit('buy', Math.round(this.fair) - i * this.tick, this.size());
      this.book.limit('sell', Math.round(this.fair) + i * this.tick, this.size());
    }
  }

  private size() {
    return 100 * (1 + Math.floor(this.rng() * 8));
  }

  /** One simulation step. Returns trades that happened. */
  step(): Trade[] {
    this.book.time++;
    // Fair value wanders (random walk) — this is what "news" looks like.
    const z = (this.rng() + this.rng() + this.rng() - 1.5) * 2;
    this.fair = Math.max(this.tick * 5, this.fair * (1 + this.vol * z));
    const f = Math.round(this.fair);
    const trades: Trade[] = [];
    const r = this.rng();
    if (r < 0.45) {
      // Liquidity provider posts a quote near fair value.
      const side: BookSide = this.rng() < 0.5 ? 'buy' : 'sell';
      const offset = (1 + Math.floor(this.rng() * 6)) * this.tick;
      const px = side === 'buy' ? f - offset : f + offset;
      trades.push(...this.book.limit(side, Math.max(this.tick, px), this.size()).trades);
    } else if (r < 0.7) {
      // Someone who needs to trade now hits the market, leaning toward fair value.
      const mid = this.book.mid() ?? f;
      const pBuy = mid < f ? 0.7 : 0.3;
      const side: BookSide = this.rng() < pBuy ? 'buy' : 'sell';
      trades.push(...this.book.market(side, 100 * (1 + Math.floor(this.rng() * 4))).trades);
    } else if (r < 0.92) {
      // Cancel a random stale market order far from fair value.
      const all = [...this.book.bids, ...this.book.asks].filter((o) => o.owner === 'market');
      if (all.length > 20) {
        const far = all.sort((a, b) => Math.abs(b.price - f) - Math.abs(a.price - f))[0];
        this.book.cancel(far.id);
      }
    }
    // Keep both sides populated.
    if (this.book.bids.length < 6) this.book.limit('buy', f - (2 + Math.floor(this.rng() * 5)) * this.tick, this.size());
    if (this.book.asks.length < 6) this.book.limit('sell', f + (2 + Math.floor(this.rng() * 5)) * this.tick, this.size());
    return trades;
  }
}
