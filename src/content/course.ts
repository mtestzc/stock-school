import { level1 } from './level1';
import { level2 } from './level2';
import { level3 } from './level3';
import { level4 } from './level4';
import { level5 } from './level5';
import { level6 } from './level6';
import type { Lesson, Level, Term } from './types';

export const LEVELS: Level[] = [level1, level2, level3, level4, level5, level6];

export const LESSON_ORDER: string[] = LEVELS.flatMap((l) => l.lessons.map((x) => x.id));

export function findLesson(id: string): { level: Level; lesson: Lesson; index: number } | null {
  for (const level of LEVELS) {
    const index = level.lessons.findIndex((l) => l.id === id);
    if (index >= 0) return { level, lesson: level.lessons[index], index };
  }
  return null;
}

export function nextLessonId(id: string): string | null {
  const i = LESSON_ORDER.indexOf(id);
  return i >= 0 && i < LESSON_ORDER.length - 1 ? LESSON_ORDER[i + 1] : null;
}

export function lessonNumber(id: string): string {
  const f = findLesson(id);
  return f ? `${f.level.num}.${f.index + 1}` : '';
}

export interface GlossaryEntry extends Term {
  lessonId: string;
  lessonTitle: string;
}

export function glossary(): GlossaryEntry[] {
  const seen = new Map<string, GlossaryEntry>();
  for (const level of LEVELS)
    for (const lesson of level.lessons)
      for (const t of lesson.terms) {
        const key = t.term.toLowerCase();
        if (!seen.has(key)) seen.set(key, { ...t, lessonId: lesson.id, lessonTitle: lesson.title });
      }
  return [...seen.values()].sort((a, b) => a.term.localeCompare(b.term));
}

/** Course-wide sources for the About page. */
export const GENERAL_SOURCES = [
  { label: 'Tiingo pricing and limits (free plan: 50 req/hour, 1,000 req/day, 500 symbols/month, personal use only)', url: 'https://www.tiingo.com/about/pricing' },
  { label: 'Tiingo API documentation and licensing', url: 'https://www.tiingo.com/documentation/' },
  { label: 'SEC: T+1 settlement', url: 'https://www.sec.gov/oiea/investor-alerts-and-bulletins/new-t1-settlement-cycle-what-investors-need-know-investor' },
  { label: 'FINRA Regulatory Notice 26-10 (intraday margin replaces PDT rule, effective June 4, 2026)', url: 'https://www.finra.org/rules-guidance/notices/26-10' },
  { label: 'IRS Rev. Proc. 2025-32 (2026 tax brackets)', url: 'https://www.irs.gov/pub/irs-drop/rp-25-32.pdf' },
  { label: 'IRS Topic 409: Capital gains and losses', url: 'https://www.irs.gov/taxtopics/tc409' },
  { label: 'IRS Publication 550: Investment income and expenses (wash sales)', url: 'https://www.irs.gov/publications/p550' },
  { label: 'NYSE trading hours', url: 'https://www.nyse.com/markets/hours-calendars' },
  { label: 'Investor.gov: Types of orders', url: 'https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders' },
];
