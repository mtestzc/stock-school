// Labs for Level 1 (Foundations) and Level 2 (Buying and selling).
import { fmtDollars, fmtPct } from '../core/money';
import { OrderBook } from '../core/orderbook';
import { settlementDate } from '../core/settlement';
import { generateBars, quoteFor, SIM_INSTRUMENTS } from '../core/sim';
import { isLongTerm, LTCG_SINGLE, longTermGainTax, shortTermGainTax } from '../core/tax';
import { drawChart, legend } from '../ui/charts';
import { h, numField, select, slider, stat } from '../ui/dom';
import type { LabFn } from './index';
import { layout } from './util';

export const ownership: LabFn = (el) => {
  const s = { shares: 50_000_000, price: 40, mine: 500, netIncome: 150_000_000, payout: 30 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Shares outstanding', s.shares, (v) => { s.shares = Math.max(1, v); draw(); }, { step: 1_000_000 }),
    numField('Share price', s.price, (v) => { s.price = Math.max(0, v); draw(); }, { prefix: '$', step: 1 }),
    numField('Shares you own', s.mine, (v) => { s.mine = Math.max(0, v); draw(); }, { step: 10 }),
    numField('Company yearly profit', s.netIncome, (v) => { s.netIncome = v; draw(); }, { prefix: '$', step: 10_000_000 }),
    slider('Profit paid out as dividends', s.payout, (v) => { s.payout = v; draw(); }, { min: 0, max: 100, fmt: (v) => `${v}%` }),
  );
  const draw = () => {
    const cap = s.shares * s.price;
    const pct = s.mine / s.shares;
    const eps = s.netIncome / s.shares;
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Market cap', fmtDollars(cap, 0)), stat('You own', fmtPct(pct, 5)), stat('Your shares are worth', fmtDollars(s.mine * s.price)), stat('EPS', fmtDollars(eps)), stat('P/E', eps > 0 ? (s.price / eps).toFixed(1) : 'n/a'), stat('Your yearly dividends', fmtDollars(s.mine * eps * (s.payout / 100)))),
      h('p', { class: 'small muted', style: 'margin-top:12px' }, `Your slice of this year's profit is ${fmtDollars(s.mine * eps)}. Whether it is paid to you as a dividend or reinvested by the company, it belongs to the owners.`),
    );
  };
  draw();
};

export const auction: LabFn = (el) => {
  const buyers = [ { max: 10.3, qty: 100 }, { max: 10.2, qty: 200 }, { max: 10.1, qty: 300 }, { max: 10.0, qty: 200 }, { max: 9.9, qty: 400 } ];
  const sellers = [ { min: 9.9, qty: 100 }, { min: 10.0, qty: 150 }, { min: 10.1, qty: 150 }, { min: 10.25, qty: 300 }, { min: 10.4, qty: 400 } ];
  let price = 10.0;
  const { controls, out } = layout(el);
  controls.append(slider('Auction price', price, (v) => { price = v; draw(); }, { min: 9.8, max: 10.5, step: 0.05, fmt: (v) => `$${v.toFixed(2)}` }), h('p', { class: 'small muted' }, 'Buyers buy if the price is at or below their max. Sellers sell if it is at or above their min. Volume = the smaller side.'));
  const volAt = (p: number) => Math.min(buyers.filter((b) => b.max >= p - 1e-9).reduce((s, b) => s + b.qty, 0), sellers.filter((x) => x.min <= p + 1e-9).reduce((s, x) => s + x.qty, 0));
  const draw = () => {
    const demand = buyers.filter((b) => b.max >= price - 1e-9).reduce((s, b) => s + b.qty, 0);
    const supply = sellers.filter((x) => x.min <= price + 1e-9).reduce((s, x) => s + x.qty, 0);
    let best = 9.8;
    for (let p = 9.8; p <= 10.5; p += 0.05) if (volAt(p) > volAt(best)) best = p;
    const pts: [number, number][] = [];
    for (let p = 9.8; p <= 10.501; p += 0.05) pts.push([p, volAt(p)]);
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Shares buyers want', String(demand), 'up'), stat('Shares sellers offer', String(supply), 'down'), stat('Shares that trade', String(Math.min(demand, supply))), stat('Max-volume price', `$${best.toFixed(2)}`)),
      h('div', { class: 'grid g2', style: 'margin-top:12px' },
        h('table', { class: 'data auction-table' }, h('thead', null, h('tr', null, h('th', null, 'Buyer max'), h('th', { class: 'num' }, 'Qty'))), h('tbody', null, ...buyers.map((b) => h('tr', null, h('td', { class: b.max >= price - 1e-9 ? 'ok' : 'muted' }, `$${b.max.toFixed(2)}`), h('td', { class: 'num' }, String(b.qty)))))),
        h('table', { class: 'data auction-table' }, h('thead', null, h('tr', null, h('th', null, 'Seller min'), h('th', { class: 'num' }, 'Qty'))), h('tbody', null, ...sellers.map((x) => h('tr', null, h('td', { class: x.min <= price + 1e-9 ? 'ok' : 'muted' }, `$${x.min.toFixed(2)}`), h('td', { class: 'num' }, String(x.qty)))))),
      ),
      h('p', { class: 'small muted' }, 'Too high a price: few buyers. Too low: few sellers. Exchanges run auctions like this at the open and close to find the price where the most shares can trade.'),
    );
  };
  draw();
};

export const indexBuilder: LabFn = (el) => {
  const cos = [ { n: 'Alpha (fictional)', p: 10, sh: 5_000 }, { n: 'Beta (fictional)', p: 50, sh: 800 }, { n: 'Gamma (fictional)', p: 140, sh: 100 } ];
  const base = cos.map((c) => c.p);
  const { controls, out } = layout(el);
  cos.forEach((c, i) => controls.append(slider(`${c.n} price`, c.p, (v) => { cos[i].p = v; draw(); }, { min: 1, max: 300, step: 1, fmt: (v) => `$${v}` })));
  controls.append(h('button', { class: 'btn sm', onclick: () => { cos.forEach((c, i) => (c.p = base[i])); el.replaceChildren(); indexBuilder(el); } }, 'Reset'));
  const draw = () => {
    const pw = cos.reduce((s, c) => s + c.p, 0) / 3;
    const pw0 = base.reduce((s, p) => s + p, 0) / 3;
    const cap = cos.reduce((s, c) => s + c.p * c.sh, 0);
    const cap0 = cos.reduce((s, c, i) => s + base[i] * c.sh, 0);
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Price-weighted index', pw.toFixed(2), pw > pw0 ? 'up' : pw < pw0 ? 'down' : '', `${fmtPct(pw / pw0 - 1, 1, true)} vs start`), stat('Cap-weighted index (start = 100)', ((100 * cap) / cap0).toFixed(2), cap > cap0 ? 'up' : cap < cap0 ? 'down' : '', `${fmtPct(cap / cap0 - 1, 1, true)} vs start`)),
      h('table', { class: 'data', style: 'margin-top:12px' }, h('thead', null, h('tr', null, h('th', null, 'Company'), h('th', { class: 'num' }, 'Price'), h('th', { class: 'num' }, 'Shares'), h('th', { class: 'num' }, 'Market cap'), h('th', { class: 'num' }, 'Cap weight'), h('th', { class: 'num' }, 'Price weight'))), h('tbody', null, ...cos.map((c) => h('tr', null, h('td', null, c.n), h('td', { class: 'num' }, `$${c.p}`), h('td', { class: 'num' }, c.sh.toLocaleString()), h('td', { class: 'num' }, fmtDollars(c.p * c.sh, 0)), h('td', { class: 'num' }, fmtPct((c.p * c.sh) / cap, 1)), h('td', { class: 'num' }, fmtPct(c.p / cos.reduce((s, x) => s + x.p, 0), 1)))))),
      h('p', { class: 'small muted' }, 'Try doubling Alpha: it is the BIGGEST company by market cap, but the cheapest share, so it barely moves the price-weighted index.'),
    );
  };
  draw();
};

export const feeDrag: LabFn = (el) => {
  const s = { amount: 10_000, monthly: 0, ret: 7, feeA: 0.03, feeB: 1.0, years: 30 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Initial investment', s.amount, (v) => { s.amount = v; draw(); }, { prefix: '$', step: 1000 }),
    numField('Monthly addition', s.monthly, (v) => { s.monthly = v; draw(); }, { prefix: '$', step: 50 }),
    slider('Market return (before fees)', s.ret, (v) => { s.ret = v; draw(); }, { min: 0, max: 12, step: 0.5, fmt: (v) => `${v}%/yr` }),
    slider('Fund A expense ratio', s.feeA, (v) => { s.feeA = v; draw(); }, { min: 0, max: 2, step: 0.01, fmt: (v) => `${v.toFixed(2)}%` }),
    slider('Fund B expense ratio', s.feeB, (v) => { s.feeB = v; draw(); }, { min: 0, max: 2.5, step: 0.01, fmt: (v) => `${v.toFixed(2)}%` }),
    slider('Years', s.years, (v) => { s.years = v; draw(); }, { min: 1, max: 50 }),
  );
  const grow = (fee: number) => {
    const out: number[] = [s.amount];
    let v = s.amount;
    for (let y = 1; y <= s.years; y++) {
      v = v * (1 + (s.ret - fee) / 100) + s.monthly * 12;
      out.push(v);
    }
    return out;
  };
  const draw = () => {
    const a = grow(s.feeA);
    const b = grow(s.feeB);
    const chart = h('div');
    const fa = a[a.length - 1];
    const fb = b[b.length - 1];
    out.replaceChildren(h('div', { class: 'stats' }, stat('Fund A ends with', fmtDollars(fa, 0), 'up'), stat('Fund B ends with', fmtDollars(fb, 0)), stat('Lost to the higher fee', fmtDollars(fa - fb, 0), 'down', `${fmtPct((fa - fb) / fa, 1)} of A's final value`)), legend([{ color: 'var(--up)', label: `Fund A (${s.feeA.toFixed(2)}%)` }, { color: 'var(--down)', label: `Fund B (${s.feeB.toFixed(2)}%)` }]), chart);
    drawChart(chart, { labels: a.map((_, i) => `Yr ${i}`), lines: [{ values: a, color: 'var(--up)', label: 'Fund A', width: 2 }, { values: b, color: 'var(--down)', label: 'Fund B', width: 2 }], height: 240, yFmt: (v) => `$${Math.round(v / 1000)}k`, minY: 0 });
  };
  draw();
};

export const settlement: LabFn = (el) => {
  let date = '2026-12-10';
  const { controls, out } = layout(el);
  controls.append(h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Trade date'), h('input', { type: 'date', value: date, oninput: (e: Event) => { date = (e.target as HTMLInputElement).value; draw(); } })));
  const draw = () => {
    if (!date) return;
    const d = new Date(`${date}T00:00:00Z`);
    const wd = d.getUTCDay();
    const s1 = settlementDate(d, 1);
    const s2 = settlementDate(d, 2);
    const fmt = (x: Date) => x.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    out.replaceChildren(
      wd === 0 || wd === 6 ? h('div', { class: 'callout warn' }, 'That is a weekend. Regular US stock trading happens on business days; an order placed now would trade on the next business day.') : null,
      h('div', { class: 'stats' }, stat('Trade date (T)', fmt(d)), stat('Settles under T+1 (now)', fmt(s1), 'up'), stat('Would have settled under old T+2', fmt(s2), 'neutral')),
      h('p', { class: 'small muted', style: 'margin-top:10px' }, 'Market holidays (like Thanksgiving) also push settlement later. This calculator only skips weekends.'),
    );
  };
  draw();
};

export const spreadLab: LabFn = (el) => {
  let sym = 'ACMR';
  let shares = 100;
  let trips = 20;
  const { controls, out } = layout(el);
  controls.append(
    select('Simulated stock', sym, SIM_INSTRUMENTS.map((i) => ({ value: i.symbol, label: `${i.symbol} · ${i.name}` })), (v) => { sym = v; draw(); }),
    numField('Shares per trade', shares, (v) => { shares = Math.max(1, Math.round(v)); draw(); }, { step: 10 }),
    slider('Round trips per month', trips, (v) => { trips = v; draw(); }, { min: 1, max: 100 }),
  );
  const draw = () => {
    const inst = SIM_INSTRUMENTS.find((i) => i.symbol === sym)!;
    const bars = generateBars(1, inst, 300);
    const q = quoteFor(bars[299].close, inst.spread);
    const spread = (q.ask - q.bid) / 100;
    const perTrip = spread * shares;
    const notional = (q.mid / 100) * shares;
    out.replaceChildren(
      h('div', { class: 'ba' }, h('div', { class: 'b' }, `BID ${(q.bid / 100).toFixed(2)}`), h('div', { class: 'a' }, `ASK ${(q.ask / 100).toFixed(2)}`)),
      h('div', { class: 'stats' }, stat('Spread', `$${spread.toFixed(2)}`, '', `${((spread / (q.mid / 100)) * 10_000).toFixed(1)} basis points`), stat('Cost per round trip', fmtDollars(perTrip), 'down', fmtPct(perTrip / notional, 3) + ' of the trade'), stat('Cost per year', fmtDollars(perTrip * trips * 12), 'down'), stat('Trade size', fmtDollars(notional))),
      h('p', { class: 'small muted', style: 'margin-top:10px' }, `${inst.blurb} Compare the ETF (SIMX) with the small biotech (NOVA): same number of trades, very different costs.`),
    );
  };
  draw();
};

export const bookWalk: LabFn = (el) => {
  const asks: [number, number][] = [ [50.0, 100], [50.02, 200], [50.05, 300], [50.1, 500], [50.2, 1000] ];
  const bids: [number, number][] = [ [49.98, 200], [49.95, 300], [49.9, 600] ];
  let kind: 'market' | 'limit' = 'market';
  let qty = 400;
  let limit = 50.03;
  const { controls, out } = layout(el);
  const draw = () => {
    controls.replaceChildren(
      h('div', { class: 'seg', style: 'display:grid;grid-template-columns:1fr 1fr' }, h('button', { class: kind === 'market' ? 'active' : '', onclick: () => { kind = 'market'; draw(); } }, 'Market buy'), h('button', { class: kind === 'limit' ? 'active' : '', onclick: () => { kind = 'limit'; draw(); } }, 'Limit buy')),
      numField('Shares', qty, (v) => { qty = Math.max(1, Math.round(v)); draw(); }, { step: 50 }),
      kind === 'limit' ? numField('Limit price', limit, (v) => { limit = v; draw(); }, { prefix: '$', step: 0.01 }) : null,
    );
    const b = new OrderBook();
    for (const [p, q] of asks) b.limit('sell', Math.round(p * 100), q);
    for (const [p, q] of bids) b.limit('buy', Math.round(p * 100), q);
    const r = kind === 'market' ? b.market('buy', qty, 'you') : b.limit('buy', Math.round(limit * 100), qty, 'you');
    const filled = r.trades.reduce((s, t) => s + t.qty, 0);
    const cost = r.trades.reduce((s, t) => s + t.qty * t.price, 0) / 100;
    const avg = filled ? cost / filled : 0;
    out.replaceChildren(
      h('div', { class: 'grid g2' },
        h('div', null, h('b', null, 'Order book before'), h('table', { class: 'data' }, h('tbody', null, ...asks.slice().reverse().map(([p, q]) => h('tr', null, h('td', { class: 'down' }, `ASK $${p.toFixed(2)}`), h('td', { class: 'num' }, String(q)))), ...bids.map(([p, q]) => h('tr', null, h('td', { class: 'up' }, `BID $${p.toFixed(2)}`), h('td', { class: 'num' }, String(q))))))),
        h('div', null, h('b', null, 'Your fills'), r.trades.length ? h('table', { class: 'data' }, h('tbody', null, ...r.trades.map((t) => h('tr', null, h('td', null, `${t.qty} shares`), h('td', { class: 'num' }, `@ $${(t.price / 100).toFixed(2)}`))))) : h('div', { class: 'empty' }, 'Nothing filled.')),
      ),
      h('div', { class: 'stats', style: 'margin-top:12px' }, stat('Filled', `${filled} / ${qty}`), stat('Average price', filled ? `$${avg.toFixed(4)}` : '–'), stat('Slippage vs best ask', filled ? `$${((avg - 50) * filled).toFixed(2)}` : '–', 'down'), stat('Resting in book', String(kind === 'limit' ? r.restingQty : 0))),
      h('p', { class: 'small muted' }, kind === 'market' ? 'A market order keeps buying at worse prices until it is filled. Try 2,000 shares.' : 'Anything not filled at or below your limit waits in the book as a new bid.'),
    );
  };
  draw();
};

export const stopGap: LabFn = (el) => {
  const path = [48, 47.6, 47.2, 47.5, 46.8, 46.2, 40.5, 39.8, 41.2, 42, 43.5, 44.1];
  let stop = 45;
  let limit = 44;
  let gap = true;
  const { controls, out } = layout(el);
  controls.append(
    numField('Stop price', stop, (v) => { stop = v; draw(); }, { prefix: '$', step: 0.5 }),
    numField('Limit (for stop-limit)', limit, (v) => { limit = v; draw(); }, { prefix: '$', step: 0.5 }),
    h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: gap, onchange: (e: Event) => { gap = (e.target as HTMLInputElement).checked; draw(); } }), 'Overnight gap after bad news'),
  );
  const draw = () => {
    const p = gap ? path : path.map((x, i) => (i >= 6 ? Math.max(x, 44.5 - (i - 6) * 0.4) : x));
    let stopFill: number | null = null;
    let slFill: number | null = null;
    let slTriggered = false;
    for (let i = 1; i < p.length; i++) {
      if (stopFill == null && p[i] <= stop) stopFill = p[i];
      if (!slTriggered && p[i] <= stop) slTriggered = true;
      if (slTriggered && slFill == null && p[i] >= limit) slFill = Math.max(limit, Math.min(p[i], stop));
    }
    const chart = h('div');
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Stop (market) sold at', stopFill != null ? `$${stopFill.toFixed(2)}` : 'not triggered', stopFill != null && stopFill < stop ? 'down' : ''), stat('Stop-limit sold at', slFill != null ? `$${slFill.toFixed(2)}` : slTriggered ? 'NOT filled' : 'not triggered', slFill == null && slTriggered ? 'down' : '')),
      chart,
      h('p', { class: 'small muted' }, gap ? 'The gap jumps right over your stop. The stop order still gets you out (lower than planned). The stop-limit protects the price but may leave you holding a falling stock.' : 'Without a gap, both orders behave close to how you planned.'),
    );
    drawChart(chart, { labels: p.map((_, i) => `t${i}`), lines: [{ values: p, color: 'var(--accent)', label: 'Price', width: 2 }], hlines: [{ y: stop, color: 'var(--warn)', label: 'STP' }, { y: limit, color: 'var(--down)', label: 'LMT' }], height: 220, yFmt: (v) => v.toFixed(2) });
  };
  draw();
};

export const costDrag: LabFn = (el) => {
  const s = { account: 10_000, trips: 10, costPct: 0.1, commission: 0, grossRet: 8, years: 10 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Account size', s.account, (v) => { s.account = Math.max(100, v); draw(); }, { prefix: '$', step: 1000 }),
    slider('Round trips per month', s.trips, (v) => { s.trips = v; draw(); }, { min: 0, max: 100 }),
    slider('Spread + slippage per round trip', s.costPct, (v) => { s.costPct = v; draw(); }, { min: 0, max: 1, step: 0.01, fmt: (v) => `${v.toFixed(2)}%` }),
    numField('Commission per trade', s.commission, (v) => { s.commission = Math.max(0, v); draw(); }, { prefix: '$', step: 0.5 }),
    slider('Return before costs', s.grossRet, (v) => { s.grossRet = v; draw(); }, { min: -5, max: 20, step: 0.5, fmt: (v) => `${v}%/yr` }),
  );
  const draw = () => {
    const yearlyPct = s.trips * 12 * (s.costPct / 100) + (s.trips * 12 * 2 * s.commission) / s.account;
    const net = s.grossRet / 100 - yearlyPct;
    const a: number[] = [s.account];
    const b: number[] = [s.account];
    for (let y = 1; y <= s.years; y++) {
      a.push(a[y - 1] * (1 + s.grossRet / 100));
      b.push(Math.max(0, b[y - 1] * (1 + net)));
    }
    const chart = h('div');
    out.replaceChildren(h('div', { class: 'stats' }, stat('Yearly cost', fmtPct(yearlyPct, 1), 'down'), stat('Net return', fmtPct(net, 1), net >= 0 ? 'up' : 'down'), stat('After 10 yrs, no costs', fmtDollars(a[10], 0)), stat('After 10 yrs, with costs', fmtDollars(b[10], 0), b[10] < s.account ? 'down' : '')), legend([{ color: 'var(--muted)', label: 'Without trading costs' }, { color: 'var(--down)', label: 'With trading costs' }]), chart);
    drawChart(chart, { labels: a.map((_, i) => `Yr ${i}`), lines: [{ values: a, color: 'var(--muted)', label: 'No costs', dash: true }, { values: b, color: 'var(--down)', label: 'With costs', width: 2 }], height: 220, minY: 0, yFmt: (v) => `$${Math.round(v / 1000)}k` });
  };
  draw();
};

export const taxLab: LabFn = (el) => {
  const s = { other: 40_000, gain: 15_000, buy: '2024-03-10', sell: '2026-03-10' };
  const { controls, out } = layout(el);
  controls.append(
    numField('Other taxable income (after deductions)', s.other, (v) => { s.other = Math.max(0, v); draw(); }, { prefix: '$', step: 1000 }),
    numField('Capital gain', s.gain, (v) => { s.gain = v; draw(); }, { prefix: '$', step: 500 }),
    h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Bought on'), h('input', { type: 'date', value: s.buy, oninput: (e: Event) => { s.buy = (e.target as HTMLInputElement).value; draw(); } })),
    h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Sold on'), h('input', { type: 'date', value: s.sell, oninput: (e: Event) => { s.sell = (e.target as HTMLInputElement).value; draw(); } })),
  );
  const draw = () => {
    const lt = isLongTerm(new Date(s.buy), new Date(s.sell));
    const st = shortTermGainTax(s.other, s.gain);
    const ltt = longTermGainTax(s.other, s.gain);
    out.replaceChildren(
      h('div', { class: `callout ${lt ? 'good' : 'warn'}` }, lt ? 'Held MORE than one year: long-term rates apply.' : 'Held one year or less: short-term (ordinary income) rates apply.'),
      h('div', { class: 'stats' }, stat('Tax if short-term', fmtDollars(st), lt ? '' : 'down', s.gain > 0 ? `${fmtPct(st / s.gain, 1)} of the gain` : ''), stat('Tax if long-term', fmtDollars(ltt), lt ? 'up' : '', s.gain > 0 ? `${fmtPct(ltt / s.gain, 1)} of the gain` : ''), stat('Your estimate', fmtDollars(lt ? ltt : st)), stat('Waiting saved', fmtDollars(Math.max(0, st - ltt)), 'up')),
      s.gain < 0 ? h('div', { class: 'callout', style: 'margin-top:10px' }, `A net loss can offset gains, plus up to $3,000 of other income per year; the rest carries forward. Watch out for the wash-sale rule if you buy it back within 30 days.`) : null,
      h('p', { class: 'small muted', style: 'margin-top:10px' }, `2026, single filer, federal only. 0% long-term rate up to $${LTCG_SINGLE.zeroMax.toLocaleString()} of taxable income; 15% up to $${LTCG_SINGLE.fifteenMax.toLocaleString()}; 20% above. Ignores state tax and the 3.8% NIIT. Source: IRS Rev. Proc. 2025-32. Not tax advice.`),
    );
  };
  draw();
};

export const traderMini: LabFn = (el) => {
  el.append(
    h('div', { class: 'grid g2' },
      ...[
        ['📋 Watchlist', 'The four simulated symbols, their last price and daily change. Click one to load it.'],
        ['📈 Chart', 'Candles, volume and moving averages. Your fills show as ▲ (buy) and ▼ (sell). Dashed lines mark open orders and your average cost.'],
        ['🎫 Order ticket', 'Choose Buy/Sell, order type, shares, prices and Day/GTC. The summary shows the estimated cost and your buying power. Add a "Why?" for the journal.'],
        ['📅 Time controls', 'The market only moves when you press Next day, +5 days or Play. Resting orders are checked against each new day\'s open, high and low.'],
        ['💼 Positions / Orders / History', 'What you own (with unrealized P&L), what is waiting to fill, and everything that already happened.'],
        ['📓 Journal & Performance', 'Your reasons and reviews, win rate and costs, and your equity curve vs. buy-and-hold of the market ETF.'],
      ].map(([t, d]) => h('div', { class: 'term' }, h('b', null, t), d)),
    ),
    h('div', { class: 'row', style: 'margin-top:14px' }, h('a', { class: 'btn primary', href: '#/trade' }, 'Open Paper Trading →')),
  );
};
