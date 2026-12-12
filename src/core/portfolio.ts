// Paper-trading engine. Pure logic, no DOM. Money is integer cents.
//
// Model: the market moves one daily bar at a time. Between bars you see a
// quote (bid/ask around the last close). Market orders fill immediately at the
// ask (buy) or bid (sell). Resting limit / stop orders are checked against the
// next bar's open, high and low.
import type { Cents } from './money';
import type { Bar, Quote } from './sim';

export type Side = 'buy' | 'sell';
export type OrderType = 'market' | 'limit' | 'stop' | 'stop_limit';
export type TimeInForce = 'day' | 'gtc';
export type OrderStatus = 'open' | 'filled' | 'cancelled' | 'expired' | 'rejected';

export interface OrderRequest {
  symbol: string;
  side: Side;
  type: OrderType;
  qty: number;
  limit?: Cents;
  stop?: Cents;
  tif?: TimeInForce;
  /** Why you are placing this trade. Goes into the journal. */
  note?: string;
}

export interface Order extends Required<Pick<OrderRequest, 'symbol' | 'side' | 'type' | 'qty'>> {
  id: number;
  limit?: Cents;
  stop?: Cents;
  tif: TimeInForce;
  status: OrderStatus;
  createdDay: number;
  /** For stop-limit orders: whether the stop price has been reached. */
  triggered?: boolean;
  closedDay?: number;
  fillPrice?: Cents;
  reason?: string;
  note?: string;
}

export interface Fill {
  id: number;
  orderId: number;
  symbol: string;
  side: Side;
  qty: number;
  price: Cents;
  fee: Cents;
  day: number;
  /** Cost of crossing the spread vs. the mid price (market-style fills only). */
  spreadCost: Cents;
  /** Realized profit or loss for sells (after fees), using average cost. */
  realized?: Cents;
}

export interface Position {
  qty: number;
  /** Total cost basis including buy commissions, in cents. */
  cost: Cents;
}

export interface JournalEntry {
  id: number;
  day: number;
  symbol?: string;
  orderId?: number;
  fillId?: number;
  kind: 'plan' | 'review' | 'note';
  text: string;
}

export interface FeeSchedule {
  /** Flat commission per filled order, in cents. Many US brokers charge 0. */
  perOrder: Cents;
  /** Commission per share, in cents (can be fractional cents, rounded per fill). */
  perShare: number;
}

export const ZERO_FEES: FeeSchedule = { perOrder: 0, perShare: 0 };

export interface Account {
  startingCash: Cents;
  cash: Cents;
  positions: Record<string, Position>;
  orders: Order[];
  fills: Fill[];
  journal: JournalEntry[];
  nextId: number;
  fees: FeeSchedule;
}

export function createAccount(startingCash: Cents = 1_000_000, fees: FeeSchedule = ZERO_FEES): Account {
  return {
    startingCash,
    cash: startingCash,
    positions: {},
    orders: [],
    fills: [],
    journal: [],
    nextId: 1,
    fees: { ...fees },
  };
}

export function cloneAccount(a: Account): Account {
  return structuredClone(a);
}

export function feeFor(fees: FeeSchedule, qty: number): Cents {
  return Math.round(fees.perOrder + fees.perShare * qty);
}

function newId(a: Account): number {
  return a.nextId++;
}

/** Cash set aside for open buy orders, so you cannot spend it twice. */
export function reservedCash(a: Account): Cents {
  let r = 0;
  for (const o of a.orders) {
    if (o.status !== 'open' || o.side !== 'buy') continue;
    const px = o.type === 'limit' || o.type === 'stop_limit' ? o.limit! : o.stop ?? 0;
    r += px * o.qty + feeFor(a.fees, o.qty);
  }
  return r;
}

export function buyingPower(a: Account): Cents {
  return a.cash - reservedCash(a);
}

/** Shares already promised to open sell orders. */
export function reservedShares(a: Account, symbol: string): number {
  return a.orders
    .filter((o) => o.status === 'open' && o.side === 'sell' && o.symbol === symbol)
    .reduce((s, o) => s + o.qty, 0);
}

export function availableShares(a: Account, symbol: string): number {
  return (a.positions[symbol]?.qty ?? 0) - reservedShares(a, symbol);
}

export function avgCost(p: Position | undefined): number {
  if (!p || p.qty === 0) return 0;
  return p.cost / p.qty;
}

export interface PlaceResult {
  ok: boolean;
  error?: string;
  order?: Order;
  fill?: Fill;
}

function validate(a: Account, req: OrderRequest, quote: Quote): string | null {
  if (!Number.isInteger(req.qty) || req.qty <= 0) return 'Quantity must be a whole number of shares above 0.';
  if ((req.type === 'limit' || req.type === 'stop_limit') && !(req.limit && req.limit > 0))
    return 'Enter a limit price above $0.';
  if ((req.type === 'stop' || req.type === 'stop_limit') && !(req.stop && req.stop > 0))
    return 'Enter a stop price above $0.';
  if (req.side === 'sell') {
    if (availableShares(a, req.symbol) < req.qty)
      return `You can only sell shares you own and have not already put in another sell order (available: ${availableShares(a, req.symbol)}). Short selling is not allowed here.`;
    if (req.type === 'stop' && req.stop! >= quote.bid)
      return 'A sell stop must be below the current bid. (A stop above the price would trigger instantly.)';
    if (req.type === 'stop_limit' && req.stop! >= quote.bid)
      return 'A sell stop-limit needs its stop below the current bid.';
  } else {
    const fee = feeFor(a.fees, req.qty);
    const px =
      req.type === 'market'
        ? quote.ask
        : req.type === 'limit'
          ? Math.min(req.limit!, quote.ask)
          : req.type === 'stop'
            ? Math.max(req.stop!, quote.ask)
            : req.limit!;
    if (px * req.qty + fee > buyingPower(a))
      return 'Not enough buying power. This account has no margin, so you can only spend cash you have.';
    if (req.type === 'stop' && req.stop! <= quote.ask)
      return 'A buy stop must be above the current ask.';
    if (req.type === 'stop_limit' && req.stop! <= quote.ask)
      return 'A buy stop-limit needs its stop above the current ask.';
  }
  return null;
}

/** Apply a fill to cash and positions. Returns the fill, or an error if cash is short. */
function execute(
  a: Account,
  o: Order,
  price: Cents,
  day: number,
  mid: Cents | null,
): Fill | string {
  const fee = feeFor(a.fees, o.qty);
  const gross = price * o.qty;
  const pos = a.positions[o.symbol] ?? { qty: 0, cost: 0 };
  let realized: Cents | undefined;
  if (o.side === 'buy') {
    if (gross + fee > a.cash) return 'Not enough cash when the order tried to fill.';
    a.cash -= gross + fee;
    pos.qty += o.qty;
    pos.cost += gross + fee;
  } else {
    if (pos.qty < o.qty) return 'Not enough shares when the order tried to fill.';
    const basisOut = pos.qty === o.qty ? pos.cost : Math.round((pos.cost * o.qty) / pos.qty);
    a.cash += gross - fee;
    pos.qty -= o.qty;
    pos.cost -= basisOut;
    realized = gross - fee - basisOut;
  }
  if (pos.qty === 0) delete a.positions[o.symbol];
  else a.positions[o.symbol] = pos;
  const spreadCost = mid == null ? 0 : Math.abs(price - mid) * o.qty;
  const fill: Fill = {
    id: newId(a),
    orderId: o.id,
    symbol: o.symbol,
    side: o.side,
    qty: o.qty,
    price,
    fee,
    day,
    spreadCost,
    realized,
  };
  a.fills.push(fill);
  o.status = 'filled';
  o.fillPrice = price;
  o.closedDay = day;
  return fill;
}

/**
 * Place an order. Market orders and marketable limit orders fill now.
 * Others rest until a later bar triggers them. Mutates the account.
 */
export function placeOrder(a: Account, req: OrderRequest, quote: Quote, day: number): PlaceResult {
  const err = validate(a, req, quote);
  if (err) return { ok: false, error: err };
  const order: Order = {
    id: newId(a),
    symbol: req.symbol,
    side: req.side,
    type: req.type,
    qty: req.qty,
    limit: req.limit,
    stop: req.stop,
    tif: req.tif ?? 'day',
    status: 'open',
    createdDay: day,
    note: req.note?.trim() || undefined,
  };
  a.orders.push(order);
  if (order.note) {
    a.journal.push({ id: newId(a), day, symbol: order.symbol, orderId: order.id, kind: 'plan', text: order.note });
  }

  let fillPrice: Cents | null = null;
  if (order.type === 'market') fillPrice = order.side === 'buy' ? quote.ask : quote.bid;
  else if (order.type === 'limit') {
    if (order.side === 'buy' && order.limit! >= quote.ask) fillPrice = quote.ask;
    if (order.side === 'sell' && order.limit! <= quote.bid) fillPrice = quote.bid;
  }
  if (fillPrice != null) {
    const res = execute(a, order, fillPrice, day, quote.mid);
    if (typeof res === 'string') {
      order.status = 'rejected';
      order.reason = res;
      return { ok: false, error: res, order };
    }
    return { ok: true, order, fill: res };
  }
  return { ok: true, order };
}

export function cancelOrder(a: Account, orderId: number, day: number): boolean {
  const o = a.orders.find((x) => x.id === orderId);
  if (!o || o.status !== 'open') return false;
  o.status = 'cancelled';
  o.closedDay = day;
  return true;
}

/**
 * Decide whether a resting order fills during a bar, and at what price.
 * `halfSpread` is the fraction of price you lose when a stop turns into a market order.
 * Returns null if it does not fill. May set `o.triggered` for stop-limits.
 */
export function fillPriceForBar(o: Order, bar: Bar, halfSpread: number): Cents | null {
  const { open, high, low } = bar;
  const slipDown = (p: number) => Math.max(1, Math.round(p * (1 - halfSpread)));
  const slipUp = (p: number) => Math.round(p * (1 + halfSpread));
  switch (o.type) {
    case 'limit': {
      const L = o.limit!;
      if (o.side === 'buy') return open <= L ? open : low <= L ? L : null;
      return open >= L ? open : high >= L ? L : null;
    }
    case 'stop': {
      const S = o.stop!;
      if (o.side === 'sell') return open <= S ? slipDown(open) : low <= S ? slipDown(S) : null;
      return open >= S ? slipUp(open) : high >= S ? slipUp(S) : null;
    }
    case 'stop_limit': {
      const S = o.stop!;
      const L = o.limit!;
      if (o.side === 'sell') {
        if (o.triggered) return open >= L ? open : high >= L ? L : null;
        if (open <= S) {
          o.triggered = true;
          // Gapped through the stop. Fill only if the open is still at or above the limit.
          return open >= L ? open : null;
        }
        if (low <= S) {
          o.triggered = true;
          return S >= L ? S : null;
        }
        return null;
      }
      if (o.triggered) return open <= L ? open : low <= L ? L : null;
      if (open >= S) {
        o.triggered = true;
        return open <= L ? open : null;
      }
      if (high >= S) {
        o.triggered = true;
        return S <= L ? S : null;
      }
      return null;
    }
    default:
      return null;
  }
}

/**
 * Process one new bar for a symbol: fill or expire resting orders.
 * Day orders live for the first bar after they were placed.
 */
export function processBar(a: Account, symbol: string, bar: Bar, halfSpread: number): Fill[] {
  const fills: Fill[] = [];
  for (const o of a.orders) {
    if (o.status !== 'open' || o.symbol !== symbol) continue;
    if (o.createdDay >= bar.day) continue; // placed after this bar
    const px = fillPriceForBar(o, bar, halfSpread);
    if (px != null) {
      const res = execute(a, o, px, bar.day, null);
      if (typeof res === 'string') {
        o.status = 'rejected';
        o.reason = res;
        o.closedDay = bar.day;
      } else fills.push(res);
    } else if (o.tif === 'day') {
      o.status = 'expired';
      o.closedDay = bar.day;
    }
  }
  return fills;
}

export function marketValue(a: Account, prices: Record<string, Cents>): Cents {
  let v = 0;
  for (const [sym, p] of Object.entries(a.positions)) v += p.qty * (prices[sym] ?? 0);
  return v;
}

export function equity(a: Account, prices: Record<string, Cents>): Cents {
  return a.cash + marketValue(a, prices);
}

export function unrealizedPnl(a: Account, prices: Record<string, Cents>): Cents {
  let u = 0;
  for (const [sym, p] of Object.entries(a.positions)) u += p.qty * (prices[sym] ?? 0) - p.cost;
  return u;
}

export function realizedPnl(a: Account): Cents {
  return a.fills.reduce((s, f) => s + (f.realized ?? 0), 0);
}

export function totalFees(a: Account): Cents {
  return a.fills.reduce((s, f) => s + f.fee, 0);
}

export function addJournal(a: Account, entry: Omit<JournalEntry, 'id'>): JournalEntry {
  const e = { ...entry, id: newId(a), text: entry.text.trim() };
  a.journal.push(e);
  return e;
}

/** Simple trade statistics for the journal page. */
export function tradeStats(a: Account) {
  const sells = a.fills.filter((f) => f.side === 'sell' && f.realized != null);
  const wins = sells.filter((f) => f.realized! > 0);
  const losses = sells.filter((f) => f.realized! < 0);
  const sum = (xs: Fill[]) => xs.reduce((s, f) => s + f.realized!, 0);
  return {
    closedTrades: sells.length,
    wins: wins.length,
    losses: losses.length,
    winRate: sells.length ? wins.length / sells.length : 0,
    avgWin: wins.length ? sum(wins) / wins.length : 0,
    avgLoss: losses.length ? sum(losses) / losses.length : 0,
    spreadPaid: a.fills.reduce((s, f) => s + f.spreadCost, 0),
  };
}
