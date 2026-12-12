export interface Term {
  term: string;
  def: string;
}

export interface QuizQuestion {
  q: string;
  choices: string[];
  answer: number;
  explain: string;
}

export type Challenge =
  | { kind: 'numeric'; prompt: string; answer: number; tolerance: number; unit?: string; hint: string; solution: string }
  | { kind: 'choice'; prompt: string; choices: string[]; answer: number; hint: string; solution: string }
  | { kind: 'task'; prompt: string; check: TaskCheck; link: string; linkLabel: string; hint: string; solution: string };

export type TaskCheck =
  | 'trader_limit_buy_filled'
  | 'trader_first_trades'
  | 'trader_diversified'
  | 'trader_stop_protected'
  | 'replay_completed'
  | 'backtest_test_period'
  | 'orderbook_limit_filled'
  | 'montecarlo_run'
  | 'journal_review';

export interface Source {
  label: string;
  url: string;
}

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  terms: Term[];
  /** HTML string. Trusted content written for this site. */
  body: string;
  lab: { id: string; title: string; intro: string };
  quiz: QuizQuestion[];
  challenge: Challenge;
  sources?: Source[];
}

export interface Level {
  id: string;
  num: number;
  title: string;
  tagline: string;
  color: string;
  lessons: Lesson[];
}
