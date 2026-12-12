// The simulated market behind the Paper Trading app. Bars are regenerated
// from the seed, so only the seed and the current day are stored.
import type { AppState } from '../core/progress';
import type { Bar, Instrument } from '../core/sim';
import { generateBars, quoteFor, SIM_INSTRUMENTS } from '../core/sim';

export const MARKET_DAYS = 2520 + 260;
const cache = new Map<string, Bar[]>();

export function barsFor(seed: number, inst: Instrument): Bar[] {
  const key = `${seed}:${inst.symbol}`;
  let b = cache.get(key);
  if (!b) {
    b = generateBars(seed, inst, MARKET_DAYS);
    cache.set(key, b);
  }
  return b;
}

export function instrument(symbol: string): Instrument {
  return SIM_INSTRUMENTS.find((i) => i.symbol === symbol) ?? SIM_INSTRUMENTS[0];
}

export function traderPrices(s: AppState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const inst of SIM_INSTRUMENTS) out[inst.symbol] = barsFor(s.trader.seed, inst)[s.trader.day].close;
  return out;
}

export function traderQuote(s: AppState, symbol: string) {
  const inst = instrument(symbol);
  const bar = barsFor(s.trader.seed, inst)[s.trader.day];
  return quoteFor(bar.close, inst.spread);
}
