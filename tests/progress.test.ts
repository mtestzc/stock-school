import { describe, expect, it } from 'vitest';
import {
  defaultState,
  exportJson,
  gradeQuiz,
  isUnlocked,
  recordChallenge,
  recordQuiz,
  streak,
  validateImport,
} from '../src/core/progress';
import { placeOrder } from '../src/core/portfolio';

describe('quiz grading and unlocking', () => {
  it('passes at 80%', () => {
    expect(gradeQuiz([0, 1, 2, 3, 0], [0, 1, 2, 3, 1]).passed).toBe(true);
    expect(gradeQuiz([0, 1, 2, 3, 0], [0, 1, 2, 1, 1]).passed).toBe(false);
  });

  it('unlocks the next lesson only after passing the previous quiz', () => {
    const s = defaultState();
    const order = ['a', 'b', 'c'];
    expect(isUnlocked(s, order, 'a')).toBe(true);
    expect(isUnlocked(s, order, 'b')).toBe(false);
    recordQuiz(s, 'a', 0.6, false);
    expect(isUnlocked(s, order, 'b')).toBe(false);
    recordQuiz(s, 'a', 1, true);
    expect(isUnlocked(s, order, 'b')).toBe(true);
    expect(isUnlocked(s, order, 'c')).toBe(false);
  });

  it('awards XP once per first pass and per challenge', () => {
    const s = defaultState();
    recordQuiz(s, 'a', 1, true);
    recordQuiz(s, 'a', 1, true);
    expect(s.xp).toBe(100);
    expect(recordChallenge(s, 'a')).toBe(true);
    expect(recordChallenge(s, 'a')).toBe(false);
    expect(s.xp).toBe(150);
    expect(s.lessons.a.attempts).toBe(2);
  });
});

describe('export and import', () => {
  it('round-trips progress and the paper account', () => {
    const s = defaultState();
    recordQuiz(s, 'f1', 0.8, true);
    placeOrder(s.trader.account, { symbol: 'SIMX', side: 'buy', type: 'market', qty: 5 }, { bid: 9_999, ask: 10_001, mid: 10_000 }, 260);
    const back = validateImport(JSON.parse(exportJson(s)));
    expect(back.lessons.f1.passed).toBe(true);
    expect(back.trader.account.positions.SIMX.qty).toBe(5);
    expect(back.trader.account.cash).toBe(s.trader.account.cash);
  });

  it('never includes an API key in the export', () => {
    localStorage.setItem('stockschool.tiingoKey', 'secret-key-123');
    const txt = exportJson(defaultState());
    expect(txt).not.toContain('secret-key-123');
    localStorage.removeItem('stockschool.tiingoKey');
  });

  it('rejects junk and damaged files', () => {
    expect(() => validateImport('hello')).toThrow();
    expect(() => validateImport({ version: 2, lessons: {} })).toThrow();
    expect(() => validateImport({ version: 1 })).toThrow();
    expect(() => validateImport({ version: 1, lessons: {}, trader: { account: { cash: 'lots' } } })).toThrow();
  });

  it('clamps scores and ignores unknown fields', () => {
    const s = validateImport({ version: 1, lessons: { x: { bestScore: 5, passed: 'yes' } }, evil: true });
    expect(s.lessons.x.bestScore).toBe(1);
    expect(s.lessons.x.passed).toBe(false);
    expect((s as unknown as Record<string, unknown>).evil).toBeUndefined();
  });
});

describe('streak', () => {
  it('counts consecutive active days', () => {
    const s = defaultState();
    s.activeDays = ['2026-12-09', '2026-12-10', '2026-12-11'];
    expect(streak(s, new Date('2026-12-11T12:00:00Z'))).toBe(3);
    expect(streak(s, new Date('2026-12-12T12:00:00Z'))).toBe(3);
    expect(streak(s, new Date('2026-12-14T12:00:00Z'))).toBe(0);
  });
});

describe('resetAllSiteData', () => {
  it('removes every stockschool.* key except the sign-in, and nothing else', async () => {
    const { resetAllSiteData } = await import('../src/core/progress');
    const store = new Map<string, string>();
    const storage = {
      get length() { return store.size; },
      key: (i: number) => [...store.keys()][i] ?? null,
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    } as Storage;
    storage.setItem('stockschool.progress.v1', '{}');
    storage.setItem('stockschool.tiingoKey', 'abc');
    storage.setItem('stockschool.realdata.v1', '[]');
    storage.setItem('stockschool.login', 'signed-in');
    storage.setItem('other-site', 'keep');
    expect(resetAllSiteData(storage)).toBe(3);
    expect(storage.length).toBe(2);
    expect(storage.getItem('stockschool.login')).toBe('signed-in');
    expect(storage.getItem('other-site')).toBe('keep');
  });
});
