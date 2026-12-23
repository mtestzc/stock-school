// Global app state: loaded from the browser, saved on every change.
import { LESSON_ORDER, LEVELS } from '../content/course';
import type { AppState } from '../core/progress';
import { load, markActive, save } from '../core/progress';
import { h } from './dom';

let state: AppState = load();
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

export function setState(next: AppState): void {
  state = next;
  persist();
}

export function update(fn: (s: AppState) => void): void {
  fn(state);
  markActive(state);
  checkAchievements();
  persist();
}

let frozen = false;
/** Stop saving (used right before a full reset reloads the page). */
export function freezeState(): void {
  frozen = true;
}

function persist() {
  if (frozen) return;
  try {
    save(state);
  } catch {
    toast('Could not save progress: browser storage is full or disabled.', 'error');
  }
  listeners.forEach((l) => l());
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---------- achievements ----------

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
  test: (s: AppState) => boolean;
}

const passed = (s: AppState, id: string) => !!s.lessons[id]?.passed;

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-quiz', title: 'First steps', desc: 'Pass your first quiz.', icon: '🎓', test: (s) => Object.values(s.lessons).some((l) => l.passed) },
  ...LEVELS.map((lv) => ({
    id: `level-${lv.num}`,
    title: `${lv.title} complete`,
    desc: `Pass every quiz in Level ${lv.num}.`,
    icon: ['🧱', '🛒', '📊', '🕯️', '🧮', '🛡️'][lv.num - 1],
    test: (s: AppState) => lv.lessons.every((l) => passed(s, l.id)),
  })),
  { id: 'all-challenges', title: 'Challenge master', desc: 'Complete every lesson challenge.', icon: '🏆', test: (s) => LESSON_ORDER.every((id) => s.lessons[id]?.challengeDone) },
  { id: 'first-trade', title: 'Paper trader', desc: 'Make your first simulated trade.', icon: '💵', test: (s) => s.trader.account.fills.length > 0 },
  { id: 'ten-trades', title: 'Busy desk', desc: 'Make 10 simulated trades.', icon: '📈', test: (s) => s.trader.account.fills.length >= 10 },
  { id: 'journaler', title: 'Reflective trader', desc: 'Write 5 journal entries.', icon: '📓', test: (s) => s.trader.account.journal.length >= 5 },
  { id: 'replay', title: 'Time traveler', desc: 'Finish a historical replay.', icon: '⏪', test: (s) => s.replays.length > 0 },
  { id: 'beat-bh', title: 'Beat the benchmark (once)', desc: 'Finish a replay ahead of buy-and-hold. Luck or skill? Try again.', icon: '🎯', test: (s) => s.replays.some((r) => r.finalEquity > r.buyHoldEquity) },
  { id: 'backtester', title: 'Scientist', desc: 'Run a backtest with a train/test split.', icon: '🧪', test: (s) => !!s.flags.backtestRun },
  { id: 'montecarlo', title: 'Many futures', desc: 'Run a Monte Carlo simulation.', icon: '🎲', test: (s) => !!s.flags.montecarloRun },
  { id: 'orderbook', title: 'Market maker', desc: 'Get a limit order filled in the order book simulator.', icon: '📚', test: (s) => !!s.flags.orderbookFilled },
  { id: 'streak-3', title: 'On a roll', desc: 'Learn 3 days in a row.', icon: '🔥', test: (s) => s.activeDays.length >= 3 && streakOk(s, 3) },
  { id: 'streak-7', title: 'Habit formed', desc: 'Learn 7 days in a row.', icon: '⚡', test: (s) => streakOk(s, 7) },
];

function streakOk(s: AppState, n: number): boolean {
  const days = [...s.activeDays].sort();
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]).getTime();
    const cur = new Date(days[i]).getTime();
    run = Math.round((cur - prev) / 86400000) === 1 ? run + 1 : 1;
    if (run >= n) return true;
  }
  return run >= n;
}

function checkAchievements() {
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.test(state)) {
      state.achievements.push(a.id);
      state.xp += 25;
      toast(`${a.icon} Achievement unlocked: ${a.title}`, 'success');
    }
  }
}

// ---------- toasts ----------

export function toast(msg: string, kind: 'info' | 'success' | 'error' = 'info'): void {
  let host = document.getElementById('toasts');
  if (!host) {
    host = h('div', { id: 'toasts', 'aria-live': 'polite' });
    document.body.appendChild(host);
  }
  const t = h('div', { class: `toast ${kind}` }, msg);
  host.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
}

export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let need = 200;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    level++;
    need = Math.round(need * 1.25);
  }
  return { level, into: rest, need };
}
