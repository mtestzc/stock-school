import type { Cleanup } from '../main';
import { sma } from '../core/indicators';
import { centsToDollars, dollarsToCents, fmtMoney, fmtPct } from '../core/money';
import type { Account, Order, OrderType, Side, TimeInForce } from '../core/portfolio';
import {
  addJournal,
  availableShares,
  avgCost,
  buyingPower,
  cancelOrder,
  createAccount,
  equity,
  placeOrder,
  processBar,
  realizedPnl,
  totalFees,
  tradeStats,
  unrealizedPnl,
} from '../core/portfolio';
import { TRADER_START_DAY } from '../core/progress';
import { SIM_INSTRUMENTS } from '../core/sim';
import { setDataBadge } from '../ui/badge';
import { candlesFromBars, drawChart, legend } from '../ui/charts';
import { h, stat, tabs, tone } from '../ui/dom';
import { getState, toast, update } from '../ui/store';
import { barsFor, instrument, MARKET_DAYS, traderPrices, traderQuote } from '../ui/traderMarket';

const ORDER_TYPES: { value: OrderType; label: string }[] = [
  { value: 'market', label: 'Market' },
  { value: 'limit', label: 'Limit' },
  { value: 'stop', label: 'Stop' },
  { value: 'stop_limit', label: 'Stop-limit' },
];

const dayLabel = (d: number) => `Day ${d + 1}`;

export function tradePage(root: HTMLElement): Cleanup {
  setDataBadge({ kind: 'simulated', symbol: 'SIM', source: '' });
  let bottomTab = 0;
  let showMA = true;
  let range = 120;
  let playing: ReturnType<typeof setInterval> | null = null;

  const ticket = {
    side: 'buy' as Side,
    type: 'market' as OrderType,
    qty: 10,
    limit: '',
    stop: '',
    tif: 'day' as TimeInForce,
    note: '',
    error: '',
  };

  const head = h('div', { class: 'page-head' });
  const watch = h('div', { class: 'card tight watchlist' });
  const center = h('div', { class: 'stack', style: 'min-width:0' });
  const side = h('div', { class: 'stack' });
  root.append(head, h('div', { class: 'terminal' }, watch, center, side));
  let chartCleanup: (() => void) | undefined;

  const s = () => getState();
  const acct = () => s().trader.account;

  function advance(days: number) {
    let filled = 0;
    update((st) => {
      for (let k = 0; k < days; k++) {
        if (st.trader.day >= MARKET_DAYS - 1) break;
        const nd = st.trader.day + 1;
        for (const inst of SIM_INSTRUMENTS) filled += processBar(st.trader.account, inst.symbol, barsFor(st.trader.seed, inst)[nd], inst.spread / 2).length;
        st.trader.day = nd;
      }
    });
    if (filled) toast(`${filled} order${filled > 1 ? 's' : ''} filled`, 'success');
    if (s().trader.day >= MARKET_DAYS - 1) {
      stop();
      toast('End of simulated history. Reset the account to start a new market.', 'info');
    }
    render();
  }
  function stop() {
    if (playing) clearInterval(playing);
    playing = null;
  }

  function submit() {
    const st = s();
    const q = traderQuote(st, st.trader.watch);
    const lim = parseFloat(ticket.limit);
    const stp = parseFloat(ticket.stop);
    let result: ReturnType<typeof placeOrder> | undefined;
    update((x) => {
      result = placeOrder(
        x.trader.account,
        {
          symbol: x.trader.watch,
          side: ticket.side,
          type: ticket.type,
          qty: Math.floor(ticket.qty),
          limit: ticket.type === 'limit' || ticket.type === 'stop_limit' ? (lim > 0 ? dollarsToCents(lim) : undefined) : undefined,
          stop: ticket.type === 'stop' || ticket.type === 'stop_limit' ? (stp > 0 ? dollarsToCents(stp) : undefined) : undefined,
          tif: ticket.tif,
          note: ticket.note,
        },
        q,
        x.trader.day,
      );
    });
    if (!result!.ok) {
      ticket.error = result!.error ?? 'Order rejected.';
    } else {
      ticket.error = '';
      ticket.note = '';
      const f = result!.fill;
      toast(f ? `Filled: ${f.side.toUpperCase()} ${f.qty} ${f.symbol} @ ${fmtMoney(f.price)}` : `Order placed: ${ticket.side.toUpperCase()} ${ticket.qty} ${st.trader.watch} (${ticket.type.replace('_', '-')}, ${ticket.tif.toUpperCase()})`, 'success');
    }
    render();
  }

  function render() {
    const st = s();
    const a = acct();
    const day = st.trader.day;
    const prices = traderPrices(st);
    const eq = equity(a, prices);
    const pnl = eq - a.startingCash;

    head.replaceChildren(
      h('div', null, h('h1', null, 'Paper Trading'), h('p', null, 'Simulated market, virtual $10,000 cash account. Fictional companies, random-model prices.')),
      h(
        'div',
        { class: 'time-ctrl' },
        h('span', { class: 'day-chip' }, `📅 ${dayLabel(day)}`),
        h('button', { class: 'btn sm', onclick: () => advance(1), disabled: !!playing }, 'Next day ▸'),
        h('button', { class: 'btn sm', onclick: () => advance(5), disabled: !!playing }, '+5 days ⏭'),
        h(
          'button',
          {
            class: `btn sm ${playing ? 'primary' : ''}`,
            onclick: () => {
              if (playing) stop();
              else playing = setInterval(() => advance(1), 900);
              render();
            },
          },
          playing ? '⏸ Pause' : '▶ Play',
        ),
        h(
          'button',
          {
            class: 'btn sm ghost',
            onclick: () => {
              if (!confirmReset()) return;
              stop();
              update((x) => {
                x.trader = { seed: (Math.random() * 1e9) | 0, day: TRADER_START_DAY, account: createAccount(1_000_000, x.trader.account.fees), watch: 'SIMX' };
              });
              toast('New simulated market and a fresh $10,000.', 'info');
              render();
            },
          },
          '↺ Reset',
        ),
      ),
    );

    // watchlist
    watch.replaceChildren(
      h('div', { class: 'nav-title', style: 'padding:4px 6px 8px' }, 'Watchlist'),
      h(
        'div',
        { class: 'wl' },
        ...SIM_INSTRUMENTS.map((inst) => {
          const bars = barsFor(st.trader.seed, inst);
          const c = bars[day].close;
          const prev = bars[day - 1].close;
          const ch = c / prev - 1;
          return h(
            'div',
            {
              class: `watch-item ${inst.symbol === st.trader.watch ? 'active' : ''}`,
              onclick: () => {
                update((x) => (x.trader.watch = inst.symbol));
                render();
              },
            },
            h('span', { class: 'sym' }, inst.symbol),
            h('span', { class: 'px' }, centsToDollars(c).toFixed(2)),
            h('span', { class: 'nm' }, inst.name),
            h('span', { class: `chg ${tone(ch)}` }, fmtPct(ch, 2, true)),
          );
        }),
      ),
    );

    // center: quote + chart + tabs
    const inst = instrument(st.trader.watch);
    const bars = barsFor(st.trader.seed, inst);
    const q = traderQuote(st, inst.symbol);
    const cur = bars[day];
    const chg = cur.close / bars[day - 1].close - 1;
    const from = Math.max(0, day - range + 1);
    const view = bars.slice(from, day + 1);
    const closes = bars.slice(0, day + 1).map((b) => b.close / 100);
    const ma20 = sma(closes, 20).slice(from);
    const ma50 = sma(closes, 50).slice(from);
    const markers = a.fills
      .filter((f) => f.symbol === inst.symbol && f.day >= from)
      .map((f) => ({ i: f.day - from, price: f.price / 100, side: f.side, label: `${f.side.toUpperCase()} ${f.qty} @ ${(f.price / 100).toFixed(2)}` }));
    const openOrders = a.orders.filter((o) => o.status === 'open' && o.symbol === inst.symbol);
    const hlines = openOrders.flatMap((o) => {
      const out = [] as { y: number; color: string; label: string }[];
      if (o.stop) out.push({ y: o.stop / 100, color: 'var(--warn)', label: 'STP' });
      if (o.limit) out.push({ y: o.limit / 100, color: o.side === 'buy' ? 'var(--up)' : 'var(--down)', label: 'LMT' });
      return out;
    });
    const pos = a.positions[inst.symbol];
    if (pos) hlines.push({ y: avgCost(pos) / 100, color: 'var(--accent)', label: 'AVG' });

    const chartHost = h('div');
    chartCleanup?.();
    center.replaceChildren(
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'quote-head' },
          h('div', null, h('div', { style: 'font-weight:700;font-size:1.1rem' }, inst.symbol, ' ', h('span', { class: 'pill' }, inst.kind.toUpperCase())), h('div', { class: 'small muted' }, inst.name)),
          h('span', { class: 'big' }, `$${(cur.close / 100).toFixed(2)}`),
          h('span', { class: `num ${tone(chg)}` }, `${chg >= 0 ? '▲' : '▼'} ${fmtPct(chg, 2, true)}`),
          h('span', { class: 'spacer', style: 'flex:1' }),
          h('div', { class: 'seg' }, ...[60, 120, 250].map((r) => h('button', { class: range === r ? 'active' : '', onclick: () => { range = r; render(); } }, r === 250 ? '1Y' : `${r}D`))),
          h('button', { class: `btn sm ${showMA ? '' : 'ghost'}`, onclick: () => { showMA = !showMA; render(); } }, 'MA'),
        ),
        h('div', { class: 'small muted', style: 'margin-bottom:6px' }, inst.blurb, ` O ${(cur.open / 100).toFixed(2)} · H ${(cur.high / 100).toFixed(2)} · L ${(cur.low / 100).toFixed(2)} · Vol ${(cur.volume / 1e6).toFixed(2)}M`),
        chartHost,
        showMA ? legend([{ color: '#f5a524', label: 'SMA 20' }, { color: '#a78bfa', label: 'SMA 50' }]) : null,
      ),
      bottomPanel(),
    );
    chartCleanup = drawChart(chartHost, {
      labels: view.map((_, i) => dayLabel(from + i)),
      candles: candlesFromBars(view),
      volume: true,
      lines: showMA ? [{ values: ma20, color: '#f5a524', label: 'SMA 20', width: 1.3 }, { values: ma50, color: '#a78bfa', label: 'SMA 50', width: 1.3 }] : [],
      markers,
      hlines,
      height: 300,
      yFmt: (v) => v.toFixed(2),
    });

    // right: account + ticket
    const bp = buyingPower(a);
    side.replaceChildren(
      h(
        'div',
        { class: 'card' },
        h('div', { class: 'row between' }, h('b', null, 'Account'), h('span', { class: 'pill' }, 'Cash account · paper')),
        h('div', { class: 'big-number', style: 'margin-top:6px' }, fmtMoney(eq)),
        h('div', { class: `num ${tone(pnl)}` }, `${fmtMoney(pnl, { sign: true })} (${fmtPct(pnl / a.startingCash, 2, true)}) all time`),
        h('div', { class: 'stats', style: 'margin-top:10px;grid-template-columns:1fr 1fr' }, stat('Cash', fmtMoney(a.cash)), stat('Buying power', fmtMoney(bp))),
      ),
      orderTicket(q, inst.symbol),
    );
  }

  function confirmReset() {
    return window.confirm('Reset your paper account to $10,000 and start a new simulated market? Your trades and journal will be cleared. (Export your progress first if you want to keep them.)');
  }

  function orderTicket(q: { bid: number; ask: number; mid: number }, symbol: string) {
    const a = acct();
    const px = ticket.side === 'buy' ? q.ask : q.bid;
    const lim = parseFloat(ticket.limit);
    const stp = parseFloat(ticket.stop);
    const refPx = ticket.type === 'limit' || ticket.type === 'stop_limit' ? (lim > 0 ? lim * 100 : px) : ticket.type === 'stop' ? (stp > 0 ? stp * 100 : px) : px;
    const est = refPx * Math.max(0, Math.floor(ticket.qty));
    const avail = availableShares(a, symbol);
    const maxBuy = Math.floor(buyingPower(a) / q.ask);
    const needsLimit = ticket.type === 'limit' || ticket.type === 'stop_limit';
    const needsStop = ticket.type === 'stop' || ticket.type === 'stop_limit';
    const explain: Record<OrderType, string> = {
      market: `Fills now at the ${ticket.side === 'buy' ? 'ask' : 'bid'} (${fmtMoney(px)}).`,
      limit: ticket.side === 'buy' ? 'Fills at your limit or lower. Waits if the ask is above it.' : 'Fills at your limit or higher. Waits if the bid is below it.',
      stop: ticket.side === 'sell' ? 'When the price falls to the stop, sells at market. Gaps can fill lower.' : 'When the price rises to the stop, buys at market.',
      stop_limit: 'When the stop is hit, places a limit order. May never fill if the price gaps past your limit.',
    };
    return h(
      'form',
      {
        class: 'card ticket stack',
        onsubmit: (e: Event) => {
          e.preventDefault();
          submit();
        },
      },
      h('div', { class: 'row between' }, h('b', null, `Order ticket · ${symbol}`), h('span', { class: 'small muted' }, `Spread ${fmtMoney(q.ask - q.bid)}`)),
      h('div', { class: 'ba' }, h('div', { class: 'b' }, `BID ${(q.bid / 100).toFixed(2)}`), h('div', { class: 'a' }, `ASK ${(q.ask / 100).toFixed(2)}`)),
      h(
        'div',
        { class: 'seg buy-sell', style: 'width:100%;display:grid;grid-template-columns:1fr 1fr' },
        h('button', { type: 'button', class: `b ${ticket.side === 'buy' ? 'active' : ''}`, onclick: () => { ticket.side = 'buy'; ticket.error = ''; render(); } }, 'Buy'),
        h('button', { type: 'button', class: `s ${ticket.side === 'sell' ? 'active' : ''}`, onclick: () => { ticket.side = 'sell'; ticket.error = ''; render(); } }, 'Sell'),
      ),
      h(
        'div',
        { class: 'row2' },
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Order type'), h('select', { onchange: (e: Event) => { ticket.type = (e.target as HTMLSelectElement).value as OrderType; render(); } }, ...ORDER_TYPES.map((o) => h('option', { value: o.value, selected: o.value === ticket.type }, o.label)))),
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Time in force'), h('select', { onchange: (e: Event) => { ticket.tif = (e.target as HTMLSelectElement).value as TimeInForce; } }, h('option', { value: 'day', selected: ticket.tif === 'day' }, 'Day'), h('option', { value: 'gtc', selected: ticket.tif === 'gtc' }, 'GTC'))),
      ),
      h(
        'label',
        { class: 'field' },
        h('span', { class: 'field-label' }, 'Shares', h('button', { type: 'button', class: 'btn ghost sm', style: 'padding:0 6px', onclick: () => { ticket.qty = ticket.side === 'buy' ? Math.max(0, maxBuy) : avail; render(); } }, ticket.side === 'buy' ? `Max ${maxBuy}` : `All ${avail}`)),
        h('span', { class: 'field-input' }, h('input', { type: 'number', min: 1, step: 1, value: ticket.qty, inputmode: 'numeric', oninput: (e: Event) => { ticket.qty = parseInt((e.target as HTMLInputElement).value) || 0; } })),
      ),
      needsStop || needsLimit
        ? h(
            'div',
            { class: 'row2' },
            needsStop ? h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Stop price'), h('span', { class: 'field-input' }, h('span', { class: 'affix' }, '$'), h('input', { type: 'number', step: '0.01', value: ticket.stop, placeholder: (q.mid / 100 * (ticket.side === 'sell' ? 0.95 : 1.05)).toFixed(2), oninput: (e: Event) => { ticket.stop = (e.target as HTMLInputElement).value; } }))) : null,
            needsLimit ? h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Limit price'), h('span', { class: 'field-input' }, h('span', { class: 'affix' }, '$'), h('input', { type: 'number', step: '0.01', value: ticket.limit, placeholder: (q.mid / 100).toFixed(2), oninput: (e: Event) => { ticket.limit = (e.target as HTMLInputElement).value; } }))) : null,
          )
        : null,
      h('div', { class: 'small muted' }, explain[ticket.type]),
      h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Why? (goes into your journal)'), h('textarea', { rows: 2, placeholder: 'e.g. Long-term core holding; stop at $90 if wrong', oninput: (e: Event) => { ticket.note = (e.target as HTMLTextAreaElement).value; } }, ticket.note)),
      h(
        'div',
        { class: 'summary' },
        h('div', null, h('span', null, 'Estimated ' + (ticket.side === 'buy' ? 'cost' : 'proceeds')), h('span', null, fmtMoney(est))),
        h('div', null, h('span', null, 'Commission'), h('span', null, fmtMoney(a.fees.perOrder))),
        h('div', null, h('span', null, ticket.side === 'buy' ? 'Buying power' : 'Shares available'), h('span', null, ticket.side === 'buy' ? fmtMoney(buyingPower(a)) : String(avail))),
      ),
      ticket.error ? h('div', { class: 'form-error' }, ticket.error) : null,
      h('button', { class: `btn ${ticket.side === 'buy' ? 'buy' : 'sell'}`, type: 'submit', style: 'width:100%;padding:12px' }, `${ticket.side === 'buy' ? 'Buy' : 'Sell'} ${symbol}`),
    );
  }

  function bottomPanel() {
    const card = h('div', { class: 'card' });
    const names = ['Positions', `Orders (${acct().orders.filter((o) => o.status === 'open').length})`, 'History', 'Journal', 'Performance'];
    card.append(tabs(names, bottomTab, (i) => { bottomTab = i; render(); }));
    const body = h('div');
    card.append(body);
    [positionsTab, ordersTab, historyTab, journalTab, performanceTab][bottomTab](body);
    return card;
  }

  function positionsTab(el: HTMLElement) {
    const st = s();
    const a = acct();
    const prices = traderPrices(st);
    const eq = equity(a, prices);
    const rows = Object.entries(a.positions);
    el.append(
      h('div', { class: 'stats', style: 'margin-bottom:12px' }, stat('Unrealized P&L', fmtMoney(unrealizedPnl(a, prices), { sign: true }), tone(unrealizedPnl(a, prices))), stat('Realized P&L', fmtMoney(realizedPnl(a), { sign: true }), tone(realizedPnl(a))), stat('Fees paid', fmtMoney(totalFees(a))), stat('Cash weight', fmtPct(a.cash / eq, 1))),
      rows.length
        ? h(
            'div',
            { class: 'table-wrap' },
            h(
              'table',
              { class: 'data' },
              h('thead', null, h('tr', null, ...['Symbol', 'Shares', 'Avg cost', 'Last', 'Market value', 'Weight', 'Unrealized P&L', ''].map((t, i) => h('th', { class: i > 0 && i < 7 ? 'num' : '' }, t)))),
              h(
                'tbody',
                null,
                ...rows.map(([sym, p]) => {
                  const last = prices[sym];
                  const mv = p.qty * last;
                  const u = mv - p.cost;
                  return h(
                    'tr',
                    null,
                    h('td', null, h('b', null, sym)),
                    h('td', { class: 'num' }, String(p.qty)),
                    h('td', { class: 'num' }, fmtMoney(Math.round(avgCost(p)))),
                    h('td', { class: 'num' }, fmtMoney(last)),
                    h('td', { class: 'num' }, fmtMoney(mv)),
                    h('td', { class: 'num' }, fmtPct(mv / eq, 1)),
                    h('td', { class: `num ${tone(u)}` }, `${fmtMoney(u, { sign: true })} (${fmtPct(u / p.cost, 2, true)})`),
                    h('td', null, h('button', { class: 'btn sm', onclick: () => { update((x) => (x.trader.watch = sym)); ticket.side = 'sell'; ticket.type = 'market'; ticket.qty = availableShares(a, sym); render(); } }, 'Sell')),
                  );
                }),
              ),
            ),
          )
        : h('div', { class: 'empty' }, 'No positions yet. Use the order ticket to buy something.'),
    );
  }

  function orderRow(o: Order, withCancel: boolean) {
    const typeLbl = o.type.replace('_', '-');
    const price = [o.stop ? `stop ${fmtMoney(o.stop)}` : '', o.limit ? `limit ${fmtMoney(o.limit)}` : ''].filter(Boolean).join(' / ') || 'market';
    const statusTone = o.status === 'filled' ? 'up' : o.status === 'open' ? 'warn' : o.status === 'rejected' ? 'down' : '';
    return h(
      'tr',
      null,
      h('td', null, dayLabel(o.createdDay)),
      h('td', null, h('b', null, o.symbol)),
      h('td', { class: o.side === 'buy' ? 'up' : 'down' }, o.side.toUpperCase()),
      h('td', null, typeLbl, o.triggered ? ' (triggered)' : ''),
      h('td', { class: 'num' }, String(o.qty)),
      h('td', null, price),
      h('td', null, o.tif.toUpperCase()),
      h('td', null, h('span', { class: `pill ${statusTone}`, title: o.reason ?? '' }, o.status), o.fillPrice ? ` @ ${fmtMoney(o.fillPrice)}` : ''),
      h('td', null, withCancel ? h('button', { class: 'btn sm ghost', onclick: () => { update((x) => cancelOrder(x.trader.account, o.id, x.trader.day)); render(); } }, 'Cancel') : null),
    );
  }

  function ordersTab(el: HTMLElement) {
    const open = acct().orders.filter((o) => o.status === 'open');
    el.append(
      open.length
        ? h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ...['Placed', 'Symbol', 'Side', 'Type', 'Qty', 'Price', 'TIF', 'Status', ''].map((t) => h('th', null, t)))), h('tbody', null, ...open.map((o) => orderRow(o, true)))))
        : h('div', { class: 'empty' }, 'No open orders. Limit and stop orders wait here until they fill, expire (Day) or you cancel them.'),
    );
  }

  function historyTab(el: HTMLElement) {
    const done = acct().orders.filter((o) => o.status !== 'open').slice().reverse();
    el.append(
      done.length
        ? h('div', { class: 'table-wrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ...['Placed', 'Symbol', 'Side', 'Type', 'Qty', 'Price', 'TIF', 'Status', ''].map((t) => h('th', null, t)))), h('tbody', null, ...done.slice(0, 200).map((o) => orderRow(o, false)))))
        : h('div', { class: 'empty' }, 'No order history yet.'),
    );
  }

  function journalTab(el: HTMLElement) {
    const a = acct();
    const st = tradeStats(a);
    let kind: 'review' | 'note' = 'review';
    const ta = h('textarea', { rows: 3, placeholder: 'Review: What was the plan? What happened? Did I follow my rules? What will I do differently?' });
    el.append(
      h('div', { class: 'stats', style: 'margin-bottom:12px' }, stat('Closed trades', String(st.closedTrades)), stat('Win rate', st.closedTrades ? fmtPct(st.winRate, 0) : '–'), stat('Avg win', st.wins ? fmtMoney(Math.round(st.avgWin)) : '–', 'up'), stat('Avg loss', st.losses ? fmtMoney(Math.round(st.avgLoss)) : '–', 'down'), stat('Spread paid', fmtMoney(st.spreadPaid))),
      h(
        'form',
        {
          class: 'stack',
          onsubmit: (e: Event) => {
            e.preventDefault();
            if (ta.value.trim().length < 3) return toast('Write something first.', 'error');
            update((x) => addJournal(x.trader.account, { day: x.trader.day, kind, text: ta.value, symbol: x.trader.watch }));
            toast('Journal entry saved.', 'success');
            render();
          },
        },
        h('div', { class: 'row' }, h('select', { style: 'width:auto', onchange: (e: Event) => (kind = (e.target as HTMLSelectElement).value as 'review' | 'note') }, h('option', { value: 'review' }, 'Review (after a trade)'), h('option', { value: 'note' }, 'Note')), h('button', { class: 'btn primary sm' }, 'Add entry')),
        ta,
      ),
      h('h3', null, 'Entries'),
      a.journal.length
        ? h(
            'div',
            { class: 'stack' },
            ...a.journal
              .slice()
              .reverse()
              .map((j) => {
                const fill = j.orderId ? a.fills.find((f) => f.orderId === j.orderId) : undefined;
                return h(
                  'div',
                  { class: 'term' },
                  h('div', { class: 'row between' }, h('span', null, h('span', { class: `pill ${j.kind === 'plan' ? 'warn' : j.kind === 'review' ? 'up' : ''}` }, j.kind), ' ', j.symbol ?? ''), h('span', { class: 'small muted' }, dayLabel(j.day))),
                  h('div', { style: 'margin-top:6px' }, j.text),
                  fill ? h('div', { class: 'small muted' }, `→ ${fill.side.toUpperCase()} ${fill.qty} @ ${fmtMoney(fill.price)}${fill.realized != null ? `, realized ${fmtMoney(fill.realized, { sign: true })}` : ''}`) : null,
                );
              }),
          )
        : h('div', { class: 'empty' }, 'No entries. Add a "Why?" to your next order, or write a review here.'),
    );
  }

  function performanceTab(el: HTMLElement) {
    const st = s();
    const a = acct();
    const start = TRADER_START_DAY;
    const end = st.trader.day;
    if (end <= start) {
      el.append(h('div', { class: 'empty' }, 'Advance at least one day to see performance.'));
      return;
    }
    const curve = equityCurve(a, st.trader.seed, start, end);
    const etf = barsFor(st.trader.seed, SIM_INSTRUMENTS[0]);
    const bench = etf.slice(start, end + 1).map((b) => (a.startingCash / 100) * (b.close / etf[start].close));
    const host = h('div');
    el.append(legend([{ color: 'var(--accent)', label: 'Your account' }, { color: 'var(--muted)', label: 'Buy & hold SIMX (benchmark)' }]), host);
    drawChart(host, {
      labels: curve.map((_, i) => dayLabel(start + i)),
      lines: [
        { values: curve, color: 'var(--accent)', label: 'Account', type: 'area', width: 2 },
        { values: bench, color: 'var(--muted)', label: 'Buy & hold SIMX', dash: true },
      ],
      height: 220,
      yFmt: (v) => `$${Math.round(v).toLocaleString()}`,
    });
    const you = curve[curve.length - 1] / curve[0] - 1;
    const bh = bench[bench.length - 1] / bench[0] - 1;
    el.append(h('p', { class: 'small muted', style: 'margin-top:8px' }, `You: ${fmtPct(you, 2, true)} · Buy-and-hold of the simulated market ETF: ${fmtPct(bh, 2, true)}. Over short periods the difference is mostly luck, in either direction.`));
  }

  render();
  return () => {
    stop();
    chartCleanup?.();
  };
}

/** Rebuild daily account value from the fill history. */
export function equityCurve(a: Account, seed: number, start: number, end: number): number[] {
  const fills = [...a.fills].sort((x, y) => x.day - y.day || x.id - y.id);
  let cash = a.startingCash;
  const pos: Record<string, number> = {};
  let k = 0;
  const out: number[] = [];
  for (let d = start; d <= end; d++) {
    while (k < fills.length && fills[k].day <= d) {
      const f = fills[k++];
      const gross = f.price * f.qty;
      if (f.side === 'buy') {
        cash -= gross + f.fee;
        pos[f.symbol] = (pos[f.symbol] ?? 0) + f.qty;
      } else {
        cash += gross - f.fee;
        pos[f.symbol] = (pos[f.symbol] ?? 0) - f.qty;
      }
    }
    let v = cash;
    for (const [sym, q] of Object.entries(pos)) if (q) v += q * barsFor(seed, instrument(sym))[d].close;
    out.push(v / 100);
  }
  return out;
}
