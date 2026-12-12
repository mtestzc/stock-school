// Checks for "task" challenges that are completed inside the simulators.
import type { TaskCheck } from '../content/types';
import type { AppState } from '../core/progress';
import { equity } from '../core/portfolio';
import { traderPrices } from './traderMarket';

export function checkTask(s: AppState, check: TaskCheck): { done: boolean; detail: string } {
  const a = s.trader.account;
  switch (check) {
    case 'trader_limit_buy_filled': {
      const ok = a.orders.some((o) => o.type === 'limit' && o.side === 'buy' && o.status === 'filled');
      return { done: ok, detail: ok ? 'A buy limit order filled.' : 'No filled buy limit order yet.' };
    }
    case 'trader_first_trades': {
      const limit = a.orders.some((o) => o.type === 'limit' && o.side === 'buy' && o.status === 'filled');
      const three = a.fills.length >= 3;
      const note = a.orders.some((o) => !!o.note) || a.journal.length > 0;
      const parts = [`${limit ? '✓' : '✗'} limit buy filled`, `${three ? '✓' : '✗'} ${a.fills.length}/3 trades`, `${note ? '✓' : '✗'} reason written`];
      return { done: limit && three && note, detail: parts.join(' · ') };
    }
    case 'trader_stop_protected': {
      const ok = a.orders.some((o) => o.side === 'sell' && (o.type === 'stop' || o.type === 'stop_limit') && (o.status === 'open' || o.status === 'filled'));
      return { done: ok, detail: ok ? 'You have a sell stop order.' : 'No sell stop order found yet.' };
    }
    case 'trader_diversified': {
      const prices = traderPrices(s);
      const eq = equity(a, prices);
      const syms = Object.entries(a.positions);
      const maxW = syms.length ? Math.max(...syms.map(([sym, p]) => (p.qty * (prices[sym] ?? 0)) / eq)) : 1;
      const ok = syms.length >= 3 && maxW <= 0.5;
      return { done: ok, detail: `${syms.length} symbols held, largest weight ${(maxW * 100).toFixed(0)}%` };
    }
    case 'journal_review': {
      const ok = a.journal.some((j) => j.kind === 'review' && j.text.length >= 20);
      return { done: ok, detail: ok ? 'Review entry found.' : 'No review entry (20+ characters) yet.' };
    }
    case 'replay_completed':
      return { done: s.replays.length > 0, detail: `${s.replays.length} replays finished` };
    case 'backtest_test_period':
      return { done: !!s.flags.backtestRun, detail: s.flags.backtestRun ? 'Backtest with costs and a test period run.' : 'Run a backtest first.' };
    case 'orderbook_limit_filled':
      return { done: !!s.flags.orderbookFilled, detail: s.flags.orderbookFilled ? 'Limit order filled.' : 'Not yet.' };
    case 'montecarlo_run':
      return { done: !!s.flags.montecarloRun, detail: s.flags.montecarloRun ? 'Simulation run.' : 'Not yet.' };
  }
}
