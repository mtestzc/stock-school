import { LESSON_ORDER, LEVELS, findLesson, lessonNumber } from '../content/course';
import { equity } from '../core/portfolio';
import { fmtMoney, fmtPct } from '../core/money';
import { isUnlocked, lessonProgress, streak } from '../core/progress';
import { h, stat, tone } from '../ui/dom';
import { ACHIEVEMENTS, getState } from '../ui/store';
import { traderPrices } from '../ui/traderMarket';

export function homePage(root: HTMLElement) {
  const s = getState();
  const passedCount = LESSON_ORDER.filter((id) => lessonProgress(s, id).passed).length;
  const nextId = LESSON_ORDER.find((id) => !lessonProgress(s, id).passed && isUnlocked(s, LESSON_ORDER, id)) ?? null;
  const next = nextId ? findLesson(nextId) : null;
  const eq = equity(s.trader.account, traderPrices(s));
  const pnl = eq - s.trader.account.startingCash;
  const started = passedCount > 0 || s.trader.account.fills.length > 0;

  root.append(
    h(
      'section',
      { class: 'hero' },
      h('div', { class: 'muted small', style: 'font-weight:600;letter-spacing:.06em;text-transform:uppercase' }, started ? 'Welcome back' : 'Start here'),
      h('h1', null, started ? 'Keep going. Small steps compound.' : 'Learn stocks from zero, by doing.'),
      h(
        'p',
        { class: 'muted', style: 'max-width:680px' },
        '33 lessons across 6 levels, each with a plain-English explanation, an interactive lab, a quiz and a challenge. Then practice in five realistic simulators with $10,000 of pretend money.',
      ),
      h(
        'div',
        { class: 'row' },
        next
          ? h('a', { class: 'btn primary', href: `#/lesson/${next.lesson.id}` }, `${passedCount ? 'Continue' : 'Start'}: ${lessonNumber(next.lesson.id)} ${next.lesson.title} →`)
          : h('a', { class: 'btn primary', href: '#/course' }, 'Review the course'),
        h('a', { class: 'btn', href: '#/trade' }, 'Open Paper Trading'),
      ),
    ),
    h(
      'div',
      { class: 'callout warn', style: 'margin-top:16px' },
      h('b', null, 'Honest from day one: '),
      'nobody can reliably predict stock prices, including this site, its simulators, and anyone online selling a system. This is an educational tool. It never uses real money or connects to a broker, and nothing here is financial advice.',
    ),
    h(
      'div',
      { class: 'stats', style: 'margin:18px 0' },
      stat('Lessons passed', `${passedCount} / ${LESSON_ORDER.length}`),
      stat('XP', String(s.xp)),
      stat('Streak', `${streak(s)} day${streak(s) === 1 ? '' : 's'}`),
      stat('Paper equity', fmtMoney(eq), tone(pnl), `${pnl >= 0 ? '+' : ''}${fmtPct(pnl / s.trader.account.startingCash)} since start`),
      stat('Achievements', `${s.achievements.length} / ${ACHIEVEMENTS.length}`),
    ),
    h('h2', null, 'Your path'),
    h(
      'div',
      { class: 'grid g3' },
      ...LEVELS.map((lv) => {
        const done = lv.lessons.filter((l) => lessonProgress(s, l.id).passed).length;
        return h(
          'a',
          { class: 'card level-card', href: `#/course`, style: 'text-decoration:none;color:inherit' },
          h('span', { class: 'bar', style: `background:${lv.color}` }),
          h('div', { class: 'level-num' }, `LEVEL ${lv.num}`),
          h('h3', { style: 'margin:.2em 0' }, lv.title),
          h('p', { class: 'muted small' }, lv.tagline),
          h('div', { class: 'progress' }, h('i', { style: `width:${(100 * done) / lv.lessons.length}%;background:${lv.color}` })),
          h('div', { class: 'small muted', style: 'margin-top:6px' }, `${done} / ${lv.lessons.length} lessons`),
        );
      }),
    ),
    h('h2', { style: 'margin-top:28px' }, 'Simulators'),
    h(
      'div',
      { class: 'grid g3' },
      ...[
        ['#/trade', '💹', 'Paper Trading', '$10,000 virtual cash, market/limit/stop orders, positions, P&L and a trade journal.'],
        ['#/orderbook', '📚', 'Order Book', 'Watch a live limit order book match trades. Place your own orders into the queue.'],
        ['#/replay', '⏪', 'Historical Replay', 'Trade through history one day at a time. The future stays hidden until you get there.'],
        ['#/backtest', '🧪', 'Backtester', 'Test strategies against buy-and-hold with costs and separate training and test data.'],
        ['#/montecarlo', '🎲', 'Monte Carlo Risk', 'Thousands of possible futures for your portfolio or your trading system.'],
        ['#/data', '🗄️', 'Real data (optional)', 'Load real daily prices with your own free Tiingo key or a CSV. Stays in your browser.'],
      ].map(([href, ico, title, desc]) =>
        h('a', { class: 'card feature', href }, h('span', { class: 'ico' }, ico), h('div', null, h('b', null, title), h('div', { class: 'small muted' }, desc))),
      ),
    ),
  );
}
