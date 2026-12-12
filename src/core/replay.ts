// Historical replay: step through past prices one day at a time without being
// able to see the future. Orders placed after seeing day t's close execute at
// day t+1's open (you cannot trade at a price you already saw close).
import type { Bar } from './sim';

export interface ReplayState {
  start: number;
  cursor: number;
  end: number;
  cash: number; // dollars
  shares: number;
  pending: { side: 'buy' | 'sell'; fraction: number } | null;
  trades: { day: number; side: 'buy' | 'sell'; shares: number; price: number }[];
  costBps: number;
  commission: number;
  initial: number;
}

export class ReplaySession {
  private bars: Bar[];
  s: ReplayState;

  constructor(bars: Bar[], start: number, length: number, initial = 10_000, costBps = 5, commission = 0) {
    if (start < 1 || start >= bars.length - 1) throw new Error('Replay start out of range.');
    this.bars = bars;
    const end = Math.min(bars.length - 1, start + length);
    this.s = { start, cursor: start, end, cash: initial, shares: 0, pending: null, trades: [], costBps, commission, initial };
  }

  /** Bars the player is allowed to see: everything up to and including the cursor. */
  visible(): Bar[] {
    return this.bars.slice(0, this.s.cursor + 1);
  }

  current(): Bar {
    return this.bars[this.s.cursor];
  }

  done(): boolean {
    return this.s.cursor >= this.s.end;
  }

  queue(side: 'buy' | 'sell', fraction: number) {
    this.s.pending = { side, fraction: Math.max(0, Math.min(1, fraction)) };
  }

  cancelPending() {
    this.s.pending = null;
  }

  /** Move one day forward: execute any queued order at the next open, then reveal that day. */
  step(): { executed?: { side: 'buy' | 'sell'; shares: number; price: number } } {
    if (this.done()) return {};
    const next = this.bars[this.s.cursor + 1];
    let executed: { side: 'buy' | 'sell'; shares: number; price: number } | undefined;
    const p = this.s.pending;
    if (p) {
      const open = next.open / 100;
      const slip = this.s.costBps / 10_000;
      if (p.side === 'buy') {
        const price = open * (1 + slip);
        const budget = (this.s.cash - this.s.commission) * p.fraction;
        const n = Math.floor(budget / price);
        if (n > 0) {
          this.s.cash -= n * price + this.s.commission;
          this.s.shares += n;
          executed = { side: 'buy', shares: n, price };
        }
      } else {
        const price = open * (1 - slip);
        const n = Math.floor(this.s.shares * p.fraction);
        if (n > 0) {
          this.s.cash += n * price - this.s.commission;
          this.s.shares -= n;
          executed = { side: 'sell', shares: n, price };
        }
      }
      if (executed) this.s.trades.push({ day: this.s.cursor + 1, ...executed });
      this.s.pending = null;
    }
    this.s.cursor++;
    return { executed };
  }

  equity(): number {
    return this.s.cash + (this.s.shares * this.current().close) / 100;
  }

  /** Buy and hold from the first replay open, for comparison. */
  buyHoldEquity(): number {
    const first = this.bars[this.s.start + 1].open / 100;
    const price = first * (1 + this.s.costBps / 10_000);
    const n = Math.floor((this.s.initial - this.s.commission) / price);
    const cash = this.s.initial - this.s.commission - n * price;
    return cash + (n * this.current().close) / 100;
  }

  equityHistory(): { you: number[]; bh: number[] } {
    // Recompute from trades for the visible window.
    const you: number[] = [];
    const bh: number[] = [];
    let cash = this.s.initial;
    let sh = 0;
    let k = 0;
    const first = this.bars[this.s.start + 1].open / 100;
    const bhPrice = first * (1 + this.s.costBps / 10_000);
    const bhN = Math.floor((this.s.initial - this.s.commission) / bhPrice);
    const bhCash = this.s.initial - this.s.commission - bhN * bhPrice;
    for (let d = this.s.start; d <= this.s.cursor; d++) {
      while (k < this.s.trades.length && this.s.trades[k].day === d) {
        const t = this.s.trades[k++];
        if (t.side === 'buy') {
          cash -= t.shares * t.price + this.s.commission;
          sh += t.shares;
        } else {
          cash += t.shares * t.price - this.s.commission;
          sh -= t.shares;
        }
      }
      const c = this.bars[d].close / 100;
      you.push(cash + sh * c);
      bh.push(d === this.s.start ? this.s.initial : bhCash + bhN * c);
    }
    return { you, bh };
  }
}
