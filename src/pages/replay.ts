import type { Cleanup } from '../main';
import type { Dataset } from '../core/data';
import { simulatedDataset } from '../core/data';
import { sma } from '../core/indicators';
import { fmtDollars, fmtPct } from '../core/money';
import { ReplaySession } from '../core/replay';
import { mulberry32 } from '../core/sim';
import { inlineBadge, setDataBadge } from '../ui/badge';
import { candlesFromBars, drawChart, legend } from '../ui/charts';
import { datasetPicker } from '../ui/datasetPicker';
import { h, numField, stat, tone } from '../ui/dom';
import { getState, toast, update } from '../ui/store';

export function replayPage(root: HTMLElement): Cleanup {
  let ds: Dataset = simulatedDataset('ACMR');
  let blind = true;
  let length = 250;
  let costBps = 5;
  let session: ReplaySession | null = null;
  let playing: ReturnType<typeof setInterval> | null = null;
  let finished = false;
  const view = h('div', { class: 'stack' });

  root.append(
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Historical Replay'), h('p', null, 'Trade through past prices one day at a time. You only ever see data up to "today". Orders you place execute at the NEXT day\'s open.'))),
    view,
  );

  function setup() {
    stop();
    session = null;
    finished = false;
    setDataBadge(ds);
    view.replaceChildren(
      h(
        'div',
        { class: 'card stack' },
        h('h2', null, 'Set up a replay'),
        h(
          'div',
          { class: 'controls' },
          datasetPicker(ds.id, (d) => { ds = d; setup(); }),
          numField('Days to play', length, (v) => (length = Math.max(20, Math.round(v))), { min: 20, max: 2000, step: 10 }),
          numField('Spread + slippage per trade', costBps, (v) => (costBps = Math.max(0, v)), { suffix: 'bp', min: 0, step: 1 }),
          h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Blind mode'), h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: blind, onchange: (e: Event) => (blind = (e.target as HTMLInputElement).checked) }), 'Hide real dates and symbol')),
        ),
        h('div', { class: 'row' }, inlineBadge(ds), h('span', { class: 'small muted' }, `${ds.bars.length} daily bars available. The start point is random, chosen so at least 120 days of history are visible.`)),
        h('button', { class: 'btn primary', onclick: start }, '▶ Start replay'),
        h(
          'div',
          { class: 'callout' },
          'Why blind mode? With real data you may remember what happened (say, a famous crash). Hiding dates and the symbol forces you to decide like you would in real time. With simulated data there is nothing to remember: it is random by construction.',
        ),
      ),
    );
  }

  function start() {
    const minStart = 120;
    const maxStart = ds.bars.length - 2 - Math.min(length, ds.bars.length - minStart - 2);
    if (maxStart <= minStart) return toast('This dataset is too short for a replay of that length.', 'error');
    const rng = mulberry32((Math.random() * 1e9) | 0);
    const st = minStart + Math.floor(rng() * (maxStart - minStart));
    session = new ReplaySession(ds.bars, st, length, 10_000, costBps, 0);
    render();
  }

  function stop() {
    if (playing) clearInterval(playing);
    playing = null;
  }

  function step() {
    if (!session) return;
    const r = session.step();
    if (r.executed) toast(`${r.executed.side === 'buy' ? 'Bought' : 'Sold'} ${r.executed.shares} @ ${fmtDollars(r.executed.price)} (next open)`, 'success');
    if (session.done()) finish();
    render();
  }

  function finish() {
    stop();
    if (!session || finished) return;
    finished = true;
    const you = session.equity();
    const bh = session.buyHoldEquity();
    update((s) => {
      s.replays.push({ datasetId: ds.id, startIndex: session!.s.start, finalEquity: you, buyHoldEquity: bh, finishedAt: new Date().toISOString() });
      if (s.replays.length > 50) s.replays.shift();
    });
  }

  function label(i: number) {
    if (!session) return '';
    if (blind || !ds.dates) return `Day ${i - session.s.start}`;
    return ds.dates[i];
  }

  function render() {
    if (!session) return setup();
    const se = session;
    const vis = se.visible();
    const from = Math.max(0, vis.length - 160);
    const shown = vis.slice(from);
    const closes = vis.map((b) => b.close / 100);
    const ma = sma(closes, 50).slice(from);
    const remaining = se.s.end - se.s.cursor;
    const eq = se.equity();
    const bh = se.buyHoldEquity();
    const hist = se.equityHistory();
    const cur = se.current();
    const markers = se.s.trades.filter((t) => t.day >= from).map((t) => ({ i: t.day - from, price: t.price, side: t.side, label: `${t.side.toUpperCase()} ${t.shares} @ ${t.price.toFixed(2)}` }));
    const chart = h('div');
    const eqChart = h('div');
    const symLabel = blind && ds.kind === 'real' ? 'Mystery stock' : ds.symbol;
    view.replaceChildren(
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'quote-head' },
          h('b', null, symLabel),
          inlineBadge(ds),
          h('span', { class: 'big' }, `$${(cur.close / 100).toFixed(2)}`),
          h('span', { class: 'day-chip' }, `Today: ${label(se.s.cursor)}`),
          h('span', { class: 'pill' }, finished ? 'Finished' : `${remaining} days left`),
        ),
        chart,
        legend([{ color: '#f5a524', label: 'SMA 50' }, { color: 'var(--muted)', label: 'Shaded area = the future (hidden)' }]),
      ),
      h(
        'div',
        { class: 'grid g2' },
        h(
          'div',
          { class: 'card stack' },
          h('b', null, 'Your decision for tomorrow\'s open'),
          se.s.pending ? h('div', { class: 'callout' }, `Queued: ${se.s.pending.side.toUpperCase()} ${Math.round(se.s.pending.fraction * 100)}% `, h('button', { class: 'btn sm ghost', onclick: () => { se.cancelPending(); render(); } }, 'Cancel')) : h('div', { class: 'small muted' }, 'Nothing queued. Doing nothing is also a decision.'),
          h(
            'div',
            { class: 'row' },
            ...[0.25, 0.5, 1].map((f) => h('button', { class: 'btn buy sm', disabled: finished, onclick: () => { se.queue('buy', f); render(); } }, `Buy ${f * 100}% of cash`)),
          ),
          h(
            'div',
            { class: 'row' },
            ...[0.5, 1].map((f) => h('button', { class: 'btn sell sm', disabled: finished || se.s.shares === 0, onclick: () => { se.queue('sell', f); render(); } }, `Sell ${f * 100}% of shares`)),
          ),
          h(
            'div',
            { class: 'row' },
            h('button', { class: 'btn primary', disabled: finished, onclick: step }, 'Next day ▸'),
            h('button', { class: 'btn', disabled: finished, onclick: () => { for (let i = 0; i < 5 && !se.done(); i++) step(); } }, '+5 days'),
            h('button', { class: `btn ${playing ? 'primary' : ''}`, disabled: finished, onclick: () => { if (playing) stop(); else playing = setInterval(step, 500); render(); } }, playing ? '⏸ Pause' : '▶ Auto-play'),
            h('button', { class: 'btn ghost', onclick: () => { finish(); render(); } , disabled: finished }, 'End now'),
          ),
        ),
        h(
          'div',
          { class: 'card stack' },
          h('div', { class: 'stats' }, stat('Your equity', fmtDollars(eq), tone(eq - 10_000)), stat('Buy & hold', fmtDollars(bh), tone(bh - 10_000)), stat('Cash', fmtDollars(se.s.cash)), stat('Shares', String(se.s.shares))),
          eqChart,
        ),
      ),
      finished
        ? h(
            'div',
            { class: `callout ${eq > bh ? 'good' : 'bad'}` },
            h('h3', { style: 'margin-top:0' }, 'Replay complete'),
            h('p', null, `You: ${fmtPct(eq / 10_000 - 1, 2, true)} · Buy and hold: ${fmtPct(bh / 10_000 - 1, 2, true)} · Trades: ${se.s.trades.length}.`),
            h('p', null, ds.kind === 'real' && ds.dates ? `This period ran from ${ds.dates[se.s.start]} to ${ds.dates[se.s.cursor]} (${ds.symbol}).` : 'This was simulated random-walk data, so any edge was luck.'),
            h('p', { class: 'small' }, 'One replay proves nothing either way. Try several and compare your average to buy-and-hold, after costs.'),
            h('button', { class: 'btn primary', onclick: setup }, 'New replay'),
          )
        : null,
    );
    drawChart(chart, {
      labels: shown.map((_, i) => label(from + i)),
      candles: candlesFromBars(shown),
      volume: true,
      lines: [{ values: ma, color: '#f5a524', label: 'SMA 50', width: 1.3 }],
      markers,
      padRight: finished ? 0 : Math.min(30, remaining),
      hiddenLabel: '🔒 Future hidden',
      height: 300,
      yFmt: (v) => v.toFixed(2),
    });
    drawChart(eqChart, {
      labels: hist.you.map((_, i) => label(se.s.start + i)),
      lines: [
        { values: hist.you, color: 'var(--accent)', label: 'You', width: 2 },
        { values: hist.bh, color: 'var(--muted)', label: 'Buy & hold', dash: true },
      ],
      height: 160,
      yFmt: (v) => `$${Math.round(v).toLocaleString()}`,
    });
  }

  setup();
  void getState;
  return stop;
}
