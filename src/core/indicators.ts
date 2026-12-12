// Technical indicators. Each output value at index i uses ONLY data up to and
// including index i (no peeking into the future). Values before enough data
// exists are NaN.

export function sma(xs: number[], n: number): number[] {
  const out = new Array(xs.length).fill(NaN);
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    s += xs[i];
    if (i >= n) s -= xs[i - n];
    if (i >= n - 1) out[i] = s / n;
  }
  return out;
}

export function ema(xs: number[], n: number): number[] {
  const out = new Array(xs.length).fill(NaN);
  const k = 2 / (n + 1);
  let prev = NaN;
  for (let i = 0; i < xs.length; i++) {
    if (i === n - 1) {
      let s = 0;
      for (let j = 0; j < n; j++) s += xs[j];
      prev = s / n;
      out[i] = prev;
    } else if (i >= n) {
      prev = xs[i] * k + prev * (1 - k);
      out[i] = prev;
    }
  }
  return out;
}

/** Relative Strength Index (Wilder's smoothing). 0-100. */
export function rsi(xs: number[], n = 14): number[] {
  const out = new Array(xs.length).fill(NaN);
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < xs.length; i++) {
    const d = xs[i] - xs[i - 1];
    const g = Math.max(d, 0);
    const l = Math.max(-d, 0);
    if (i <= n) {
      gain += g;
      loss += l;
      if (i === n) {
        gain /= n;
        loss /= n;
        out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
      }
    } else {
      gain = (gain * (n - 1) + g) / n;
      loss = (loss * (n - 1) + l) / n;
      out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
    }
  }
  return out;
}

export function macd(xs: number[], fast = 12, slow = 26, signal = 9) {
  const f = ema(xs, fast);
  const s = ema(xs, slow);
  const line = xs.map((_, i) => f[i] - s[i]);
  const firstValid = line.findIndex((v) => !Number.isNaN(v));
  const sig = new Array(xs.length).fill(NaN);
  if (firstValid >= 0) {
    const e = ema(line.slice(firstValid), signal);
    for (let i = 0; i < e.length; i++) sig[firstValid + i] = e[i];
  }
  const hist = line.map((v, i) => v - sig[i]);
  return { line, signal: sig, hist };
}

export function bollinger(xs: number[], n = 20, k = 2) {
  const mid = sma(xs, n);
  const upper = new Array(xs.length).fill(NaN);
  const lower = new Array(xs.length).fill(NaN);
  for (let i = n - 1; i < xs.length; i++) {
    let s = 0;
    for (let j = i - n + 1; j <= i; j++) s += (xs[j] - mid[i]) ** 2;
    const sd = Math.sqrt(s / n);
    upper[i] = mid[i] + k * sd;
    lower[i] = mid[i] - k * sd;
  }
  return { mid, upper, lower };
}

/** Average True Range: typical daily range, used for stop placement. */
export function atr(high: number[], low: number[], close: number[], n = 14): number[] {
  const tr = high.map((h, i) =>
    i === 0 ? h - low[i] : Math.max(h - low[i], Math.abs(h - close[i - 1]), Math.abs(low[i] - close[i - 1])),
  );
  const out = new Array(tr.length).fill(NaN);
  let prev = NaN;
  for (let i = 0; i < tr.length; i++) {
    if (i === n - 1) {
      prev = tr.slice(0, n).reduce((s, x) => s + x, 0) / n;
      out[i] = prev;
    } else if (i >= n) {
      prev = (prev * (n - 1) + tr[i]) / n;
      out[i] = prev;
    }
  }
  return out;
}
