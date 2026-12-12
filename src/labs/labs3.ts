// Labs for Level 5 (Quant) and Level 6 (Safety).
import { backtest, DEFAULT_COSTS, optimizeOnTrain } from '../core/backtest';
import type { Dataset } from '../core/data';
import { closes, dateLabel, loadRealDatasets, simulatedDataset } from '../core/data';
import { accuracy, baselineAccuracy, makeFeatures, trainLogistic } from '../core/ml';
import { fmtDollars, fmtPct } from '../core/money';
import { mulberry32, randn } from '../core/sim';
import { annualizedVol, drawdownSeries, histogram, logReturns, maxDrawdown, mean, ols, sharpe, simpleReturns, stdev } from '../core/stats';
import { inlineBadge } from '../ui/badge';
import { drawChart, histogramSvg, legend, scatterSvg, xyPlot } from '../ui/charts';
import { datasetPicker } from '../ui/datasetPicker';
import { h, numField, select, slider, stat } from '../ui/dom';
import type { LabFn } from './index';
import { layout } from './util';

export const returnsLab: LabFn = (el) => {
  let ds: Dataset = simulatedDataset('ACMR', 756);
  const { controls, out } = layout(el);
  const draw = () => {
    controls.replaceChildren(datasetPicker(ds.id, (d) => { ds = d; draw(); }), inlineBadge(ds));
    const px = closes(ds);
    const sr = simpleReturns(px);
    const lr = logReturns(px);
    const years = sr.length / 252;
    const total = px[px.length - 1] / px[0] - 1;
    const arith = mean(sr) * 252;
    const geo = (1 + total) ** (1 / years) - 1;
    const sumLog = lr.reduce((s, x) => s + x, 0);
    const pct = sr.map((x) => x * 100);
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Total return', fmtPct(total, 1), total >= 0 ? 'up' : 'down'), stat('Sum of log returns', sumLog.toFixed(4), '', `e^sum − 1 = ${fmtPct(Math.exp(sumLog) - 1, 1)}`), stat('Arithmetic mean × 252', fmtPct(arith, 2)), stat('Geometric (CAGR)', fmtPct(geo, 2)), stat('Volatility drag', fmtPct(arith - geo, 2), 'down', `≈ σ²/2 = ${fmtPct(annualizedVol(sr) ** 2 / 2, 2)}`)),
      h('h3', null, 'Histogram of daily simple returns (%)'),
      histogramSvg(histogram(pct, 50), { xFmt: (v) => `${v.toFixed(1)}%` }),
      h('p', { class: 'small muted' }, 'Notice: the sum of log returns gives the exact total return via e^sum − 1. The geometric return is lower than the arithmetic mean, by roughly half the variance.'),
    );
  };
  draw();
};

export const riskLab: LabFn = (el) => {
  let ds: Dataset = simulatedDataset('NOVA', 1260);
  const { controls, out } = layout(el);
  const draw = () => {
    controls.replaceChildren(datasetPicker(ds.id, (d) => { ds = d; draw(); }), inlineBadge(ds));
    const px = closes(ds);
    const r = simpleReturns(px);
    const sd = stdev(r);
    const m = mean(r);
    const dd = drawdownSeries(px).map((x) => x * 100);
    const chart = h('div');
    const big = r.filter((x) => Math.abs(x - m) > 4 * sd).length;
    const normal = (x: number) => Math.exp(-((x - m * 100) ** 2) / (2 * (sd * 100) ** 2)) / (sd * 100 * Math.sqrt(2 * Math.PI));
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Annualized volatility', fmtPct(annualizedVol(r), 1)), stat('Max drawdown', fmtPct(-maxDrawdown(px), 1), 'down'), stat('Sharpe (rf = 0)', sharpe(r).toFixed(2)), stat('Days beyond 4σ', String(big), '', `normal model expects ≈ ${(r.length * 0.0000633).toFixed(2)}`)),
      h('h3', null, 'Price and underwater (drawdown) chart'),
      chart,
      h('h3', null, 'Daily returns vs. a normal curve'),
      histogramSvg(histogram(r.map((x) => x * 100), 60), { xFmt: (v) => `${v.toFixed(1)}%`, overlay: normal }),
      h('p', { class: 'small muted' }, ds.kind === 'simulated' ? 'The simulator adds rare jumps, so you should see more extreme days than the normal curve predicts. Real data usually shows this "fat tail" too.' : 'Compare the tails of the histogram with the yellow normal curve.'),
    );
    drawChart(chart, { labels: px.map((_, i) => dateLabel(ds, i)), lines: [{ values: px, color: 'var(--accent)', label: 'Price', width: 1.4 }], panels: [{ label: 'Drawdown %', series: [{ values: dd, color: 'var(--down)', label: 'Drawdown %', type: 'area' }], height: 100 }], height: 200 });
  };
  draw();
};

export const betaLab: LabFn = (el) => {
  const s = { trueBeta: 1.3, idio: 1.5, days: 500, seed: 4, mode: 'synthetic' as 'synthetic' | 'real', stockId: '', marketId: '' };
  const { controls, out } = layout(el);
  const draw = () => {
    const reals = loadRealDatasets();
    controls.replaceChildren(
      reals.length >= 2 ? select('Data', s.mode, [{ value: 'synthetic', label: 'Simulated (you set the true β)' }, { value: 'real', label: 'Two of your real datasets' }], (v) => { s.mode = v; draw(); }) : h('div', { class: 'small muted' }, 'Load two real datasets (e.g. a stock and SPY) on the Data page to regress real returns.'),
      ...(s.mode === 'synthetic'
        ? [slider('True beta', s.trueBeta, (v) => { s.trueBeta = v; draw(); }, { min: -0.5, max: 2.5, step: 0.1, fmt: (v) => v.toFixed(1) }), slider('Company-specific noise (daily %)', s.idio, (v) => { s.idio = v; draw(); }, { min: 0, max: 4, step: 0.1, fmt: (v) => `${v.toFixed(1)}%` }), slider('Days of data', s.days, (v) => { s.days = v; draw(); }, { min: 20, max: 1500, step: 20 }), h('button', { class: 'btn sm', onclick: () => { s.seed++; draw(); } }, '🎲 New sample')]
        : [select('Stock (y)', s.stockId || reals[0].id, reals.map((d) => ({ value: d.id, label: d.symbol })), (v) => { s.stockId = v; draw(); }), select('Market (x)', s.marketId || reals[1].id, reals.map((d) => ({ value: d.id, label: d.symbol })), (v) => { s.marketId = v; draw(); })]),
    );
    let xs: number[] = [];
    let ys: number[] = [];
    let label: HTMLElement;
    if (s.mode === 'real' && reals.length >= 2) {
      const a = reals.find((d) => d.id === (s.stockId || reals[0].id))!;
      const b = reals.find((d) => d.id === (s.marketId || reals[1].id))!;
      const mapB = new Map(b.dates!.map((d, i) => [d, b.bars[i].close]));
      const common: [number, number][] = [];
      a.dates!.forEach((d, i) => { const bc = mapB.get(d); if (bc) common.push([a.bars[i].close, bc]); });
      for (let i = 1; i < common.length; i++) {
        ys.push((common[i][0] / common[i - 1][0] - 1) * 100);
        xs.push((common[i][1] / common[i - 1][1] - 1) * 100);
      }
      label = h('span', { class: 'data-badge real' }, `Real · ${a.symbol} vs ${b.symbol} · ${xs.length} common days`);
    } else {
      const mkt = simpleReturns(closes(simulatedDataset('SIMX', s.days + 1)));
      const rng = mulberry32(s.seed);
      xs = mkt.map((x) => x * 100);
      ys = xs.map((x) => 0.01 + s.trueBeta * x + s.idio * randn(rng));
      label = h('span', { class: 'data-badge sim' }, `Simulated · stock = ${s.trueBeta.toFixed(1)} × SIMX + noise`);
    }
    if (xs.length < 3) {
      out.replaceChildren(h('div', { class: 'callout bad' }, 'Not enough overlapping dates.'));
      return;
    }
    const fit = ols(xs, ys);
    out.replaceChildren(
      label,
      h('div', { class: 'stats', style: 'margin:10px 0' }, stat('Estimated β', fit.beta.toFixed(3), '', s.mode === 'synthetic' ? `true β = ${s.trueBeta.toFixed(1)}` : ''), stat('α (daily %)', fit.alpha.toFixed(4)), stat('R²', fit.r2.toFixed(3))),
      scatterSvg(xs, ys, { line: { a: fit.alpha, b: fit.beta }, xLabel: 'Market daily return % →', yLabel: '↑ Stock daily return %' }),
      h('p', { class: 'small muted' }, 'With few days or lots of noise, the estimated β can be far from the truth. Try 20 days with high noise, then 1,500 days.'),
    );
  };
  draw();
};

export const mlLab: LabFn = (el) => {
  let ds: Dataset = simulatedDataset('SIMX', 2520);
  const s = { lags: 5, epochs: 200, split: 70 };
  const { controls, out } = layout(el);
  const draw = () => {
    controls.replaceChildren(
      datasetPicker(ds.id, (d) => { ds = d; draw(); }),
      inlineBadge(ds),
      slider('Lagged returns used as features', s.lags, (v) => { s.lags = v; }, { min: 1, max: 20 }),
      slider('Training epochs', s.epochs, (v) => { s.epochs = v; }, { min: 10, max: 1000, step: 10 }),
      slider('Training share (chronological)', s.split, (v) => { s.split = v; }, { min: 40, max: 90, step: 5, fmt: (v) => `${v}%` }),
      h('button', { class: 'btn primary', onclick: train }, '▶ Train model'),
    );
    train();
  };
  const train = () => {
    const { X, y } = makeFeatures(simpleReturns(closes(ds)), s.lags);
    const n = Math.floor(X.length * (s.split / 100));
    const m = trainLogistic(X.slice(0, n), y.slice(0, n), s.epochs, 0.05);
    const trainAcc = accuracy(m, X.slice(0, n), y.slice(0, n));
    const testAcc = accuracy(m, X.slice(n), y.slice(n));
    const base = baselineAccuracy(y.slice(0, n), y.slice(n));
    const se = Math.sqrt(0.25 / Math.max(1, X.length - n));
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Training accuracy', fmtPct(trainAcc, 1)), stat('Test accuracy', fmtPct(testAcc, 1), testAcc > base + 2 * se ? 'up' : ''), stat('Baseline ("always the majority")', fmtPct(base, 1)), stat('Noise band (±2 SE)', `±${fmtPct(2 * se, 1)}`)),
      h('div', { class: `callout ${testAcc > base + 2 * se ? 'good' : ''}`, style: 'margin-top:10px' }, testAcc > base + 2 * se ? 'The model beat the baseline by more than the noise band on test data. Before trusting it: would it survive trading costs, and would it hold in another period?' : 'The model does not beat the baseline by more than random noise. That is the normal result for daily stock returns.'),
      h('h3', null, 'Learned weights (per lagged return)'),
      xyPlot([{ pts: m.w.map((w, i) => [i + 1, w] as [number, number]), color: 'var(--accent)', label: 'weight' }], { zeroLine: true, height: 180, xFmt: (v) => `lag ${v.toFixed(0)}`, yFmt: (v) => v.toFixed(3) }),
    );
  };
  draw();
};

export const backtestMini: LabFn = (el) => {
  const s = { sym: 'ACMR', fast: 20, slow: 100, costs: true };
  const { controls, out } = layout(el);
  controls.append(
    select('Simulated stock', s.sym, ['SIMX', 'ACMR', 'BLUF', 'NOVA'].map((v) => ({ value: v, label: v })), (v) => { s.sym = v; draw(); }),
    slider('Fast SMA', s.fast, (v) => { s.fast = v; draw(); }, { min: 2, max: 100 }),
    slider('Slow SMA', s.slow, (v) => { s.slow = v; draw(); }, { min: 10, max: 300, step: 5 }),
    h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: s.costs, onchange: (e: Event) => { s.costs = (e.target as HTMLInputElement).checked; draw(); } }), 'Include trading costs (5 bp spread + 5 bp slippage)'),
    h('a', { class: 'btn', href: '#/backtest' }, 'Open the full Backtester →'),
  );
  const draw = () => {
    const ds = simulatedDataset(s.sym, 1500);
    const r = backtest(closes(ds), { kind: 'sma_cross', params: { fast: s.fast, slow: s.slow } }, { initial: 10_000, costs: s.costs ? DEFAULT_COSTS : { spreadBps: 0, slippageBps: 0, commission: 0 }, trainFraction: 0.7 });
    const chart = h('div');
    out.replaceChildren(h('div', { class: 'stats' }, stat('Strategy', fmtDollars(r.equity.at(-1)!, 0), r.equity.at(-1)! > r.buyHold.at(-1)! ? 'up' : 'down'), stat('Buy & hold', fmtDollars(r.buyHold.at(-1)!, 0)), stat('Trades', String(r.all.strategy.trades)), stat('Costs paid', fmtDollars(r.all.strategy.costsPaid, 0), 'down')), legend([{ color: 'var(--accent)', label: 'SMA strategy' }, { color: 'var(--muted)', label: 'Buy & hold' }]), chart);
    drawChart(chart, { labels: r.equity.map((_, i) => `Day ${i + 1}`), lines: [{ values: r.equity, color: 'var(--accent)', label: 'Strategy', width: 2 }, { values: r.buyHold, color: 'var(--muted)', label: 'Buy & hold', dash: true }], vlines: [{ i: r.splitIndex, label: 'test →', color: 'var(--warn)' }], height: 240, yFmt: (v) => `$${Math.round(v).toLocaleString()}` });
  };
  draw();
};

export const overfitLab: LabFn = (el) => {
  let seed = 11;
  let lookahead = false;
  const { controls, out } = layout(el);
  controls.append(
    h('p', { class: 'small' }, 'Data: a pure random walk (no edge exists). Step 1 searches 400 SMA settings on the first 60% and keeps the best. Step 2 shows that setting on the unseen 40%.'),
    h('button', { class: 'btn', onclick: () => { seed++; draw(); } }, '🎲 New random walk'),
    h('label', { class: 'row small', style: 'color:var(--down)' }, h('input', { type: 'checkbox', onchange: (e: Event) => { lookahead = (e.target as HTMLInputElement).checked; draw(); } }), '🐞 Turn on lookahead bug'),
  );
  const draw = () => {
    const rng = mulberry32(seed);
    const px = [100];
    for (let i = 1; i < 1500; i++) px.push(px[i - 1] * Math.exp(0.0002 + 0.012 * randn(rng)));
    const opts = { initial: 10_000, costs: DEFAULT_COSTS, trainFraction: 0.6 };
    const o = optimizeOnTrain(px, 'sma_cross', opts, 400);
    const r = backtest(px, o.best, { ...opts, lookahead });
    const chart = h('div');
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Best training Sharpe', r.train.strategy.sharpe.toFixed(2), 'up', `fast ${o.best.params.fast}, slow ${o.best.params.slow}`), stat('Same rule, test Sharpe', r.test.strategy.sharpe.toFixed(2), r.test.strategy.sharpe < r.train.strategy.sharpe ? 'down' : 'up'), stat('Buy & hold test Sharpe', r.test.buyHold.sharpe.toFixed(2))),
      lookahead ? h('div', { class: 'callout bad', style: 'margin-top:10px' }, 'With the lookahead bug, the strategy "knows" each day\'s move before trading it. Look at that curve. Real profits never look like this.') : h('div', { class: 'callout', style: 'margin-top:10px' }, 'The training result was the best of 400 tries on randomness. On fresh data, the "edge" usually shrinks toward zero or below. That shrinkage is overfitting.'),
      legend([{ color: 'var(--accent)', label: 'Optimized strategy' }, { color: 'var(--muted)', label: 'Buy & hold' }]),
      chart,
    );
    drawChart(chart, { labels: px.map((_, i) => `Day ${i + 1}`), lines: [{ values: r.equity, color: 'var(--accent)', label: 'Strategy', width: 2 }, { values: r.buyHold, color: 'var(--muted)', label: 'Buy & hold', dash: true }], shades: [{ from: 0, to: r.splitIndex, color: 'color-mix(in srgb, var(--accent) 6%, transparent)', label: 'TRAINING (optimized here)' }, { from: r.splitIndex, to: px.length - 1, color: 'color-mix(in srgb, var(--warn) 7%, transparent)', label: 'TEST' }], height: 260, yFmt: (v) => `$${Math.round(v).toLocaleString()}` });
  };
  draw();
};

export const biasLab: LabFn = (el) => {
  const qs = [
    { a: 'A sure gain of $500', b: 'A 50% chance to gain $1,000, else nothing', frame: 'gain' },
    { a: 'A sure loss of $500', b: 'A 50% chance to lose $1,000, else nothing', frame: 'loss' },
    { a: 'Sell your stock that is UP 20% to lock in the gain', b: 'Sell your stock that is DOWN 20% and move on', frame: 'disp' },
    { a: 'Flip a coin: heads win $150, tails lose $100', b: 'Do not play', frame: 'mixed' },
  ];
  const picks: (string | null)[] = qs.map(() => null);
  const box = h('div', { class: 'stack' });
  el.append(box);
  const draw = () => {
    box.replaceChildren(
      ...qs.map((q, i) => h('div', { class: 'card tight' }, h('b', null, `${i + 1}. Which do you choose?`), h('div', { class: 'row', style: 'margin-top:8px' }, ...(['a', 'b'] as const).map((k) => h('button', { class: `btn sm ${picks[i] === k ? 'primary' : ''}`, onclick: () => { picks[i] = k; draw(); } }, q[k]))))),
      picks.every((p) => p)
        ? h(
            'div',
            { class: 'callout' },
            h('b', null, 'What your answers suggest'),
            h('ul', null,
              h('li', null, picks[0] === 'a' && picks[1] === 'b' ? 'Q1–2: you took the sure thing for gains but gambled to avoid a loss. This is the classic pattern (prospect theory): the same 50/50 bet feels different depending on framing.' : 'Q1–2: you were consistent across the gain and loss framing. Many people are not.'),
              h('li', null, picks[2] === 'a' ? 'Q3: selling the winner and keeping the loser is the disposition effect. Ask instead: "Would I buy each of these today at this price?"' : 'Q3: you cut the loser. Taxes aside, that avoids the disposition effect.'),
              h('li', null, picks[3] === 'b' ? 'Q4: you refused a bet with positive expected value (+$25). That is loss aversion: a $100 loss feels bigger than a $150 gain. (Declining can still be wise if you cannot afford the loss.)' : 'Q4: you took a positive-expectancy bet. Over many repetitions, that is what wins, if you can survive the losses.'),
            ),
          )
        : h('div', { class: 'small muted' }, 'Answer all four to see the analysis. There are no "wrong" answers here; it is about noticing your instincts.'),
    );
  };
  draw();
};

export const scamLab: LabFn = (el) => {
  const msgs = [
    { t: '🚀 Our AI trading bot made members 30% PER MONTH guaranteed! Only 5 spots left, send USDT to join today.', scam: true, why: 'Guaranteed high returns, urgency, crypto payment.' },
    { t: 'Your brokerage: Your quarterly statement is available. Log in through our app or website to view it.', scam: false, why: 'No link, no urgency, no request for money or codes. Still, open the app yourself rather than any link.' },
    { t: 'Hi! Wrong number, sorry 😊 ... By the way, my uncle is a fund manager and I make $5k a week on his platform. Want me to show you?', scam: true, why: 'Classic relationship ("pig butchering") opener from a stranger.' },
    { t: 'Hot tip: tiny stock $XYZQ is about to 10x on a secret merger. Buy before Monday! Join our group for more.', scam: true, why: 'Pump-and-dump pattern: secret info, small stock, urgency, a group.' },
    { t: 'To withdraw your $48,000 profit, please first pay a 15% "tax clearance" fee.', scam: true, why: 'Real brokers never make you pay to receive your own money.' },
    { t: 'An index fund\'s prospectus lists its holdings, an expense ratio of 0.04%, and warns that you can lose money.', scam: false, why: 'Disclosure of risks and fees is what legitimate products do.' },
  ];
  const ans: (boolean | null)[] = msgs.map(() => null);
  const box = h('div', { class: 'stack' });
  el.append(box);
  const draw = () => {
    const done = ans.filter((a) => a != null).length;
    const right = ans.filter((a, i) => a === msgs[i].scam).length;
    box.replaceChildren(
      ...msgs.map((m, i) =>
        h('div', null,
          h('div', { class: 'scam-msg' }, m.t),
          ans[i] == null
            ? h('div', { class: 'row' }, h('button', { class: 'btn sm sell', onclick: () => { ans[i] = true; draw(); } }, '🚩 Likely scam'), h('button', { class: 'btn sm buy', onclick: () => { ans[i] = false; draw(); } }, '✓ Looks legitimate'))
            : h('div', { class: `callout ${ans[i] === m.scam ? 'good' : 'bad'}` }, `${ans[i] === m.scam ? 'Correct.' : 'Not quite.'} ${m.scam ? 'Scam' : 'Legitimate'}: ${m.why}`),
        ),
      ),
      done === msgs.length ? h('div', { class: 'callout' }, h('b', null, `${right}/${msgs.length} correct. `), 'When in doubt: stop, verify registration on FINRA BrokerCheck, and never send money or codes in response to a message.') : null,
    );
  };
  draw();
};

export const marginLab: LabFn = (el) => {
  const s = { cash: 5000, lev: 2, maint: 25, price: 50, now: 50, rate: 10, days: 90 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Your cash', s.cash, (v) => { s.cash = v; draw(); }, { prefix: '$', step: 500 }),
    slider('Leverage', s.lev, (v) => { s.lev = v; draw(); }, { min: 1, max: 4, step: 0.1, fmt: (v) => `${v.toFixed(1)}×` }),
    slider('Maintenance requirement', s.maint, (v) => { s.maint = v; draw(); }, { min: 25, max: 50, fmt: (v) => `${v}%` }),
    numField('Buy price', s.price, (v) => { s.price = v; draw(); }, { prefix: '$', step: 1 }),
    slider('Price now', s.now, (v) => { s.now = v; draw(); }, { min: 0, max: 100, step: 0.5, fmt: (v) => `$${v.toFixed(2)}` }),
    slider('Margin interest rate', s.rate, (v) => { s.rate = v; draw(); }, { min: 0, max: 15, step: 0.5, fmt: (v) => `${v}%/yr` }),
    slider('Days held', s.days, (v) => { s.days = v; draw(); }, { min: 1, max: 365 }),
  );
  const draw = () => {
    const pos = s.cash * s.lev;
    const loan = pos - s.cash;
    const shares = pos / s.price;
    const interest = (loan * s.rate * s.days) / 36500;
    const val = shares * s.now;
    const equity = val - loan - interest;
    const eqPct = val > 0 ? equity / val : -1;
    const callPrice = loan / (shares * (1 - s.maint / 100));
    const pts: [number, number][] = [];
    const unl: [number, number][] = [];
    for (let p = 0; p <= 2 * s.price; p += s.price / 40) {
      pts.push([p, ((shares * p - loan - interest) / s.cash - 1) * 100]);
      unl.push([p, ((s.cash / s.price) * p / s.cash - 1) * 100]);
    }
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Position', fmtDollars(pos, 0)), stat('Loan', fmtDollars(loan, 0)), stat('Interest so far', fmtDollars(interest), 'down'), stat('Your equity', fmtDollars(equity), equity >= s.cash ? 'up' : 'down', `${fmtPct(equity / s.cash - 1, 1, true)} on your cash`), stat('Equity / position', fmtPct(eqPct, 1), eqPct < s.maint / 100 ? 'down' : ''), stat('Margin call below', loan > 0 ? `$${callPrice.toFixed(2)}` : 'n/a', 'down')),
      equity < 0 ? h('div', { class: 'callout bad', style: 'margin-top:10px' }, `You owe the broker ${fmtDollars(-equity)} beyond everything you put in.`) : eqPct < s.maint / 100 && loan > 0 ? h('div', { class: 'callout bad', style: 'margin-top:10px' }, 'MARGIN CALL: deposit cash or the broker may sell your shares now, at this low price.') : null,
      h('h3', null, 'Return on your cash vs. stock price'),
      xyPlot([{ pts, color: 'var(--down)', label: 'With margin' }, { pts: unl, color: 'var(--muted)', label: 'Cash only', dash: true }], { zeroLine: true, xFmt: (v) => `$${v.toFixed(0)}`, yFmt: (v) => `${v.toFixed(0)}%`, vline: loan > 0 ? [{ x: callPrice, label: 'margin call', color: 'var(--warn)' }] : [] }),
      legend([{ color: 'var(--down)', label: 'With margin' }, { color: 'var(--muted)', label: 'Cash only', dash: true }]),
    );
  };
  draw();
};

export const shortLab: LabFn = (el) => {
  const s = { entry: 40, shares: 100, fee: 5, days: 60 };
  const { controls, out } = layout(el);
  controls.append(
    numField('Entry price', s.entry, (v) => { s.entry = v; draw(); }, { prefix: '$', step: 1 }),
    numField('Shares', s.shares, (v) => { s.shares = v; draw(); }, { step: 10 }),
    slider('Borrow fee', s.fee, (v) => { s.fee = v; draw(); }, { min: 0, max: 100, fmt: (v) => `${v}%/yr` }),
    slider('Days held', s.days, (v) => { s.days = v; draw(); }, { min: 1, max: 365 }),
  );
  const draw = () => {
    const fee = (s.entry * s.shares * s.fee * s.days) / 36500;
    const longPts: [number, number][] = [];
    const shortPts: [number, number][] = [];
    for (let p = 0; p <= s.entry * 4; p += s.entry / 20) {
      longPts.push([p, (p - s.entry) * s.shares]);
      shortPts.push([p, (s.entry - p) * s.shares - fee]);
    }
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Max short gain', fmtDollars(s.entry * s.shares - fee), 'up', 'if price goes to $0'), stat('Short loss if price doubles', fmtDollars(-(s.entry * s.shares) - fee), 'down'), stat('Short loss if price 4×', fmtDollars(-3 * s.entry * s.shares - fee), 'down'), stat('Borrow fee', fmtDollars(fee), 'down')),
      xyPlot([{ pts: longPts, color: 'var(--up)', label: 'Long' }, { pts: shortPts, color: 'var(--down)', label: 'Short' }], { zeroLine: true, xFmt: (v) => `$${v.toFixed(0)}`, yFmt: (v) => `$${Math.round(v).toLocaleString()}`, vline: [{ x: s.entry, label: 'entry', color: 'var(--muted)' }] }),
      legend([{ color: 'var(--up)', label: 'Long (buy)' }, { color: 'var(--down)', label: 'Short' }]),
      h('p', { class: 'small muted' }, 'The chart stops at 4× the entry price, but the short line keeps going down forever.'),
    );
  };
  draw();
};

export const optionsLab: LabFn = (el) => {
  const s = { type: 'call' as 'call' | 'put', side: 'buy' as 'buy' | 'sell', strike: 100, premium: 4, contracts: 1 };
  const { controls, out } = layout(el);
  controls.append(
    select('Option type', s.type, [{ value: 'call', label: 'Call (right to buy)' }, { value: 'put', label: 'Put (right to sell)' }], (v) => { s.type = v; draw(); }),
    select('You', s.side, [{ value: 'buy', label: 'Buy (pay premium)' }, { value: 'sell', label: 'Sell / write (receive premium)' }], (v) => { s.side = v; draw(); }),
    numField('Strike', s.strike, (v) => { s.strike = v; draw(); }, { prefix: '$', step: 1 }),
    numField('Premium per share', s.premium, (v) => { s.premium = v; draw(); }, { prefix: '$', step: 0.25 }),
    numField('Contracts (×100 shares)', s.contracts, (v) => { s.contracts = Math.max(1, Math.round(v)); draw(); }, { step: 1 }),
  );
  const draw = () => {
    const mult = 100 * s.contracts;
    const pay = (S: number) => {
      const intrinsic = s.type === 'call' ? Math.max(S - s.strike, 0) : Math.max(s.strike - S, 0);
      const buyer = (intrinsic - s.premium) * mult;
      return s.side === 'buy' ? buyer : -buyer;
    };
    const pts: [number, number][] = [];
    for (let S = 0; S <= s.strike * 2; S += s.strike / 50) pts.push([S, pay(S)]);
    const be = s.type === 'call' ? s.strike + s.premium : s.strike - s.premium;
    const maxLoss = s.side === 'buy' ? -s.premium * mult : s.type === 'call' ? -Infinity : -(s.strike - s.premium) * mult;
    const maxGain = s.side === 'sell' ? s.premium * mult : s.type === 'call' ? Infinity : (s.strike - s.premium) * mult;
    out.replaceChildren(
      h('div', { class: 'stats' }, stat('Premium', fmtDollars(s.premium * mult), s.side === 'buy' ? 'down' : 'up', s.side === 'buy' ? 'you pay' : 'you receive'), stat('Break-even stock price', `$${be.toFixed(2)}`), stat('Max gain', Number.isFinite(maxGain) ? fmtDollars(maxGain) : 'Unlimited', 'up'), stat('Max loss', Number.isFinite(maxLoss) ? fmtDollars(maxLoss) : 'UNLIMITED', 'down')),
      xyPlot([{ pts, color: 'var(--accent)', label: 'P&L at expiration' }], { zeroLine: true, xFmt: (v) => `$${v.toFixed(0)}`, yFmt: (v) => `$${Math.round(v).toLocaleString()}`, vline: [{ x: s.strike, label: 'strike', color: 'var(--muted)' }, { x: be, label: 'break-even', color: 'var(--warn)' }] }),
      h('p', { class: 'small muted' }, 'Profit/loss at expiration only. Before expiration, option prices also depend on time left and volatility. Selling an uncovered call has unlimited risk.'),
    );
  };
  draw();
};
