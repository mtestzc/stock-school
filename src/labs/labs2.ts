// Labs for Level 3 (Investing) and Level 4 (Trading).
import { closes, simulatedDataset } from '../core/data';
import { atr, bollinger, macd, rsi, sma } from '../core/indicators';
import { fmtDollars, fmtPct } from '../core/money';
import { runTradeRisk } from '../core/montecarlo';
import { generateBars, mulberry32, randn, SIM_INSTRUMENTS } from '../core/sim';
import { candlesFromBars, drawChart, legend, xyPlot } from '../ui/charts';
import { h, numField, select, slider, stat } from '../ui/dom';
import type { LabFn } from './index';
import { layout } from './util';

export const statementLab: LabFn = (el) => {
  const s = { revenue: 1000, cogsPct: 60, opex: 250, interest: 20, taxRate: 21, shares: 50, ocfAdj: 40, capex: 60 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Revenue ($M)', s.revenue, (v) => { s.revenue = v; draw(); }, { step: 50 }),
    slider('Cost of goods sold', s.cogsPct, (v) => { s.cogsPct = v; draw(); }, { min: 10, max: 95, fmt: (v) => `${v}% of revenue` }),
    numField('Operating expenses ($M)', s.opex, (v) => { s.opex = v; draw(); }, { step: 10 }),
    numField('Interest ($M)', s.interest, (v) => { s.interest = v; draw(); }, { step: 5 }),
    slider('Tax rate', s.taxRate, (v) => { s.taxRate = v; draw(); }, { min: 0, max: 40, fmt: (v) => `${v}%` }),
    numField('Shares outstanding (M)', s.shares, (v) => { s.shares = Math.max(1, v); draw(); }, { step: 5 }),
    numField('Non-cash items & working capital ($M)', s.ocfAdj, (v) => { s.ocfAdj = v; draw(); }, { step: 10, help: 'e.g. depreciation added back' }),
    numField('Capital expenditures ($M)', s.capex, (v) => { s.capex = v; draw(); }, { step: 10 }),
  );
  const draw = () => {
    const cogs = (s.revenue * s.cogsPct) / 100;
    const gross = s.revenue - cogs;
    const op = gross - s.opex;
    const pre = op - s.interest;
    const tax = Math.max(0, (pre * s.taxRate) / 100);
    const ni = pre - tax;
    const ocf = ni + s.ocfAdj;
    const fcf = ocf - s.capex;
    const line = (l: string, v: number, bold = false, note = '') => h('tr', null, h('td', null, bold ? h('b', null, l) : l), h('td', { class: `num ${v < 0 ? 'down' : ''}` }, bold ? h('b', null, v.toFixed(0)) : v.toFixed(0)), h('td', { class: 'muted small' }, note));
    out.replaceChildren(
      h('table', { class: 'data' }, h('tbody', null, line('Revenue', s.revenue, true), line('− Cost of goods sold', -cogs), line('= Gross profit', gross, true, `gross margin ${fmtPct(gross / s.revenue, 1)}`), line('− Operating expenses', -s.opex), line('= Operating income', op, true, `operating margin ${fmtPct(op / s.revenue, 1)}`), line('− Interest', -s.interest), line('− Taxes', -tax), line('= Net income', ni, true, `net margin ${fmtPct(ni / s.revenue, 1)}`), line('Operating cash flow', ocf), line('− Capex', -s.capex), line('= Free cash flow', fcf, true))),
      h('div', { class: 'stats', style: 'margin-top:12px' }, stat('EPS', `$${(ni / s.shares).toFixed(2)}`, ni >= 0 ? 'up' : 'down'), stat('FCF per share', `$${(fcf / s.shares).toFixed(2)}`, fcf >= 0 ? 'up' : 'down')),
    );
  };
  draw();
};

export const dcfLab: LabFn = (el) => {
  const s = { fcf: 5, growth: 8, years: 10, rate: 9, terminal: 2.5, shares: 1, price: 90 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Free cash flow per share now', s.fcf, (v) => { s.fcf = v; draw(); }, { prefix: '$', step: 0.5 }),
    slider('Growth, next years', s.growth, (v) => { s.growth = v; draw(); }, { min: -5, max: 30, step: 0.5, fmt: (v) => `${v}%/yr` }),
    slider('Forecast years', s.years, (v) => { s.years = v; draw(); }, { min: 3, max: 20 }),
    slider('Discount rate (required return)', s.rate, (v) => { s.rate = v; draw(); }, { min: 4, max: 15, step: 0.25, fmt: (v) => `${v}%` }),
    slider('Terminal growth', s.terminal, (v) => { s.terminal = v; draw(); }, { min: 0, max: 4, step: 0.25, fmt: (v) => `${v}%` }),
    numField('Current share price', s.price, (v) => { s.price = v; draw(); }, { prefix: '$', step: 1 }),
  );
  const value = (rate: number, growth: number) => {
    const r = rate / 100;
    const g = growth / 100;
    const tg = s.terminal / 100;
    if (r <= tg) return NaN;
    let pv = 0;
    let cf = s.fcf;
    for (let t = 1; t <= s.years; t++) {
      cf *= 1 + g;
      pv += cf / (1 + r) ** t;
    }
    const tv = (cf * (1 + tg)) / (r - tg);
    return { pv, tvPv: tv / (1 + r) ** s.years, total: pv + tv / (1 + r) ** s.years };
  };
  const draw = () => {
    const v = value(s.rate, s.growth);
    if (typeof v === 'number') {
      out.replaceChildren(h('div', { class: 'callout bad' }, 'The discount rate must be above terminal growth, or the value is infinite.'));
      return;
    }
    const mos = 1 - s.price / v.total;
    const rates = [s.rate - 2, s.rate - 1, s.rate, s.rate + 1, s.rate + 2];
    const growths = [s.growth - 4, s.growth - 2, s.growth, s.growth + 2, s.growth + 4];
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Estimated value per share', fmtDollars(v.total), mos > 0 ? 'up' : 'down'), stat('From forecast years', fmtDollars(v.pv)), stat('From terminal value', fmtDollars(v.tvPv), '', fmtPct(v.tvPv / v.total, 0) + ' of total'), stat('Margin of safety vs price', fmtPct(mos, 0), mos > 0.25 ? 'up' : mos < 0 ? 'down' : '')),
      h('h3', null, 'Sensitivity: value per share'),
      h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, h('th', null, 'Growth ↓ / Rate →'), ...rates.map((r) => h('th', { class: 'num' }, `${r}%`)))), h('tbody', null, ...growths.map((g) => h('tr', null, h('td', null, `${g}%`), ...rates.map((r) => { const x = value(r, g); const t = typeof x === 'number' ? NaN : x.total; return h('td', { class: `num ${t > s.price ? 'up' : 'down'}` }, Number.isFinite(t) ? `$${t.toFixed(0)}` : '∞'); })))))),
      h('p', { class: 'small muted' }, 'Green cells are above the current price. Notice how much the answer swings with small changes in assumptions, and how much of it comes from the terminal value.'),
    );
  };
  draw();
};

export const compoundLab: LabFn = (el) => {
  const s = { start: 1000, monthly: 200, ret: 7, years: 40, stopAfter: 40 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Starting amount', s.start, (v) => { s.start = v; draw(); }, { prefix: '$', step: 500 }),
    numField('Monthly contribution', s.monthly, (v) => { s.monthly = v; draw(); }, { prefix: '$', step: 25 }),
    slider('Annual return', s.ret, (v) => { s.ret = v; draw(); }, { min: 0, max: 12, step: 0.5, fmt: (v) => `${v}%` }),
    slider('Years', s.years, (v) => { s.years = v; draw(); }, { min: 1, max: 50 }),
    slider('Stop contributing after', s.stopAfter, (v) => { s.stopAfter = v; draw(); }, { min: 0, max: 50, fmt: (v) => `${v} yrs` }),
  );
  const draw = () => {
    const bal: number[] = [s.start];
    const contrib: number[] = [s.start];
    let b = s.start;
    let c = s.start;
    for (let m = 1; m <= s.years * 12; m++) {
      b *= 1 + s.ret / 100 / 12;
      if (m <= s.stopAfter * 12) {
        b += s.monthly;
        c += s.monthly;
      }
      if (m % 12 === 0) {
        bal.push(b);
        contrib.push(c);
      }
    }
    const chart = h('div');
    out.replaceChildren(h('div', { class: 'stats' }, stat('Final balance', fmtDollars(b, 0), 'up'), stat('You contributed', fmtDollars(c, 0)), stat('Growth (returns on returns)', fmtDollars(b - c, 0), 'up', fmtPct((b - c) / b, 0) + ' of the total'), stat('Rule of 72', s.ret > 0 ? `doubles in ~${(72 / s.ret).toFixed(1)} yrs` : '–')), legend([{ color: 'var(--accent)', label: 'Balance' }, { color: 'var(--muted)', label: 'Money you put in' }]), chart, h('p', { class: 'small muted' }, 'Try: contribute for only the first 10 years and stop, then compare with starting 10 years later and contributing for 30. Smooth returns are a simplification; real returns jump around.'));
    drawChart(chart, { labels: bal.map((_, i) => `Yr ${i}`), lines: [{ values: bal, color: 'var(--accent)', label: 'Balance', type: 'area', width: 2 }, { values: contrib, color: 'var(--muted)', label: 'Contributed', dash: true }], height: 240, minY: 0, yFmt: (v) => `$${Math.round(v / 1000)}k` });
  };
  draw();
};

export const diversifyLab: LabFn = (el) => {
  const s = { r1: 9, s1: 20, r2: 4, s2: 6, rho: 0.1, w: 60 };
  const { controls, out } = layout(el);
  controls.append(
    slider('Asset A expected return', s.r1, (v) => { s.r1 = v; draw(); }, { min: 0, max: 15, step: 0.5, fmt: (v) => `${v}%` }),
    slider('Asset A volatility', s.s1, (v) => { s.s1 = v; draw(); }, { min: 1, max: 50, fmt: (v) => `${v}%` }),
    slider('Asset B expected return', s.r2, (v) => { s.r2 = v; draw(); }, { min: 0, max: 15, step: 0.5, fmt: (v) => `${v}%` }),
    slider('Asset B volatility', s.s2, (v) => { s.s2 = v; draw(); }, { min: 1, max: 50, fmt: (v) => `${v}%` }),
    slider('Correlation ρ', s.rho, (v) => { s.rho = v; draw(); }, { min: -1, max: 1, step: 0.05, fmt: (v) => v.toFixed(2) }),
    slider('Weight in A', s.w, (v) => { s.w = v; draw(); }, { min: 0, max: 100, fmt: (v) => `${v}% A / ${100 - v}% B` }),
  );
  const port = (w: number) => {
    const a = w / 100;
    const b = 1 - a;
    const ret = a * s.r1 + b * s.r2;
    const vol = Math.sqrt(a * a * s.s1 ** 2 + b * b * s.s2 ** 2 + 2 * a * b * s.rho * s.s1 * s.s2);
    return [vol, ret] as [number, number];
  };
  const draw = () => {
    const pts: [number, number][] = [];
    for (let w = 0; w <= 100; w += 2) pts.push(port(w));
    const lin: [number, number][] = [[s.s2, s.r2], [s.s1, s.r1]];
    const [vol, ret] = port(s.w);
    const naive = (s.w / 100) * s.s1 + (1 - s.w / 100) * s.s2;
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Portfolio return', `${ret.toFixed(2)}%`), stat('Portfolio volatility', `${vol.toFixed(2)}%`), stat('Risk reduction from diversification', `${(naive - vol).toFixed(2)} pts`, naive - vol > 0.01 ? 'up' : '')),
      xyPlot([{ pts, color: 'var(--accent)', label: 'All mixes' }, { pts: lin, color: 'var(--muted)', label: 'If ρ = 1', dash: true }], { xFmt: (v) => `${v.toFixed(0)}%`, yFmt: (v) => `${v.toFixed(1)}%`, points: [{ x: vol, y: ret, color: 'var(--warn)', label: 'you' }, { x: s.s1, y: s.r1, color: 'var(--up)', label: 'A' }, { x: s.s2, y: s.r2, color: 'var(--down)', label: 'B' }] }),
      h('p', { class: 'small muted' }, 'x = volatility (risk), y = expected return. The curve bends left of the dashed straight line whenever ρ < 1: that bend is the free lunch. Set ρ = −1 and find the mix with almost zero risk.'),
    );
  };
  draw();
};

export const rebalanceLab: LabFn = (el) => {
  const s = { stocks: 80, seed: 3 };
  const { controls, out } = layout(el);
  controls.append(slider('Target stocks', s.stocks, (v) => { s.stocks = v; draw(); }, { min: 0, max: 100, step: 5, fmt: (v) => `${v}% stocks / ${100 - v}% bonds` }), h('button', { class: 'btn sm', onclick: () => { s.seed++; draw(); } }, '🎲 New random history'));
  const draw = () => {
    const rng = mulberry32(s.seed);
    const years = 20;
    const sr: number[] = [];
    const br: number[] = [];
    for (let y = 0; y < years; y++) {
      sr.push(0.07 + 0.17 * randn(rng));
      br.push(0.03 + 0.05 * randn(rng));
    }
    const w = s.stocks / 100;
    let ns = 10_000 * w, nb = 10_000 * (1 - w);
    let rb = 10_000;
    const never: number[] = [10_000];
    const yearly: number[] = [10_000];
    const drift: number[] = [w * 100];
    for (let y = 0; y < years; y++) {
      ns *= 1 + sr[y];
      nb *= 1 + br[y];
      never.push(ns + nb);
      drift.push((100 * ns) / (ns + nb));
      rb = rb * w * (1 + sr[y]) + rb * (1 - w) * (1 + br[y]);
      yearly.push(rb);
    }
    const chart = h('div');
    const dchart = h('div');
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Never rebalanced', fmtDollars(never[years], 0)), stat('Rebalanced yearly', fmtDollars(yearly[years], 0)), stat('Stock weight drifted to', `${drift[years].toFixed(0)}%`, '', `target ${s.stocks}%`)),
      legend([{ color: 'var(--warn)', label: 'Never rebalanced' }, { color: 'var(--accent)', label: 'Rebalanced yearly' }]),
      chart,
      h('b', null, 'Stock weight without rebalancing'),
      dchart,
      h('p', { class: 'small muted' }, 'Simulated yearly returns (not real history). Rebalancing does not always win on return. Its job is to keep your risk at the level you chose.'),
    );
    drawChart(chart, { labels: never.map((_, i) => `Yr ${i}`), lines: [{ values: never, color: 'var(--warn)', label: 'Never' }, { values: yearly, color: 'var(--accent)', label: 'Yearly', width: 2 }], height: 200, yFmt: (v) => `$${Math.round(v / 1000)}k` });
    drawChart(dchart, { labels: drift.map((_, i) => `Yr ${i}`), lines: [{ values: drift, color: 'var(--warn)', label: 'Stock weight %' }], hlines: [{ y: s.stocks, color: 'var(--accent)', label: 'TGT' }], height: 130, yFmt: (v) => `${v.toFixed(0)}%` });
  };
  draw();
};

export const candleLab: LabFn = (el) => {
  const s = { o: 50, hi: 55, lo: 46, c: 53 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Open', s.o, (v) => { s.o = v; draw(); }, { prefix: '$', step: 0.5 }),
    numField('High', s.hi, (v) => { s.hi = v; draw(); }, { prefix: '$', step: 0.5 }),
    numField('Low', s.lo, (v) => { s.lo = v; draw(); }, { prefix: '$', step: 0.5 }),
    numField('Close', s.c, (v) => { s.c = v; draw(); }, { prefix: '$', step: 0.5 }),
  );
  const big = h('div');
  const real = h('div');
  const draw = () => {
    const hi = Math.max(s.hi, s.o, s.c);
    const lo = Math.min(s.lo, s.o, s.c);
    const kind = Math.abs(s.c - s.o) < (hi - lo) * 0.1 ? 'Doji: open ≈ close. Indecision.' : s.c > s.o ? 'Bullish: closed above the open.' : 'Bearish: closed below the open.';
    out.replaceChildren(h('div', { class: 'grid g2' }, h('div', null, big, h('p', { class: 'small' }, kind)), h('div', { class: 'small muted' }, h('p', null, `Body: $${Math.min(s.o, s.c)} to $${Math.max(s.o, s.c)}.`), h('p', null, `Upper wick to $${hi}, lower wick to $${lo}.`), h('p', null, `Range: $${(hi - lo).toFixed(2)}.`))), h('h3', null, 'A simulated chart (hover for OHLC)'), real);
    drawChart(big, { labels: ['Your candle'], candles: [{ o: s.o, h: hi, l: lo, c: s.c }], height: 200, yFmt: (v) => v.toFixed(1) });
    const bars = generateBars(9, SIM_INSTRUMENTS[1], 60);
    drawChart(real, { labels: bars.map((_, i) => `Day ${i + 1}`), candles: candlesFromBars(bars), volume: true, height: 220 });
  };
  draw();
};

export const maLab: LabFn = (el) => {
  const s = { sym: 'ACMR', fast: 20, slow: 50, n: 400 };
  const { controls, out } = layout(el);
  controls.append(
    select('Simulated stock', s.sym, SIM_INSTRUMENTS.map((i) => ({ value: i.symbol, label: i.symbol })), (v) => { s.sym = v; draw(); }),
    slider('Fast SMA', s.fast, (v) => { s.fast = v; draw(); }, { min: 2, max: 100 }),
    slider('Slow SMA', s.slow, (v) => { s.slow = v; draw(); }, { min: 5, max: 250, step: 5 }),
  );
  const draw = () => {
    const ds = simulatedDataset(s.sym, s.n);
    const px = closes(ds);
    const f = sma(px, s.fast);
    const sl = sma(px, s.slow);
    const markers: { i: number; price: number; side: 'buy' | 'sell'; label: string }[] = [];
    for (let i = 1; i < px.length; i++) {
      if (f[i - 1] <= sl[i - 1] && f[i] > sl[i]) markers.push({ i, price: px[i], side: 'buy', label: 'Golden cross' });
      if (f[i - 1] >= sl[i - 1] && f[i] < sl[i]) markers.push({ i, price: px[i], side: 'sell', label: 'Death cross' });
    }
    const chart = h('div');
    out.replaceChildren(h('div', { class: 'row' }, h('span', { class: 'data-badge sim' }, `Simulated · ${s.sym}`), h('span', { class: 'small muted' }, `${markers.length} crossovers`)), legend([{ color: '#f5a524', label: `SMA ${s.fast}` }, { color: '#a78bfa', label: `SMA ${s.slow}` }]), chart, h('p', { class: 'small muted' }, 'Count how many crossovers would have "worked" and how many were whipsaws. Remember: this price series is random.'));
    drawChart(chart, { labels: px.map((_, i) => `Day ${i + 1}`), lines: [{ values: px, color: 'var(--text)', label: 'Close', width: 1 }, { values: f, color: '#f5a524', label: `SMA ${s.fast}` }, { values: sl, color: '#a78bfa', label: `SMA ${s.slow}` }], markers, height: 300 });
  };
  draw();
};

export const indicatorLab: LabFn = (el) => {
  const s = { sym: 'ACMR', showRsi: true, showMacd: true, showBb: true };
  const { controls, out } = layout(el);
  const tog = (k: 'showRsi' | 'showMacd' | 'showBb', l: string) => h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: s[k], onchange: (e: Event) => { s[k] = (e.target as HTMLInputElement).checked; draw(); } }), l);
  controls.append(select('Simulated stock', s.sym, SIM_INSTRUMENTS.map((i) => ({ value: i.symbol, label: i.symbol })), (v) => { s.sym = v; draw(); }), tog('showBb', 'Bollinger Bands (20, 2σ)'), tog('showRsi', 'RSI (14)'), tog('showMacd', 'MACD (12, 26, 9)'));
  const draw = () => {
    const ds = simulatedDataset(s.sym, 260);
    const bars = ds.bars.slice(100);
    const px = closes(ds);
    const bb = bollinger(px, 20, 2);
    const r = rsi(px, 14);
    const m = macd(px);
    const cut = <T,>(a: T[]) => a.slice(100);
    const chart = h('div');
    out.replaceChildren(h('span', { class: 'data-badge sim' }, `Simulated · ${s.sym}`), chart);
    drawChart(chart, {
      labels: bars.map((_, i) => `Day ${i + 101}`),
      candles: candlesFromBars(bars),
      bands: s.showBb ? [{ lo: cut(bb.lower), hi: cut(bb.upper), color: 'color-mix(in srgb, var(--accent) 12%, transparent)' }] : [],
      lines: s.showBb ? [{ values: cut(bb.mid), color: 'var(--accent)', label: 'BB mid', width: 1 }, { values: cut(bb.upper), color: 'var(--accent)', label: 'BB upper', width: 0.8, dash: true }, { values: cut(bb.lower), color: 'var(--accent)', label: 'BB lower', width: 0.8, dash: true }] : [],
      panels: [
        ...(s.showRsi ? [{ label: 'RSI 14', series: [{ values: cut(r), color: '#f5a524', label: 'RSI' }], range: [0, 100] as [number, number], guides: [30, 70] }] : []),
        ...(s.showMacd ? [{ label: 'MACD', series: [{ values: cut(m.hist), color: 'var(--muted)', label: 'Hist', type: 'bar' as const }, { values: cut(m.line), color: 'var(--accent)', label: 'MACD' }, { values: cut(m.signal), color: '#f5a524', label: 'Signal' }], guides: [0] }] : []),
      ],
      height: 260,
    });
  };
  draw();
};

export const sizingLab: LabFn = (el) => {
  const s = { account: 10_000, risk: 1, entry: 50, stop: 46, gap: 15 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Account size', s.account, (v) => { s.account = v; draw(); }, { prefix: '$', step: 1000 }),
    slider('Risk per trade', s.risk, (v) => { s.risk = v; draw(); }, { min: 0.25, max: 10, step: 0.25, fmt: (v) => `${v}%` }),
    numField('Entry price', s.entry, (v) => { s.entry = v; draw(); }, { prefix: '$', step: 0.5 }),
    numField('Stop price', s.stop, (v) => { s.stop = v; draw(); }, { prefix: '$', step: 0.5 }),
    slider('Overnight gap scenario', s.gap, (v) => { s.gap = v; draw(); }, { min: 0, max: 50, fmt: (v) => `price opens ${v}% below entry` }),
  );
  const draw = () => {
    const perShare = s.entry - s.stop;
    if (perShare <= 0) {
      out.replaceChildren(h('div', { class: 'callout bad' }, 'For a long trade the stop must be below the entry.'));
      return;
    }
    const dollarRisk = (s.account * s.risk) / 100;
    const shares = Math.floor(dollarRisk / perShare);
    const cost = shares * s.entry;
    const gapPx = s.entry * (1 - s.gap / 100);
    const gapLoss = shares * (s.entry - Math.min(gapPx, s.stop));
    const ds = simulatedDataset('ACMR', 300);
    const a = atr(ds.bars.map((b) => b.high / 100), ds.bars.map((b) => b.low / 100), closes(ds), 14);
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Shares to buy', String(shares)), stat('Position cost', fmtDollars(cost), '', fmtPct(cost / s.account, 1) + ' of account'), stat('Planned risk (1R)', fmtDollars(shares * perShare), 'down'), stat('Loss if it gaps', fmtDollars(gapLoss), 'down', fmtPct(gapLoss / s.account, 1) + ' of account')),
      cost > s.account ? h('div', { class: 'callout warn', style: 'margin-top:10px' }, 'This position costs more than your account. In a cash account, buy fewer shares or widen the stop. Never borrow to fix it.') : null,
      h('table', { class: 'data', style: 'margin-top:12px' }, h('thead', null, h('tr', null, h('th', null, 'Losing streak'), h('th', { class: 'num' }, 'Account left'), h('th', { class: 'num' }, 'Gain needed to recover'))), h('tbody', null, ...[3, 5, 10, 20].map((n) => { const left = (1 - s.risk / 100) ** n; return h('tr', null, h('td', null, `${n} losses in a row`), h('td', { class: 'num' }, fmtPct(left, 1)), h('td', { class: 'num' }, fmtPct(1 / left - 1, 1))); }))),
      h('p', { class: 'small muted' }, `Example of ATR on simulated ACMR: ${(a[299]).toFixed(2)} (about ${fmtPct(a[299] / closes(ds)[299], 1)} of price). A stop 2 × ATR away leaves room for normal daily noise.`),
    );
  };
  draw();
};

export const expectancyLab: LabFn = (el) => {
  const s = { win: 40, rr: 2, cost: 0.05, seed: 1 };
  const { controls, out } = layout(el);
  controls.append(
    slider('Win rate', s.win, (v) => { s.win = v; draw(); }, { min: 5, max: 95, fmt: (v) => `${v}%` }),
    slider('Average win (in R)', s.rr, (v) => { s.rr = v; draw(); }, { min: 0.2, max: 5, step: 0.1, fmt: (v) => `${v.toFixed(1)}R` }),
    slider('Costs per trade (in R)', s.cost, (v) => { s.cost = v; draw(); }, { min: 0, max: 0.5, step: 0.01, fmt: (v) => `${v.toFixed(2)}R` }),
    h('button', { class: 'btn sm', onclick: () => { s.seed++; draw(); } }, '🎲 Re-roll luck'),
  );
  const draw = () => {
    const e = (s.win / 100) * s.rr - (1 - s.win / 100) - s.cost;
    const r = runTradeRisk({ startEquity: 10_000, riskPerTrade: 0.01, winRate: s.win / 100, rewardRisk: s.rr, trades: 100, paths: 5, seed: s.seed, ruinLevel: 0.5, costR: s.cost });
    const chart = h('div');
    const be = 1 / (1 + s.rr);
    out.replaceChildren(h('div', { class: 'stats' }, stat('Expectancy per trade', `${e >= 0 ? '+' : ''}${e.toFixed(3)}R`, e > 0 ? 'up' : 'down'), stat('Break-even win rate (no costs)', fmtPct(be, 1)), stat('After 100 trades (expected)', `${(e * 100).toFixed(1)}R`)), h('b', null, '5 runs of 100 trades, same system, 1% risk each'), chart, h('p', { class: 'small muted' }, 'Costs are subtracted from every trade. Same edge, different luck: some paths look like genius, some like failure.'));
    drawChart(chart, { labels: Array.from({ length: 101 }, (_, i) => `Trade ${i}`), lines: r.samplePaths.map((p, i) => ({ values: p, color: ['#4f8cff', '#22c55e', '#f5a524', '#a78bfa', '#f04f5f'][i], label: `Run ${i + 1}` })), hlines: [{ y: 10_000, color: 'var(--muted)', label: 'Start' }], height: 240, yFmt: (v) => `$${Math.round(v).toLocaleString()}` });
  };
  draw();
};

export const randomLab: LabFn = (el) => {
  let seed = 100;
  let revealed = false;
  const { controls, out } = layout(el);
  controls.append(
    h('p', { class: 'small' }, 'Every chart below is pure randomness: a coin-flip random walk. Look for "support", "resistance", "breakouts" and "head and shoulders". Then reveal what happened next.'),
    h('button', { class: 'btn', onclick: () => { seed++; revealed = false; draw(); } }, '🎲 New random chart'),
    h('button', { class: 'btn primary', onclick: () => { revealed = true; draw(); } }, '👀 Reveal next 60 days'),
  );
  const draw = () => {
    const rng = mulberry32(seed);
    const px: number[] = [100];
    for (let i = 1; i < 260; i++) px.push(px[i - 1] * Math.exp(0.02 * randn(rng)));
    const shown = revealed ? px : px.slice(0, 200);
    const chart = h('div');
    out.replaceChildren(h('div', { class: 'flip-card' }, h('div', { class: 'row between' }, h('span', { class: 'data-badge sim' }, 'Random walk'), revealed ? h('span', { class: 'pill' }, 'Revealed') : h('span', { class: 'pill warn' }, 'What happens next?')), chart), revealed ? h('div', { class: 'callout', style: 'margin-top:10px' }, 'Whatever the "pattern" seemed to predict, the next 60 days were equally random. Each step had a 50/50 chance either way.') : null);
    drawChart(chart, { labels: shown.map((_, i) => `Day ${i + 1}`), lines: [{ values: shown, color: 'var(--accent)', label: 'Price', width: 1.6 }], vlines: revealed ? [{ i: 199, label: 'You were here', color: 'var(--warn)' }] : [], padRight: revealed ? 0 : 60, hiddenLabel: '?', height: 260 });
  };
  draw();
};
