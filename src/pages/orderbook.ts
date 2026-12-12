import type { Cleanup } from '../main';
import { MarketFlow, OrderBook, type BookSide, type Trade } from '../core/orderbook';
import { mulberry32 } from '../core/sim';
import { setDataBadge } from '../ui/badge';
import { drawChart, xyPlot } from '../ui/charts';
import { h, stat } from '../ui/dom';
import { getState, toast, update } from '../ui/store';

const px = (c: number) => (c / 100).toFixed(2);

export function orderBookPage(root: HTMLElement): Cleanup {
  setDataBadge({ kind: 'simulated', symbol: 'SIM', source: '' });
  const book = new OrderBook();
  const flow = new MarketFlow(book, mulberry32((Math.random() * 1e9) | 0), 5000, 1, 0.0008);
  flow.seed(14);
  let speed = 4; // steps per tick
  let running = true;
  const lastPrices: number[] = [];
  const tape: Trade[] = [];
  let myFills: Trade[] = [];
  let cash = 0;
  let shares = 0;

  const t = { side: 'buy' as BookSide, kind: 'limit' as 'limit' | 'market', price: '', qty: 100 };

  const ladderEl = h('div', { class: 'ladder' });
  const tapeEl = h('div', { class: 'tape' });
  const statsEl = h('div');
  const depthEl = h('div');
  const chartEl = h('div');
  const ticketEl = h('div', { class: 'card stack' });
  const mineEl = h('div');

  root.append(
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Order Book'), h('p', null, 'A live, simulated limit order book with price-time priority. Background traders and market makers keep it moving.'))),
    h(
      'div',
      { class: 'callout' },
      h('b', null, 'How to read it: '),
      'red rows are sell orders (asks), green rows are buy orders (bids). The gap in the middle is the spread. Bars show how many shares wait at each price. Your own orders are highlighted in yellow. Click any price to put it in your order ticket.',
    ),
    h(
      'div',
      { class: 'terminal ob' },
      h('div', { class: 'card tight' }, h('div', { class: 'row between', style: 'padding:4px 8px' }, h('b', null, 'Depth ladder'), h('span', { class: 'small muted' }, 'Price · Size · Orders')), ladderEl),
      h('div', { class: 'stack', style: 'min-width:0' }, h('div', { class: 'card' }, statsEl), h('div', { class: 'card' }, h('b', null, 'Last price'), chartEl), h('div', { class: 'card' }, h('b', null, 'Depth chart (cumulative shares)'), depthEl)),
      h('div', { class: 'stack' }, ticketEl, h('div', { class: 'card tight' }, h('b', { style: 'padding:4px 8px;display:block' }, 'Time & sales'), h('div', { class: 'tape', style: 'font-size:.74rem;color:var(--muted)' }, h('div', null, h('span', null, 'Price'), h('span', null, 'Size'), h('span', null, 'Side'))), tapeEl), h('div', { class: 'card tight' }, mineEl)),
    ),
  );

  function onTrades(trs: Trade[]) {
    for (const tr of trs) {
      tape.unshift(tr);
      if (tr.makerOwner === 'you' || tr.takerOwner === 'you') {
        const youBuy = (tr.takerOwner === 'you' && tr.aggressor === 'buy') || (tr.makerOwner === 'you' && tr.aggressor === 'sell');
        shares += youBuy ? tr.qty : -tr.qty;
        cash += youBuy ? -tr.qty * tr.price : tr.qty * tr.price;
        myFills.unshift(tr);
        if (tr.makerOwner === 'you') {
          toast(`Your limit order filled: ${youBuy ? 'bought' : 'sold'} ${tr.qty} @ $${px(tr.price)}`, 'success');
          if (!getState().flags.orderbookFilled) update((s) => (s.flags.orderbookFilled = true));
        }
      }
    }
    if (tape.length > 60) tape.length = 60;
    if (myFills.length > 30) myFills.length = 30;
  }

  function tick() {
    for (let i = 0; i < speed; i++) onTrades(flow.step());
    const lp = book.lastPrice() ?? book.mid();
    if (lp != null) lastPrices.push(lp / 100);
    if (lastPrices.length > 200) lastPrices.shift();
    render();
  }

  function renderLadder() {
    const asks = book.levels('sell', 12).reverse();
    const bids = book.levels('buy', 12);
    const maxQ = Math.max(1, ...asks.map((l) => l.qty), ...bids.map((l) => l.qty));
    const row = (l: { price: number; qty: number; orders: number; mine: number }, cls: string) =>
      h(
        'div',
        { class: `lrow ${cls}`, onclick: () => { t.price = px(l.price); t.kind = 'limit'; renderTicket(); } },
        h('span', { class: 'depth', style: `width:${(100 * l.qty) / maxQ}%` }),
        h('span', { class: 'p' }, px(l.price)),
        h('span', { class: l.mine ? 'mine' : '' }, l.mine ? `${l.qty} ★` : String(l.qty)),
        h('span', { class: 'muted' }, String(l.orders)),
      );
    const sp = book.spread();
    ladderEl.replaceChildren(...asks.map((l) => row(l, 'ask')), h('div', { class: 'spread-row' }, sp != null ? `Spread $${px(sp)} · Mid $${((book.mid() ?? 0) / 100).toFixed(3)}` : 'One side empty'), ...bids.map((l) => row(l, 'bid')));
  }

  function render() {
    renderLadder();
    const bid = book.bestBid();
    const ask = book.bestAsk();
    const last = book.lastPrice();
    const mark = last ?? book.mid() ?? 0;
    const pnl = cash + shares * mark;
    statsEl.replaceChildren(
      h('div', { class: 'stats' }, stat('Best bid', bid ? `$${px(bid)}` : '–', 'up'), stat('Best ask', ask ? `$${px(ask)}` : '–', 'down'), stat('Last', last ? `$${px(last)}` : '–'), stat('Your shares', String(shares)), stat('Your P&L', `$${(pnl / 100).toFixed(2)}`, pnl > 0 ? 'up' : pnl < 0 ? 'down' : '')),
      h(
        'div',
        { class: 'row', style: 'margin-top:10px' },
        h('button', { class: `btn sm ${running ? 'primary' : ''}`, onclick: () => { running = !running; render(); } }, running ? '⏸ Pause market' : '▶ Resume market'),
        h('button', { class: 'btn sm', onclick: () => { for (let i = 0; i < 5; i++) onTrades(flow.step()); render(); }, disabled: running }, 'Step'),
        h('label', { class: 'small muted row' }, 'Speed', h('input', { type: 'range', min: 1, max: 12, value: speed, style: 'width:110px', oninput: (e: Event) => (speed = +(e.target as HTMLInputElement).value) })),
      ),
    );
    drawChart(chartEl, { labels: lastPrices.map((_, i) => String(i)), lines: [{ values: lastPrices, color: 'var(--accent)', label: 'Last', width: 1.8 }], height: 150, minSpan: 0.1, yFmt: (v) => v.toFixed(2) });
    // depth chart
    const bl = book.levels('buy', 25);
    const al = book.levels('sell', 25);
    let cum = 0;
    const bidPts: [number, number][] = bl.map((l) => [l.price / 100, (cum += l.qty)] as [number, number]).reverse();
    cum = 0;
    const askPts: [number, number][] = al.map((l) => [l.price / 100, (cum += l.qty)] as [number, number]);
    if (bidPts.length && askPts.length) depthEl.replaceChildren(xyPlot([{ pts: bidPts, color: 'var(--up)', label: 'Bids' }, { pts: askPts, color: 'var(--down)', label: 'Asks' }], { height: 160, yFmt: (v) => `${Math.round(v)}`, xFmt: (v) => v.toFixed(2) }));
    tapeEl.replaceChildren(
      ...tape.slice(0, 30).map((tr, i) =>
        h('div', { class: i === 0 ? 'flash' : '' }, h('span', { class: tr.aggressor === 'buy' ? 'up' : 'down' }, px(tr.price)), h('span', null, String(tr.qty)), h('span', { class: tr.makerOwner === 'you' || tr.takerOwner === 'you' ? 'mine' : 'muted' }, tr.makerOwner === 'you' || tr.takerOwner === 'you' ? 'YOU' : tr.aggressor === 'buy' ? 'buy' : 'sell')),
      ),
    );
    const mine = book.myOrders();
    mineEl.replaceChildren(
      h('b', { style: 'padding:4px 8px;display:block' }, `Your resting orders (${mine.length})`),
      mine.length
        ? h(
            'div',
            { class: 'tape' },
            ...mine.map((o) => {
              const ahead = (o.side === 'buy' ? book.bids : book.asks).filter((x) => x.price === o.price && x.seq < o.seq).reduce((s, x) => s + x.qty, 0);
              return h('div', null, h('span', { class: o.side === 'buy' ? 'up' : 'down' }, `${o.side.toUpperCase()} ${px(o.price)}`), h('span', null, `${o.qty} (${ahead} ahead)`), h('span', null, h('button', { class: 'btn sm ghost', style: 'padding:0 6px', onclick: () => { book.cancel(o.id); render(); } }, 'cancel')));
            }),
          )
        : h('div', { class: 'small muted', style: 'padding:4px 8px' }, 'None. "Ahead" shows shares queued before you at the same price (time priority).'),
    );
  }

  function renderTicket() {
    const est = book.estimateMarket(t.side, t.qty);
    ticketEl.replaceChildren(
      h('b', null, 'Your order'),
      h('div', { class: 'seg buy-sell', style: 'display:grid;grid-template-columns:1fr 1fr' }, h('button', { class: `b ${t.side === 'buy' ? 'active' : ''}`, onclick: () => { t.side = 'buy'; renderTicket(); } }, 'Buy'), h('button', { class: `s ${t.side === 'sell' ? 'active' : ''}`, onclick: () => { t.side = 'sell'; renderTicket(); } }, 'Sell')),
      h('div', { class: 'seg', style: 'display:grid;grid-template-columns:1fr 1fr' }, h('button', { class: t.kind === 'limit' ? 'active' : '', onclick: () => { t.kind = 'limit'; renderTicket(); } }, 'Limit'), h('button', { class: t.kind === 'market' ? 'active' : '', onclick: () => { t.kind = 'market'; renderTicket(); } }, 'Market')),
      h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Shares'), h('span', { class: 'field-input' }, h('input', { type: 'number', step: 100, min: 100, value: t.qty, oninput: (e: Event) => { t.qty = Math.max(1, parseInt((e.target as HTMLInputElement).value) || 1); } }))),
      t.kind === 'limit' ? h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Limit price'), h('span', { class: 'field-input' }, h('span', { class: 'affix' }, '$'), h('input', { type: 'number', step: '0.01', value: t.price, placeholder: 'click a ladder price', oninput: (e: Event) => { t.price = (e.target as HTMLInputElement).value; } }))) : h('div', { class: 'small muted' }, est.avgPrice ? `Estimated average price now: $${(est.avgPrice / 100).toFixed(4)} (worst level $${px(est.worst!)})` : 'Book is empty on that side.'),
      h(
        'button',
        {
          class: `btn ${t.side === 'buy' ? 'buy' : 'sell'}`,
          onclick: () => {
            if (t.kind === 'market') onTrades(book.market(t.side, t.qty, 'you').trades);
            else {
              const p = Math.round(parseFloat(t.price) * 100);
              if (!(p > 0)) return toast('Enter a limit price (click a row in the ladder).', 'error');
              const r = book.limit(t.side, p, t.qty, 'you');
              onTrades(r.trades);
              toast(r.restingQty ? `Resting in the book: ${r.restingQty} @ $${px(p)}. Wait for someone to trade with you.` : 'Filled immediately (your limit crossed the spread).', 'info');
            }
            render();
          },
        },
        `${t.side === 'buy' ? 'Buy' : 'Sell'} ${t.qty}`,
      ),
      h('div', { class: 'small muted' }, 'Pretend money. Short positions are allowed here only to show how the book works; your P&L is marked at the last price.'),
    );
  }

  renderTicket();
  render();
  const timer = setInterval(() => running && tick(), 450);
  return () => clearInterval(timer);
}
