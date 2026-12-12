import type { Cleanup } from '../main';
import type { BacktestResult, Costs, SegmentStats, StrategyKind, StrategySpec } from '../core/backtest';
import { backtest, DEFAULT_COSTS, optimizeOnTrain, STRATEGY_INFO } from '../core/backtest';
import type { Dataset } from '../core/data';
import { closes, dateLabel, simulatedDataset } from '../core/data';
import { fmtDollars, fmtPct } from '../core/money';
import { inlineBadge, setDataBadge } from '../ui/badge';
import { drawChart, legend, scatterSvg } from '../ui/charts';
import { h, numField, select, slider } from '../ui/dom';
import { datasetPicker } from '../ui/datasetPicker';
import { getState, toast, update } from '../ui/store';

export function backtestPage(root: HTMLElement): Cleanup {
  let ds: Dataset = simulatedDataset('SIMX');
  let spec: StrategySpec = { kind: 'sma_cross', params: defaults('sma_cross') };
  let costs: Costs = { ...DEFAULT_COSTS };
  let trainFraction = 0.7;
  let initial = 10_000;
  let lookahead = false;
  let result: BacktestResult | null = null;
  let opt: ReturnType<typeof optimizeOnTrain> | null = null;

  const controls = h('div', { class: 'card stack' });
  const out = h('div', { class: 'stack' });
  root.append(
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Backtester'), h('p', null, 'Test a trading rule on past data against buy-and-hold, with trading costs, and a training period kept separate from an unseen test period.'))),
    h('div', { class: 'lab-grid wide' }, controls, out),
  );

  function defaults(k: StrategyKind) {
    return Object.fromEntries(STRATEGY_INFO[k].params.map((p) => [p.key, p.def]));
  }

  function drawControls() {
    setDataBadge(ds);
    const info = STRATEGY_INFO[spec.kind];
    controls.replaceChildren(
      datasetPicker(ds.id, (d) => { ds = d; result = null; opt = null; drawControls(); run(); }),
      inlineBadge(ds),
      select<StrategyKind>('Strategy', spec.kind, (Object.keys(STRATEGY_INFO) as StrategyKind[]).filter((k) => k !== 'buy_hold').map((k) => ({ value: k, label: STRATEGY_INFO[k].label })), (k) => {
        spec = { kind: k, params: defaults(k) };
        opt = null;
        drawControls();
        run();
      }),
      h('div', { class: 'small muted' }, info.explain),
      ...info.params.map((p) => slider(p.label, spec.params[p.key], (v) => { spec.params[p.key] = v; run(); }, { min: p.min, max: p.max, step: p.step })),
      h('hr', { style: 'border:0;border-top:1px solid var(--line);width:100%' }),
      h('b', null, 'Trading costs (per trade)'),
      h('div', { class: 'row2', style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px' }, numField('Half-spread', costs.spreadBps, (v) => { costs.spreadBps = Math.max(0, v); run(); }, { suffix: 'bp', step: 1 }), numField('Slippage', costs.slippageBps, (v) => { costs.slippageBps = Math.max(0, v); run(); }, { suffix: 'bp', step: 1 })),
      numField('Commission', costs.commission, (v) => { costs.commission = Math.max(0, v); run(); }, { prefix: '$', step: 0.5 }),
      numField('Starting capital', initial, (v) => { initial = Math.max(100, v); run(); }, { prefix: '$', step: 1000 }),
      slider('Training data', trainFraction * 100, (v) => { trainFraction = v / 100; run(); }, { min: 30, max: 90, step: 5, fmt: (v) => `${v}% train / ${100 - v}% test` }),
      h(
        'label',
        { class: 'row small', style: 'color:var(--down)' },
        h('input', { type: 'checkbox', checked: lookahead, onchange: (e: Event) => { lookahead = (e.target as HTMLInputElement).checked; run(); } }),
        '🐞 Lookahead bug (demo: trade on the same close the signal uses)',
      ),
      h('button', { class: 'btn primary', onclick: () => run(true) }, '▶ Run backtest'),
      h('button', { class: 'btn', onclick: optimize }, '🔍 Optimize on training data'),
      h('div', { class: 'small muted' }, 'Optimize tries up to 400 parameter combinations on the training data only, keeps the best Sharpe, and then shows you how it did on the test data.'),
    );
  }

  function optimize() {
    if (lookahead) return toast('Turn off the lookahead bug first.', 'error');
    opt = optimizeOnTrain(closes(ds), spec.kind, { initial, costs, trainFraction });
    spec = { ...opt.best, params: { ...opt.best.params } };
    drawControls();
    run(true);
    toast(`Tried ${opt.tried.length} combinations on training data.`, 'info');
  }

  function run(explicit = false) {
    try {
      result = backtest(closes(ds), spec, { initial, costs, trainFraction, lookahead });
    } catch (e) {
      out.replaceChildren(h('div', { class: 'callout bad' }, String((e as Error).message)));
      return;
    }
    if (explicit && costs.spreadBps + costs.slippageBps + costs.commission > 0 && !lookahead && !getState().flags.backtestRun) update((s) => (s.flags.backtestRun = true));
    render();
  }

  function row(name: string, a: SegmentStats, b: SegmentStats) {
    const cell = (v: string, better: boolean | null) => h('td', { class: `num ${better == null ? '' : better ? 'up' : 'down'}` }, v);
    return [
      h('tr', null, h('td', { rowspan: 2 }, h('b', null, name)), h('td', null, 'Strategy'), cell(fmtPct(a.totalReturn, 1), a.totalReturn > b.totalReturn), cell(fmtPct(a.cagr, 1), null), cell(fmtPct(a.vol, 1), null), cell(a.sharpe.toFixed(2), a.sharpe > b.sharpe), cell(fmtPct(-a.maxDrawdown, 1), a.maxDrawdown < b.maxDrawdown), cell(String(a.trades), null), cell(fmtPct(a.exposure, 0), null), cell(fmtDollars(a.costsPaid, 0), null)),
      h('tr', null, h('td', { class: 'muted' }, 'Buy & hold'), cell(fmtPct(b.totalReturn, 1), null), cell(fmtPct(b.cagr, 1), null), cell(fmtPct(b.vol, 1), null), cell(b.sharpe.toFixed(2), null), cell(fmtPct(-b.maxDrawdown, 1), null), cell(String(b.trades), null), cell(fmtPct(b.exposure, 0), null), cell(fmtDollars(b.costsPaid, 0), null)),
    ];
  }

  function render() {
    if (!result) return;
    const r = result;
    const n = r.equity.length;
    const labels = Array.from({ length: n }, (_, i) => dateLabel(ds, i));
    const eqHost = h('div');
    const pxHost = h('div');
    const px = closes(ds);
    const inPos = px.map((p, i) => (r.position[i] > 0 ? p : NaN));
    const verdict = r.test.strategy.sharpe > r.test.buyHold.sharpe && r.test.strategy.totalReturn > r.test.buyHold.totalReturn;
    out.replaceChildren(
      lookahead ? h('div', { class: 'callout bad' }, h('b', null, '🐞 Lookahead bug is ON. '), 'These results use information that would not have been available at the time. Notice how good they look. Any real backtest that looks like this has a bug.') : null,
      h(
        'div',
        { class: 'card' },
        h('div', { class: 'row between' }, h('b', null, 'Equity curve'), inlineBadge(ds)),
        legend([{ color: 'var(--accent)', label: `${STRATEGY_INFO[spec.kind].label} (after costs)` }, { color: 'var(--muted)', label: 'Buy & hold (after costs)', dash: true }]),
        eqHost,
      ),
      h(
        'div',
        { class: `callout ${lookahead ? 'bad' : verdict ? 'good' : ''}` },
        h('b', null, 'Test period (unseen data): '),
        `strategy ${fmtPct(r.test.strategy.totalReturn, 1)} vs. buy & hold ${fmtPct(r.test.buyHold.totalReturn, 1)}; Sharpe ${r.test.strategy.sharpe.toFixed(2)} vs. ${r.test.buyHold.sharpe.toFixed(2)}. `,
        ds.kind === 'simulated' ? 'Reminder: simulated prices are a random walk, so any edge here is luck by construction.' : 'One historical test is one sample. Past results do not guarantee future results.',
      ),
      h(
        'div',
        { class: 'card table-wrap' },
        h(
          'table',
          { class: 'data' },
          h('thead', null, h('tr', null, ...['Period', '', 'Return', 'CAGR', 'Volatility', 'Sharpe', 'Max DD', 'Trades', 'Exposure', 'Costs'].map((t, i) => h('th', { class: i > 1 ? 'num' : '' }, t)))),
          h('tbody', null, ...row('Training', r.train.strategy, r.train.buyHold), ...row('Test', r.test.strategy, r.test.buyHold), ...row('All', r.all.strategy, r.all.buyHold)),
        ),
      ),
      h('div', { class: 'card' }, h('b', null, 'Price, with periods in the market highlighted'), pxHost),
      opt ? optPanel(opt) : null,
    );
    const shades = [
      { from: 0, to: r.splitIndex, color: 'color-mix(in srgb, var(--accent) 6%, transparent)', label: 'TRAINING' },
      { from: r.splitIndex, to: n - 1, color: 'color-mix(in srgb, var(--warn) 7%, transparent)', label: 'TEST (unseen)' },
    ];
    drawChart(eqHost, {
      labels,
      lines: [
        { values: r.equity, color: 'var(--accent)', label: 'Strategy', width: 2 },
        { values: r.buyHold, color: 'var(--muted)', label: 'Buy & hold', dash: true },
      ],
      shades,
      height: 280,
      yFmt: (v) => `$${Math.round(v).toLocaleString()}`,
    });
    drawChart(pxHost, {
      labels,
      lines: [
        { values: px, color: 'var(--faint)', label: 'Price', width: 1 },
        { values: inPos, color: 'var(--up)', label: 'Holding', width: 1.8 },
      ],
      shades,
      height: 200,
      yFmt: (v) => v.toFixed(2),
    });
  }

  function optPanel(o: NonNullable<typeof opt>) {
    const xs = o.tried.map((t) => t.train);
    const ys = o.tried.map((t) => t.test);
    const best = o.tried.find((t) => JSON.stringify(t.params) === JSON.stringify(o.best.params));
    return h(
      'div',
      { class: 'card' },
      h('h3', { style: 'margin-top:0' }, 'Overfitting check'),
      h('p', null, `Best on training: ${Object.entries(o.best.params).map(([k, v]) => `${k}=${v}`).join(', ')} with training Sharpe ${o.trainSharpe.toFixed(2)}. On the test data it scored ${best ? best.test.toFixed(2) : '?'}.`),
      h('p', { class: 'small muted' }, 'Each dot is one parameter combination: training Sharpe (x) vs. test Sharpe (y). If good training results predicted good test results, the dots would line up along a rising diagonal. A shapeless cloud means the "best" setting was mostly luck.'),
      scatterSvg(xs, ys, { xLabel: 'Training Sharpe →', yLabel: '↑ Test Sharpe' }),
    );
  }

  drawControls();
  run();
}
