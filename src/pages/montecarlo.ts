import type { Cleanup } from '../main';
import type { Dataset } from '../core/data';
import { closes, simulatedDataset } from '../core/data';
import { fmtDollars, fmtPct } from '../core/money';
import { runMonteCarlo, runTradeRisk } from '../core/montecarlo';
import { annualizedVol, histogram, mean, quantile, simpleReturns } from '../core/stats';
import { inlineBadge, setDataBadge } from '../ui/badge';
import { drawChart, histogramSvg, legend } from '../ui/charts';
import { datasetPicker } from '../ui/datasetPicker';
import { h, numField, slider, stat, tabs } from '../ui/dom';
import { getState, update } from '../ui/store';

export function monteCarloPage(root: HTMLElement): Cleanup {
  let mode = 0;
  const body = h('div');
  root.append(
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Monte Carlo Risk Simulator'), h('p', null, 'Instead of one forecast, simulate thousands of possible futures and look at the whole range: good, typical and bad.'))),
    h('div', { class: 'callout warn' }, 'These are not predictions. The output is only as good as the assumptions you put in, and real markets can do things no model includes.'),
  );
  const tabHost = h('div');
  root.append(tabHost, body);
  const draw = () => {
    tabHost.replaceChildren(tabs(['Portfolio over time', 'Trading system risk'], mode, (i) => { mode = i; draw(); }));
    body.replaceChildren();
    if (mode === 0) portfolioMode(body);
    else tradeMode(body);
  };
  draw();
}

function markRun() {
  if (!getState().flags.montecarloRun) update((s) => (s.flags.montecarloRun = true));
}

function portfolioMode(el: HTMLElement) {
  let method: 'normal' | 'bootstrap' = 'normal';
  let ds: Dataset = simulatedDataset('SIMX');
  const o = { initial: 10_000, monthly: 200, years: 20, mu: 7, sigma: 16, fee: 0.1, paths: 2000, target: 100_000 };
  const controls = h('div', { class: 'card stack' });
  const out = h('div', { class: 'stack' });
  el.append(h('div', { class: 'lab-grid wide' }, controls, out));

  function drawControls() {
    if (method === 'bootstrap') setDataBadge(ds);
    else setDataBadge(null);
    controls.replaceChildren(
      h('div', { class: 'seg', style: 'display:grid;grid-template-columns:1fr 1fr' }, h('button', { class: method === 'normal' ? 'active' : '', onclick: () => { method = 'normal'; drawControls(); run(); } }, 'Normal model'), h('button', { class: method === 'bootstrap' ? 'active' : '', onclick: () => { method = 'bootstrap'; drawControls(); run(); } }, 'Bootstrap history')),
      h('div', { class: 'small muted' }, method === 'normal' ? 'Daily returns drawn from a normal distribution with your chosen return and volatility. Simple, but it understates crash risk (no fat tails).' : 'Daily returns re-sampled at random from a dataset\'s actual history. Keeps fat tails, but assumes the future resembles that history and ignores streaks.'),
      method === 'bootstrap' ? datasetPicker(ds.id, (d) => { ds = d; drawControls(); run(); }, { label: 'Resample returns from' }) : null,
      method === 'bootstrap' ? inlineBadge(ds) : null,
      numField('Starting amount', o.initial, (v) => { o.initial = Math.max(0, v); run(); }, { prefix: '$', step: 1000 }),
      numField('Monthly contribution', o.monthly, (v) => { o.monthly = Math.max(0, v); run(); }, { prefix: '$', step: 50 }),
      slider('Years', o.years, (v) => { o.years = v; run(); }, { min: 1, max: 40 }),
      method === 'normal' ? slider('Expected annual return', o.mu, (v) => { o.mu = v; run(); }, { min: -5, max: 15, step: 0.5, fmt: (v) => `${v}%` }) : null,
      method === 'normal' ? slider('Annual volatility', o.sigma, (v) => { o.sigma = v; run(); }, { min: 0, max: 60, step: 1, fmt: (v) => `${v}%` }) : null,
      slider('Annual fees', o.fee, (v) => { o.fee = v; run(); }, { min: 0, max: 2, step: 0.05, fmt: (v) => `${v.toFixed(2)}%` }),
      numField('Goal', o.target, (v) => { o.target = Math.max(0, v); run(); }, { prefix: '$', step: 5000 }),
      slider('Simulated paths', o.paths, (v) => { o.paths = v; run(); }, { min: 200, max: 5000, step: 200 }),
    );
  }

  function run() {
    const rets = simpleReturns(closes(ds));
    const r = runMonteCarlo({
      initial: o.initial,
      monthlyContribution: o.monthly,
      years: o.years,
      paths: o.paths,
      seed: 42,
      method,
      mu: o.mu / 100,
      sigma: o.sigma / 100,
      dailyReturns: rets,
      annualFee: o.fee / 100,
    });
    markRun();
    const chart = h('div');
    const labels = r.months.map((m) => `Yr ${(m / 12).toFixed(m % 12 === 0 ? 0 : 1)}`);
    const pGoal = r.finals.filter((f) => f >= o.target).length / r.finals.length;
    const finalsK = r.finals.map((f) => f / 1000);
    const lo = quantile(finalsK, 0.01);
    const hi = quantile(finalsK, 0.99);
    out.replaceChildren(
      h(
        'div',
        { class: 'stats' },
        stat('Median outcome', fmtDollars(r.bands.p50.at(-1)!, 0)),
        stat('Bad case (5th pct)', fmtDollars(r.bands.p5.at(-1)!, 0), 'down'),
        stat('Good case (95th pct)', fmtDollars(r.bands.p95.at(-1)!, 0), 'up'),
        stat('You put in', fmtDollars(r.contributed, 0)),
        stat('Chance below what you put in', fmtPct(r.probLoss, 1), r.probLoss > 0.1 ? 'down' : ''),
        stat(`Chance of reaching ${fmtDollars(o.target, 0)}`, fmtPct(pGoal, 0)),
        stat('Median worst drawdown', fmtPct(-quantile(r.maxDrawdowns, 0.5), 0), 'down'),
      ),
      method === 'bootstrap' ? h('div', { class: 'small muted' }, `Historical daily returns: mean ${fmtPct(mean(rets), 3)}, annualized volatility ${fmtPct(annualizedVol(rets), 1)}, from ${rets.length} days.`) : null,
      h('div', { class: 'card' }, h('b', null, 'Range of outcomes over time'), legend([{ color: 'var(--accent)', label: 'Median' }, { color: 'color-mix(in srgb, var(--accent) 35%, transparent)', label: '25th to 75th percentile' }, { color: 'color-mix(in srgb, var(--accent) 15%, transparent)', label: '5th to 95th percentile' }, { color: 'var(--muted)', label: 'Money you put in', dash: true }]), chart),
      h('div', { class: 'card' }, h('b', null, 'Distribution of final values ($ thousands)'), histogramSvg(histogram(finalsK.filter((v) => v >= lo && v <= hi), 40, lo, hi), { xFmt: (v) => `$${v.toFixed(0)}k`, markers: [{ x: r.contributed / 1000, label: 'contributed', color: 'var(--muted)' }, { x: o.target / 1000, label: 'goal', color: 'var(--up)' }].filter((m) => m.x >= lo && m.x <= hi) })),
    );
    const contrib = r.months.map((m) => o.initial + o.monthly * m);
    drawChart(chart, {
      labels,
      bands: [
        { lo: r.bands.p5, hi: r.bands.p95, color: 'color-mix(in srgb, var(--accent) 15%, transparent)' },
        { lo: r.bands.p25, hi: r.bands.p75, color: 'color-mix(in srgb, var(--accent) 30%, transparent)' },
      ],
      lines: [
        ...r.samplePaths.slice(0, 12).map((p, i) => ({ values: p, color: 'var(--faint)', label: `path ${i}`, width: 0.6, quiet: true })),
        { values: r.bands.p50, color: 'var(--accent)', label: 'Median', width: 2.2 },
        { values: r.bands.p5, color: 'var(--down)', label: '5th pct', width: 1 },
        { values: r.bands.p95, color: 'var(--up)', label: '95th pct', width: 1 },
        { values: contrib, color: 'var(--muted)', label: 'Contributed', dash: true },
      ],
      height: 300,
      minY: 0,
      yFmt: (v) => `$${Math.round(v / 1000)}k`,
    });
  }
  drawControls();
  run();
}

function tradeMode(el: HTMLElement) {
  setDataBadge(null);
  const o = { equity: 10_000, risk: 1, winRate: 45, rr: 1.5, trades: 200, ruin: 50 };
  const controls = h('div', { class: 'card stack' });
  const out = h('div', { class: 'stack' });
  el.append(h('div', { class: 'lab-grid wide' }, controls, out));
  controls.append(
    h('div', { class: 'small muted' }, 'Model a trading system as a sequence of independent trades: each one either wins (reward:risk × R) or loses 1R, where R is a fixed % of current equity.'),
    numField('Starting equity', o.equity, (v) => { o.equity = Math.max(100, v); run(); }, { prefix: '$', step: 1000 }),
    slider('Risk per trade', o.risk, (v) => { o.risk = v; run(); }, { min: 0.25, max: 20, step: 0.25, fmt: (v) => `${v}%` }),
    slider('Win rate', o.winRate, (v) => { o.winRate = v; run(); }, { min: 10, max: 90, step: 1, fmt: (v) => `${v}%` }),
    slider('Reward : risk', o.rr, (v) => { o.rr = v; run(); }, { min: 0.2, max: 5, step: 0.1, fmt: (v) => `${v.toFixed(1)} : 1` }),
    slider('Number of trades', o.trades, (v) => { o.trades = v; run(); }, { min: 20, max: 1000, step: 10 }),
    slider('"Ruin" level', o.ruin, (v) => { o.ruin = v; run(); }, { min: 10, max: 90, step: 5, fmt: (v) => `equity falls to ${v}%` }),
  );
  function run() {
    const r = runTradeRisk({ startEquity: o.equity, riskPerTrade: o.risk / 100, winRate: o.winRate / 100, rewardRisk: o.rr, trades: o.trades, paths: 1000, seed: 7, ruinLevel: o.ruin / 100 });
    markRun();
    const chart = h('div');
    out.replaceChildren(
      h(
        'div',
        { class: 'stats' },
        stat('Expectancy per trade', `${r.expectancyR >= 0 ? '+' : ''}${r.expectancyR.toFixed(2)}R`, r.expectancyR > 0 ? 'up' : 'down'),
        stat('Median final equity', fmtDollars(r.medianFinal, 0), r.medianFinal >= o.equity ? 'up' : 'down'),
        stat('Risk of ruin', fmtPct(r.riskOfRuin, 1), r.riskOfRuin > 0.05 ? 'down' : ''),
        stat('Median max drawdown', fmtPct(-quantile(r.maxDrawdowns, 0.5), 0), 'down'),
        stat('Typical worst losing streak', `${quantile(r.worstStreaks, 0.5)} trades`),
        stat('Bad-luck losing streak (95th pct)', `${quantile(r.worstStreaks, 0.95)} trades`),
      ),
      h('div', { class: 'card' }, h('b', null, '40 possible equity paths with the same system'), chart),
      h('div', { class: `callout ${r.expectancyR > 0 ? '' : 'bad'}` }, r.expectancyR > 0 ? 'Even with a positive edge, look how different the paths are, and how deep the drawdowns can be. Now raise "Risk per trade" and watch the risk of ruin climb even though the edge is unchanged.' : 'Negative expectancy: no position sizing can fix this. Over many trades it loses money.'),
    );
    drawChart(chart, {
      labels: Array.from({ length: o.trades + 1 }, (_, i) => `Trade ${i}`),
      lines: r.samplePaths.map((p, i) => ({ values: p, color: p[p.length - 1] >= o.equity ? 'var(--up)' : 'var(--down)', label: `path ${i + 1}`, width: 0.9, quiet: true })),
      hlines: [{ y: o.equity, color: 'var(--muted)', label: 'Start' }, { y: o.equity * (o.ruin / 100), color: 'var(--down)', label: 'Ruin' }],
      height: 300,
      minY: 0,
      yFmt: (v) => `$${Math.round(v / 1000)}k`,
    });
  }
  run();
}
