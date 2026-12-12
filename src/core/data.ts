// Datasets: simulated (always available) and real (only what the visitor loads
// with THEIR OWN Tiingo key or THEIR OWN CSV file). Real data never ships with
// the site, because free data licenses are for personal use only.
import type { Bar } from './sim';
import { generateBars, SIM_INSTRUMENTS } from './sim';

export type DataKind = 'simulated' | 'real';

export interface Dataset {
  id: string;
  symbol: string;
  name: string;
  kind: DataKind;
  /** Where it came from, shown on the data label. */
  source: string;
  /** True if prices are adjusted for splits and dividends. */
  adjusted: boolean;
  /** ISO dates for real data. Simulated data uses "Day N" labels instead of fake dates. */
  dates: string[] | null;
  bars: Bar[];
  loadedAt?: string;
}

export const SIM_SEED_DEFAULT = 20261211;

export function simulatedDataset(symbol: string, days = 2520, seed = SIM_SEED_DEFAULT): Dataset {
  const inst = SIM_INSTRUMENTS.find((i) => i.symbol === symbol) ?? SIM_INSTRUMENTS[0];
  return {
    id: `sim:${inst.symbol}:${seed}`,
    symbol: inst.symbol,
    name: inst.name,
    kind: 'simulated',
    source: 'Random model (geometric Brownian motion with jumps)',
    adjusted: false,
    dates: null,
    bars: generateBars(seed, inst, days),
  };
}

export function dateLabel(ds: Dataset, i: number): string {
  return ds.dates ? ds.dates[i] : `Day ${i + 1}`;
}

export function closes(ds: Dataset): number[] {
  return ds.bars.map((b) => b.close / 100);
}

// ---------- CSV import ----------

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (c === ',' && !q) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

/**
 * Parse a daily price CSV. Accepts common header names (Date, Open, High, Low,
 * Close, Adj Close / adjClose, Volume) in any order and any case.
 * Prefers adjusted columns when present.
 */
export function parsePriceCsv(text: string): { dates: string[]; bars: Bar[]; adjusted: boolean } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length);
  if (lines.length < 3) throw new Error('The file needs a header row and at least 2 rows of prices.');
  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const find = (...names: string[]) => header.findIndex((h) => names.includes(h));
  const iDate = find('date', 'timestamp', 'time', 'day');
  const iAdjClose = find('adjclose', 'adjustedclose');
  const iAdjOpen = find('adjopen');
  const iAdjHigh = find('adjhigh');
  const iAdjLow = find('adjlow');
  const iOpen = find('open');
  const iHigh = find('high');
  const iLow = find('low');
  const iClose = find('close');
  const iVol = find('volume', 'vol', 'adjvolume');
  const adjusted = iAdjClose >= 0;
  const cClose = adjusted ? iAdjClose : iClose;
  if (iDate < 0 || cClose < 0) throw new Error('Could not find a Date column and a Close column in the header.');
  // If only adjusted close exists, scale O/H/L by the adjustment ratio.
  const rows: { date: string; o: number; h: number; l: number; c: number; v: number }[] = [];
  for (let k = 1; k < lines.length; k++) {
    const f = splitCsvLine(lines[k]);
    const date = (f[iDate] ?? '').slice(0, 10);
    const c = parseFloat(f[cClose]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(c > 0)) continue;
    const rawC = iClose >= 0 ? parseFloat(f[iClose]) : c;
    const ratio = adjusted && rawC > 0 ? c / rawC : 1;
    const pick = (adjIdx: number, rawIdx: number) => {
      if (adjIdx >= 0 && parseFloat(f[adjIdx]) > 0) return parseFloat(f[adjIdx]);
      if (rawIdx >= 0 && parseFloat(f[rawIdx]) > 0) return parseFloat(f[rawIdx]) * ratio;
      return c;
    };
    rows.push({
      date,
      o: pick(iAdjOpen, iOpen),
      h: pick(iAdjHigh, iHigh),
      l: pick(iAdjLow, iLow),
      c,
      v: iVol >= 0 ? parseFloat(f[iVol]) || 0 : 0,
    });
  }
  if (rows.length < 2) throw new Error('No valid rows found. Dates must look like 2024-01-31.');
  rows.sort((a, b) => a.date.localeCompare(b.date));
  const bars: Bar[] = rows.map((r, i) => {
    const open = Math.round(r.o * 100);
    const close = Math.round(r.c * 100);
    return {
      day: i,
      open,
      close,
      high: Math.max(open, close, Math.round(r.h * 100)),
      low: Math.min(open, close, Math.round(r.l * 100)),
      volume: Math.round(r.v),
    };
  });
  return { dates: rows.map((r) => r.date), bars, adjusted };
}

// ---------- Tiingo (bring your own key) ----------

export interface TiingoRow {
  date: string;
  adjOpen: number;
  adjHigh: number;
  adjLow: number;
  adjClose: number;
  adjVolume: number;
}

export function tiingoUrl(symbol: string, startDate: string, token: string): string {
  const s = encodeURIComponent(symbol.trim().toUpperCase());
  return `https://api.tiingo.com/tiingo/daily/${s}/prices?startDate=${encodeURIComponent(startDate)}&format=json&token=${encodeURIComponent(token)}`;
}

export function datasetFromTiingo(symbol: string, rows: TiingoRow[]): Dataset {
  if (!Array.isArray(rows) || rows.length < 2) throw new Error('Tiingo returned no price rows for that symbol.');
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const bars: Bar[] = sorted.map((r, i) => {
    const open = Math.round(r.adjOpen * 100);
    const close = Math.round(r.adjClose * 100);
    return {
      day: i,
      open,
      close,
      high: Math.max(open, close, Math.round(r.adjHigh * 100)),
      low: Math.min(open, close, Math.round(r.adjLow * 100)),
      volume: Math.round(r.adjVolume ?? 0),
    };
  });
  const sym = symbol.trim().toUpperCase();
  return {
    id: `real:tiingo:${sym}`,
    symbol: sym,
    name: sym,
    kind: 'real',
    source: 'Tiingo end-of-day prices (your personal key)',
    adjusted: true,
    dates: sorted.map((r) => r.date.slice(0, 10)),
    bars,
    loadedAt: new Date().toISOString(),
  };
}

/** Fetch from Tiingo in the browser. The key is sent only to api.tiingo.com. */
export async function fetchTiingo(symbol: string, token: string, startDate = '2000-01-01'): Promise<Dataset> {
  let res: Response;
  try {
    res = await fetch(tiingoUrl(symbol, startDate, token));
  } catch {
    throw new Error(
      'The browser could not reach Tiingo (network error or blocked by CORS). Use "Import CSV" instead: download the prices from your Tiingo account and load the file here.',
    );
  }
  if (res.status === 401 || res.status === 403) throw new Error('Tiingo rejected the key. Check it on your Tiingo account page.');
  if (res.status === 404) throw new Error(`Tiingo does not know the symbol "${symbol}".`);
  if (res.status === 429) throw new Error('Tiingo rate limit reached (free plan: 50 requests per hour, 1,000 per day). Try again later.');
  if (!res.ok) throw new Error(`Tiingo error ${res.status}.`);
  const rows = (await res.json()) as TiingoRow[];
  return datasetFromTiingo(symbol, rows);
}

// ---------- Local storage of the visitor's own real data ----------

const DS_KEY = 'stockschool.realdata.v1';
const KEY_KEY = 'stockschool.tiingoKey';

export function loadRealDatasets(): Dataset[] {
  try {
    const raw = localStorage.getItem(DS_KEY);
    return raw ? (JSON.parse(raw) as Dataset[]) : [];
  } catch {
    return [];
  }
}

export function saveRealDataset(ds: Dataset): void {
  const all = loadRealDatasets().filter((d) => d.id !== ds.id);
  all.push(ds);
  try {
    localStorage.setItem(DS_KEY, JSON.stringify(all));
  } catch {
    throw new Error('Browser storage is full. Delete another real dataset first.');
  }
}

export function deleteRealDataset(id: string): void {
  localStorage.setItem(DS_KEY, JSON.stringify(loadRealDatasets().filter((d) => d.id !== id)));
}

/** The key lives only in this browser. It is never part of exports or the code. */
export function getTiingoKey(): string {
  return localStorage.getItem(KEY_KEY) ?? '';
}
export function setTiingoKey(k: string): void {
  if (k) localStorage.setItem(KEY_KEY, k.trim());
  else localStorage.removeItem(KEY_KEY);
}

export function allDatasets(): Dataset[] {
  return [...SIM_INSTRUMENTS.map((i) => simulatedDataset(i.symbol)), ...loadRealDatasets()];
}

export function datasetById(id: string): Dataset {
  const real = loadRealDatasets().find((d) => d.id === id);
  if (real) return real;
  const m = /^sim:([A-Z]+)/.exec(id);
  return simulatedDataset(m ? m[1] : SIM_INSTRUMENTS[0].symbol);
}
