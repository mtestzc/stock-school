// Learner progress, saved in the browser (localStorage) with export/import.
import type { Account } from './portfolio';
import { createAccount } from './portfolio';

export const PASS_MARK = 0.8;
export const STORAGE_KEY = 'stockschool.progress.v1';

export interface LessonProgress {
  bestScore: number;
  passed: boolean;
  attempts: number;
  challengeDone: boolean;
  labOpened: boolean;
  completedAt?: string;
}

export interface TraderState {
  seed: number;
  day: number;
  account: Account;
  watch: string;
}

export interface ReplayRecord {
  datasetId: string;
  startIndex: number;
  finalEquity: number;
  buyHoldEquity: number;
  finishedAt: string;
}

export interface AppState {
  version: 1;
  createdAt: string;
  lessons: Record<string, LessonProgress>;
  xp: number;
  achievements: string[];
  /** Day strings (YYYY-MM-DD) on which the learner did something. For streaks. */
  activeDays: string[];
  trader: TraderState;
  replays: ReplayRecord[];
  flags: Record<string, boolean>;
  settings: { theme: 'dark' | 'light' | 'auto'; reducedMotion: boolean };
}

export const TRADER_START_DAY = 260;

export function defaultState(): AppState {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    lessons: {},
    xp: 0,
    achievements: [],
    activeDays: [],
    trader: { seed: 20261211, day: TRADER_START_DAY, account: createAccount(1_000_000), watch: 'SIMX' },
    replays: [],
    flags: {},
    settings: { theme: 'auto', reducedMotion: false },
  };
}

export function lessonProgress(s: AppState, id: string): LessonProgress {
  return s.lessons[id] ?? { bestScore: 0, passed: false, attempts: 0, challengeDone: false, labOpened: false };
}

/** Grade a quiz. `answers[i]` is the chosen index (or -1). */
export function gradeQuiz(correct: number[], answers: number[]): { score: number; right: number; total: number; passed: boolean } {
  const total = correct.length;
  const right = correct.filter((c, i) => answers[i] === c).length;
  const score = total ? right / total : 0;
  return { score, right, total, passed: score >= PASS_MARK - 1e-9 };
}

/**
 * A lesson is unlocked if it is the very first one, or the previous lesson's
 * quiz was passed. `order` is all lesson ids in course order.
 */
export function isUnlocked(s: AppState, order: string[], id: string): boolean {
  const i = order.indexOf(id);
  if (i <= 0) return i === 0;
  if (s.flags.unlockAll) return true;
  return lessonProgress(s, order[i - 1]).passed;
}

export function recordQuiz(s: AppState, id: string, score: number, passed: boolean): { firstPass: boolean } {
  const p = { ...lessonProgress(s, id) };
  const firstPass = passed && !p.passed;
  p.attempts++;
  p.bestScore = Math.max(p.bestScore, score);
  if (passed) {
    p.passed = true;
    p.completedAt ??= new Date().toISOString();
  }
  s.lessons[id] = p;
  if (firstPass) s.xp += 100;
  return { firstPass };
}

export function recordChallenge(s: AppState, id: string): boolean {
  const p = { ...lessonProgress(s, id) };
  if (p.challengeDone) return false;
  p.challengeDone = true;
  s.lessons[id] = p;
  s.xp += 50;
  return true;
}

export function markActive(s: AppState, now = new Date()): void {
  const d = now.toISOString().slice(0, 10);
  if (!s.activeDays.includes(d)) s.activeDays.push(d);
  if (s.activeDays.length > 400) s.activeDays = s.activeDays.slice(-400);
}

/** Consecutive days with activity, ending today or yesterday. */
export function streak(s: AppState, now = new Date()): number {
  const set = new Set(s.activeDays);
  const day = (offset: number) => new Date(now.getTime() - offset * 86400000).toISOString().slice(0, 10);
  let start = set.has(day(0)) ? 0 : set.has(day(1)) ? 1 : -1;
  if (start < 0) return 0;
  let n = 0;
  while (set.has(day(start + n))) n++;
  return n;
}

// ---------- persistence ----------

export function load(storage: Storage = localStorage): AppState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = validateImport(JSON.parse(raw));
    return parsed;
  } catch {
    return defaultState();
  }
}

export function save(s: AppState, storage: Storage = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(s));
}

/** Every key this site writes starts with this prefix. */
export const SITE_KEY_PREFIX = 'stockschool.';
/** The saved sign-in (locked build only). A reset keeps you signed in. */
export const LOGIN_KEY = 'stockschool.login';

/**
 * Wipe everything this site stored in the browser: progress, paper account,
 * journal, settings, saved real datasets and the data-source API key.
 * The saved sign-in is kept, so a reset does not log you out.
 * Returns how many keys were removed. Keys from other sites are untouched.
 */
export function resetAllSiteData(storage: Storage = localStorage): number {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && k.startsWith(SITE_KEY_PREFIX) && k !== LOGIN_KEY) keys.push(k);
  }
  keys.forEach((k) => storage.removeItem(k));
  return keys.length;
}

export function exportJson(s: AppState): string {
  return JSON.stringify({ app: 'stock-school', exportedAt: new Date().toISOString(), state: s }, null, 2);
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/**
 * Validate an imported file (or stored data) and merge it over defaults so
 * missing fields from older versions don't crash the app. Throws on bad input.
 */
export function validateImport(input: unknown): AppState {
  const root = isObj(input) && isObj(input.state) ? input.state : input;
  if (!isObj(root)) throw new Error('This file is not a Stock School progress export.');
  if (root.version !== 1) throw new Error('Unsupported progress file version.');
  if (!isObj(root.lessons)) throw new Error('Progress file is missing lesson data.');
  const d = defaultState();
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, v] of Object.entries(root.lessons)) {
    if (!isObj(v)) continue;
    lessons[id] = {
      bestScore: typeof v.bestScore === 'number' ? Math.min(1, Math.max(0, v.bestScore)) : 0,
      passed: v.passed === true,
      attempts: typeof v.attempts === 'number' ? v.attempts : 0,
      challengeDone: v.challengeDone === true,
      labOpened: v.labOpened === true,
      completedAt: typeof v.completedAt === 'string' ? v.completedAt : undefined,
    };
  }
  let trader = d.trader;
  if (isObj(root.trader) && isObj(root.trader.account)) {
    const a = root.trader.account as Record<string, unknown>;
    if (
      typeof a.cash === 'number' &&
      Number.isInteger(a.cash) &&
      isObj(a.positions) &&
      Array.isArray(a.orders) &&
      Array.isArray(a.fills) &&
      Array.isArray(a.journal)
    ) {
      trader = {
        seed: typeof root.trader.seed === 'number' ? root.trader.seed : d.trader.seed,
        day: typeof root.trader.day === 'number' ? root.trader.day : d.trader.day,
        watch: typeof root.trader.watch === 'string' ? root.trader.watch : d.trader.watch,
        account: { ...createAccount(), ...(a as unknown as Account) },
      };
    } else throw new Error('The paper-trading account in this file is damaged.');
  }
  const settings = isObj(root.settings) ? { ...d.settings, ...root.settings } : d.settings;
  return {
    version: 1,
    createdAt: typeof root.createdAt === 'string' ? root.createdAt : d.createdAt,
    lessons,
    xp: typeof root.xp === 'number' ? root.xp : 0,
    achievements: Array.isArray(root.achievements) ? root.achievements.filter((x) => typeof x === 'string') : [],
    activeDays: Array.isArray(root.activeDays) ? root.activeDays.filter((x) => typeof x === 'string') : [],
    trader,
    replays: Array.isArray(root.replays) ? (root.replays as ReplayRecord[]) : [],
    flags: isObj(root.flags) ? (root.flags as Record<string, boolean>) : {},
    settings: settings as AppState['settings'],
  };
}
