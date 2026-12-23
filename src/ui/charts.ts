// Hand-written responsive SVG charts with a crosshair tooltip.
// Prices passed in here are in DOLLARS (not cents).

export interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
  v?: number;
}

export interface Series {
  values: number[];
  color: string;
  label: string;
  dash?: boolean;
  width?: number;
  type?: 'line' | 'bar' | 'area';
  /** Hide from tooltip. */
  quiet?: boolean;
}

export interface Band {
  lo: number[];
  hi: number[];
  color: string;
  label?: string;
}

export interface Marker {
  i: number;
  price: number;
  side: 'buy' | 'sell';
  label?: string;
}

export interface Panel {
  label: string;
  series: Series[];
  range?: [number, number];
  guides?: number[];
  height?: number;
}

export interface ChartSpec {
  labels: string[];
  candles?: Candle[];
  lines?: Series[];
  bands?: Band[];
  markers?: Marker[];
  hlines?: { y: number; color: string; label: string; dash?: boolean }[];
  vlines?: { i: number; color: string; label: string }[];
  shades?: { from: number; to: number; color: string; label?: string }[];
  volume?: boolean;
  panels?: Panel[];
  height?: number;
  yFmt?: (v: number) => string;
  /** Extra empty slots on the right, e.g. to show the hidden future area in replay. */
  padRight?: number;
  /** Label shown in the hidden area. */
  hiddenLabel?: string;
  minY?: number;
  /** Smallest allowed y range, to avoid repeated tick labels on flat data. */
  minSpan?: number;
}

const NS = 'http://www.w3.org/2000/svg';
const dflt = (v: number) => (Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 0 }) : v.toFixed(2));

function el(tag: string, attrs: Record<string, string | number>, text?: string): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text != null) e.textContent = text;
  return e;
}

function niceTicks(min: number, max: number, count = 5): number[] {
  if (!(max > min)) return [min];
  const span = max - min;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

/**
 * Draw a chart into `host`. Re-draws on resize. Returns a function that
 * detaches listeners.
 */
export function drawChart(host: HTMLElement, spec: ChartSpec): () => void {
  host.classList.add('chart-host');
  const render = () => renderChart(host, spec);
  render();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => render()) : null;
  ro?.observe(host);
  return () => ro?.disconnect();
}

function renderChart(host: HTMLElement, spec: ChartSpec) {
  const W = Math.max(280, host.clientWidth || 640);
  const n = spec.labels.length;
  const slots = n + (spec.padRight ?? 0);
  const mainH = spec.height ?? 300;
  const volH = spec.volume ? 56 : 0;
  const panels = spec.panels ?? [];
  const panelH = panels.map((p) => p.height ?? 90);
  const gap = 10;
  const top = 8;
  const bottom = 22;
  const H = top + mainH + (volH ? volH + gap : 0) + panelH.reduce((s, x) => s + x + gap, 0) + bottom;
  const left = 8;
  const right = 74;
  const plotW = W - left - right;
  const x = (i: number) => left + ((i + 0.5) / Math.max(1, slots)) * plotW;
  const bw = Math.max(1, Math.min(14, (plotW / Math.max(1, slots)) * 0.7));
  const fmt = spec.yFmt ?? dflt;

  // y range for main area
  let lo = Infinity;
  let hi = -Infinity;
  const take = (v: number) => {
    if (Number.isFinite(v)) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  };
  spec.candles?.forEach((c) => {
    take(c.l);
    take(c.h);
  });
  spec.lines?.forEach((s) => s.values.forEach(take));
  spec.bands?.forEach((b) => {
    b.lo.forEach(take);
    b.hi.forEach(take);
  });
  spec.hlines?.forEach((l) => take(l.y));
  if (spec.minY != null) take(spec.minY);
  if (!Number.isFinite(lo)) {
    lo = 0;
    hi = 1;
  }
  if (hi === lo) {
    hi += 1;
    lo -= 1;
  }
  if (spec.minSpan && hi - lo < spec.minSpan) {
    const mid = (hi + lo) / 2;
    hi = mid + spec.minSpan / 2;
    lo = mid - spec.minSpan / 2;
  }
  const padY = (hi - lo) * 0.06;
  lo -= padY;
  hi += padY;
  const y = (v: number) => top + mainH - ((v - lo) / (hi - lo)) * mainH;

  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img' }) as SVGSVGElement;

  // shades (e.g. train/test regions)
  for (const s of spec.shades ?? []) {
    const x0 = x(s.from) - plotW / slots / 2;
    const x1 = x(s.to) + plotW / slots / 2;
    svg.appendChild(el('rect', { x: x0, y: top, width: Math.max(0, x1 - x0), height: H - top - bottom, fill: s.color }));
    if (s.label) svg.appendChild(el('text', { x: x0 + 6, y: top + 14, class: 'chart-shade-label' }, s.label));
  }
  // hidden future area
  if (spec.padRight) {
    const x0 = x(n) - plotW / slots / 2;
    svg.appendChild(el('rect', { x: x0, y: top, width: left + plotW - x0, height: mainH, class: 'chart-hidden' }));
    svg.appendChild(el('text', { x: (x0 + left + plotW) / 2, y: top + mainH / 2, 'text-anchor': 'middle', class: 'chart-hidden-label' }, spec.hiddenLabel ?? 'Future hidden'));
  }

  // grid + y axis
  for (const t of niceTicks(lo, hi)) {
    svg.appendChild(el('line', { x1: left, x2: left + plotW, y1: y(t), y2: y(t), class: 'grid' }));
    svg.appendChild(el('text', { x: left + plotW + 6, y: y(t) + 4, class: 'axis' }, fmt(t)));
  }
  // x labels
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 90))));
  for (let i = 0; i < n; i += every) {
    const xi = x(i);
    const anchor = xi - left < 30 ? 'start' : left + plotW - xi < 30 ? 'end' : 'middle';
    svg.appendChild(el('text', { x: anchor === 'start' ? Math.max(left, xi - 4) : xi, y: H - 6, 'text-anchor': anchor, class: 'axis' }, spec.labels[i]));
  }

  // bands
  for (const b of spec.bands ?? []) {
    let d = '';
    let started = false;
    for (let i = 0; i < n; i++) if (Number.isFinite(b.hi[i])) { d += `${started ? 'L' : 'M'}${x(i)},${y(b.hi[i])}`; started = true; }
    for (let i = n - 1; i >= 0; i--) if (Number.isFinite(b.lo[i])) d += `L${x(i)},${y(b.lo[i])}`;
    if (d) svg.appendChild(el('path', { d: d + 'Z', fill: b.color, stroke: 'none' }));
  }

  // candles
  if (spec.candles) {
    spec.candles.forEach((c, i) => {
      const up = c.c >= c.o;
      const cls = up ? 'candle up' : 'candle down';
      svg.appendChild(el('line', { x1: x(i), x2: x(i), y1: y(c.h), y2: y(c.l), class: cls }));
      const y0 = y(Math.max(c.o, c.c));
      const y1 = y(Math.min(c.o, c.c));
      svg.appendChild(el('rect', { x: x(i) - bw / 2, y: y0, width: bw, height: Math.max(1, y1 - y0), class: cls }));
    });
  }

  // lines
  const drawLine = (s: Series, yf: (v: number) => number, baseY: number) => {
    if (s.type === 'bar') {
      s.values.forEach((v, i) => {
        if (!Number.isFinite(v)) return;
        const y0 = yf(Math.max(0, v));
        const y1 = yf(Math.min(0, v));
        svg.appendChild(el('rect', { x: x(i) - bw / 2, y: y0, width: bw, height: Math.max(1, y1 - y0), fill: v >= 0 ? 'var(--up)' : 'var(--down)', opacity: 0.6 }));
      });
      return;
    }
    let d = '';
    let pen = false;
    let firstX = 0;
    let lastX = 0;
    s.values.forEach((v, i) => {
      if (!Number.isFinite(v)) {
        pen = false;
        return;
      }
      if (!pen && !d) firstX = x(i);
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${yf(v).toFixed(1)}`;
      pen = true;
      lastX = x(i);
    });
    if (!d) return;
    if (s.type === 'area') svg.appendChild(el('path', { d: `${d}L${lastX},${baseY}L${firstX},${baseY}Z`, fill: s.color, opacity: 0.12, stroke: 'none' }));
    svg.appendChild(
      el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width ?? 1.6, 'stroke-dasharray': s.dash ? '5 4' : 'none', 'stroke-linejoin': 'round' }),
    );
  };
  spec.lines?.forEach((s) => drawLine(s, y, top + mainH));

  for (const l of spec.hlines ?? []) {
    svg.appendChild(el('line', { x1: left, x2: left + plotW, y1: y(l.y), y2: y(l.y), stroke: l.color, 'stroke-dasharray': l.dash === false ? 'none' : '4 3', 'stroke-width': 1.2 }));
    const tag = el('g', {});
    tag.appendChild(el('rect', { x: left + plotW + 1, y: y(l.y) - 9, width: right - 2, height: 18, rx: 3, fill: l.color }));
    tag.appendChild(el('text', { x: left + plotW + 5, y: y(l.y) + 4, class: 'axis tag' }, `${l.label} ${fmt(l.y)}`.slice(0, 13)));
    svg.appendChild(tag);
  }
  for (const v of spec.vlines ?? []) {
    svg.appendChild(el('line', { x1: x(v.i), x2: x(v.i), y1: top, y2: H - bottom, stroke: v.color, 'stroke-dasharray': '4 3' }));
    svg.appendChild(el('text', { x: x(v.i) + 4, y: top + 26, class: 'chart-shade-label', fill: v.color }, v.label));
  }
  for (const m of spec.markers ?? []) {
    const cy = y(m.price);
    const up = m.side === 'buy';
    const pts = up ? `${x(m.i)},${cy + 2} ${x(m.i) - 6},${cy + 12} ${x(m.i) + 6},${cy + 12}` : `${x(m.i)},${cy - 2} ${x(m.i) - 6},${cy - 12} ${x(m.i) + 6},${cy - 12}`;
    svg.appendChild(el('polygon', { points: pts, class: up ? 'marker buy' : 'marker sell' }));
  }

  // volume
  let cursorY = top + mainH + gap;
  if (spec.volume && spec.candles) {
    const vmax = Math.max(1, ...spec.candles.map((c) => c.v ?? 0));
    spec.candles.forEach((c, i) => {
      const hgt = ((c.v ?? 0) / vmax) * volH;
      svg.appendChild(el('rect', { x: x(i) - bw / 2, y: cursorY + volH - hgt, width: bw, height: hgt, class: c.c >= c.o ? 'vol up' : 'vol down' }));
    });
    svg.appendChild(el('text', { x: left + 2, y: cursorY + 10, class: 'axis halo' }, 'Volume'));
    cursorY += volH + gap;
  }

  // sub panels
  const panelYs: ((v: number) => number)[] = [];
  panels.forEach((p, k) => {
    const ph = panelH[k];
    let plo = Infinity;
    let phi = -Infinity;
    if (p.range) [plo, phi] = p.range;
    else
      p.series.forEach((s) =>
        s.values.forEach((v) => {
          if (Number.isFinite(v)) {
            plo = Math.min(plo, v);
            phi = Math.max(phi, v);
          }
        }),
      );
    if (!Number.isFinite(plo)) {
      plo = 0;
      phi = 1;
    }
    if (phi === plo) phi = plo + 1;
    const y0 = cursorY;
    const py = (v: number) => y0 + ph - ((v - plo) / (phi - plo)) * ph;
    panelYs.push(py);
    svg.appendChild(el('rect', { x: left, y: y0, width: plotW, height: ph, class: 'panel-bg' }));
    for (const g of p.guides ?? []) {
      svg.appendChild(el('line', { x1: left, x2: left + plotW, y1: py(g), y2: py(g), class: 'grid strong' }));
      svg.appendChild(el('text', { x: left + plotW + 6, y: py(g) + 4, class: 'axis' }, String(g)));
    }
    svg.appendChild(el('text', { x: left + 4, y: y0 + 12, class: 'axis' }, p.label));
    p.series.forEach((s) => drawLine(s, py, py(Math.max(plo, Math.min(phi, 0)))));
    cursorY += ph + gap;
  });

  // crosshair
  const cross = el('g', { class: 'crosshair', visibility: 'hidden' });
  const vline = el('line', { y1: top, y2: H - bottom, class: 'cross-line' });
  const hline = el('line', { x1: left, x2: left + plotW, class: 'cross-line' });
  const ytag = el('rect', { x: left + plotW + 1, width: right - 2, height: 18, rx: 3, class: 'cross-tag' });
  const ytxt = el('text', { x: left + plotW + 5, class: 'axis tag' });
  cross.append(vline, hline, ytag, ytxt);
  svg.appendChild(cross);
  const overlay = el('rect', { x: left, y: top, width: plotW, height: H - top - bottom, fill: 'transparent', style: 'cursor: crosshair; touch-action: pan-y' });
  svg.appendChild(overlay);

  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.hidden = true;

  const move = (clientX: number, clientY: number) => {
    const r = svg.getBoundingClientRect();
    const scale = W / r.width;
    const px = (clientX - r.left) * scale;
    const pyy = (clientY - r.top) * scale;
    const i = Math.round(((px - left) / plotW) * slots - 0.5);
    if (i < 0 || i >= n) {
      cross.setAttribute('visibility', 'hidden');
      tip.hidden = true;
      return;
    }
    cross.setAttribute('visibility', 'visible');
    vline.setAttribute('x1', String(x(i)));
    vline.setAttribute('x2', String(x(i)));
    if (pyy >= top && pyy <= top + mainH) {
      hline.setAttribute('y1', String(pyy));
      hline.setAttribute('y2', String(pyy));
      const val = lo + ((top + mainH - pyy) / mainH) * (hi - lo);
      ytag.setAttribute('y', String(pyy - 9));
      ytxt.setAttribute('y', String(pyy + 4));
      ytxt.textContent = fmt(val);
      hline.setAttribute('visibility', 'visible');
      ytag.setAttribute('visibility', 'visible');
      ytxt.setAttribute('visibility', 'visible');
    } else {
      hline.setAttribute('visibility', 'hidden');
      ytag.setAttribute('visibility', 'hidden');
      ytxt.setAttribute('visibility', 'hidden');
    }
    const rows: string[] = [`<b>${spec.labels[i]}</b>`];
    const c = spec.candles?.[i];
    if (c) rows.push(`O ${fmt(c.o)} H ${fmt(c.h)} L ${fmt(c.l)} C <b class="${c.c >= c.o ? 'up' : 'down'}">${fmt(c.c)}</b>${c.v ? ` · Vol ${(c.v / 1e6).toFixed(2)}M` : ''}`);
    for (const s of spec.lines ?? []) if (!s.quiet && Number.isFinite(s.values[i])) rows.push(`<i style="background:${s.color}"></i>${s.label}: ${fmt(s.values[i])}`);
    for (const p of panels) for (const s of p.series) if (!s.quiet && Number.isFinite(s.values[i])) rows.push(`<i style="background:${s.color}"></i>${s.label}: ${s.values[i].toFixed(2)}`);
    for (const m of spec.markers ?? []) if (m.i === i) rows.push(`<span class="${m.side === 'buy' ? 'up' : 'down'}">${m.label ?? m.side.toUpperCase()}</span>`);
    tip.innerHTML = rows.join('<br>');
    tip.hidden = false;
    const hostR = host.getBoundingClientRect();
    const tx = clientX - hostR.left;
    tip.style.left = `${tx > hostR.width / 2 ? tx - tip.offsetWidth - 12 : tx + 12}px`;
    tip.style.top = `${Math.max(0, clientY - hostR.top - 20)}px`;
  };
  overlay.addEventListener('pointermove', (e) => move((e as PointerEvent).clientX, (e as PointerEvent).clientY));
  overlay.addEventListener('pointerdown', (e) => move((e as PointerEvent).clientX, (e as PointerEvent).clientY));
  overlay.addEventListener('pointerleave', () => {
    cross.setAttribute('visibility', 'hidden');
    tip.hidden = true;
  });

  host.replaceChildren(svg, tip);
  void panelYs;
}

/** Simple histogram. Returns an SVG element. */
export function histogramSvg(
  bins: { x0: number; x1: number; count: number }[],
  opts: { width?: number; height?: number; color?: string; xFmt?: (v: number) => string; markers?: { x: number; label: string; color: string }[]; overlay?: (x: number) => number } = {},
): SVGSVGElement {
  const W = opts.width ?? 600;
  const H = opts.height ?? 200;
  const pad = { l: 8, r: 8, t: 10, b: 24 };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', preserveAspectRatio: 'none', style: 'width:100%;height:auto' }) as SVGSVGElement;
  if (!bins.length) return svg;
  const xmin = bins[0].x0;
  const xmax = bins[bins.length - 1].x1;
  const cmax = Math.max(1, ...bins.map((b) => b.count));
  const total = bins.reduce((s, b) => s + b.count, 0);
  const sx = (v: number) => pad.l + ((v - xmin) / (xmax - xmin || 1)) * (W - pad.l - pad.r);
  const sy = (c: number) => H - pad.b - (c / cmax) * (H - pad.t - pad.b);
  for (const b of bins) {
    svg.appendChild(el('rect', { x: sx(b.x0) + 0.5, y: sy(b.count), width: Math.max(0.5, sx(b.x1) - sx(b.x0) - 1), height: H - pad.b - sy(b.count), fill: opts.color ?? 'var(--accent)', opacity: 0.75 }));
  }
  if (opts.overlay) {
    let d = '';
    const w = bins[0].x1 - bins[0].x0;
    for (let i = 0; i <= 80; i++) {
      const xv = xmin + ((xmax - xmin) * i) / 80;
      const c = opts.overlay(xv) * total * w;
      d += `${i ? 'L' : 'M'}${sx(xv)},${sy(Math.min(c, cmax * 1.2))}`;
    }
    svg.appendChild(el('path', { d, fill: 'none', stroke: 'var(--warn)', 'stroke-width': 1.5 }));
  }
  for (const m of opts.markers ?? []) {
    svg.appendChild(el('line', { x1: sx(m.x), x2: sx(m.x), y1: pad.t, y2: H - pad.b, stroke: m.color, 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }));
    svg.appendChild(el('text', { x: sx(m.x) + 3, y: pad.t + 10, class: 'axis', fill: m.color }, m.label));
  }
  const f = opts.xFmt ?? ((v: number) => v.toFixed(2));
  for (let i = 0; i <= 4; i++) {
    const v = xmin + ((xmax - xmin) * i) / 4;
    svg.appendChild(el('text', { x: sx(v), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === 4 ? 'end' : 'middle', class: 'axis' }, f(v)));
  }
  return svg;
}

/** Scatter plot with optional fitted line. */
export function scatterSvg(
  xs: number[],
  ys: number[],
  opts: { line?: { a: number; b: number }; xLabel?: string; yLabel?: string; width?: number; height?: number } = {},
): SVGSVGElement {
  const W = opts.width ?? 520;
  const H = opts.height ?? 320;
  const pad = 34;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', style: 'width:100%;height:auto' }) as SVGSVGElement;
  const range = (a: number[]) => {
    let lo = Math.min(0, ...a);
    let hi = Math.max(0, ...a);
    if (hi === lo) hi = lo + 1;
    const pad = (hi - lo) * 0.08;
    return [lo - pad, hi + pad];
  };
  const [x0, x1] = range(xs);
  const [y0, y1] = range(ys);
  const sx = (v: number) => pad + ((v - x0) / (x1 - x0)) * (W - 2 * pad);
  const sy = (v: number) => H - pad - ((v - y0) / (y1 - y0)) * (H - 2 * pad);
  svg.appendChild(el('line', { x1: sx(x0), x2: sx(x1), y1: sy(0), y2: sy(0), class: 'grid strong' }));
  svg.appendChild(el('line', { x1: sx(0), x2: sx(0), y1: sy(y0), y2: sy(y1), class: 'grid strong' }));
  for (const [v, lbl] of [[x0, x0.toFixed(2)], [x1, x1.toFixed(2)]] as [number, string][]) svg.appendChild(el('text', { x: sx(v), y: sy(0) + 14, 'text-anchor': 'middle', class: 'axis' }, lbl));
  for (const [v, lbl] of [[y0, y0.toFixed(2)], [y1, y1.toFixed(2)]] as [number, string][]) svg.appendChild(el('text', { x: sx(0) + 4, y: sy(v) + 4, class: 'axis' }, lbl));
  for (let i = 0; i < xs.length; i++) svg.appendChild(el('circle', { cx: sx(xs[i]), cy: sy(ys[i]), r: 2.2, fill: 'var(--accent)', opacity: 0.45 }));
  if (opts.line) {
    const { a, b } = opts.line;
    svg.appendChild(el('line', { x1: sx(x0), y1: sy(a + b * x0), x2: sx(x1), y2: sy(a + b * x1), stroke: 'var(--warn)', 'stroke-width': 2 }));
  }
  if (opts.xLabel) svg.appendChild(el('text', { x: W - pad, y: H - 8, 'text-anchor': 'end', class: 'axis' }, opts.xLabel));
  if (opts.yLabel) svg.appendChild(el('text', { x: pad + 4, y: pad - 12, class: 'axis' }, opts.yLabel));
  return svg;
}

/** x/y line plot with a numeric x axis (payoff diagrams, frontiers). */
export function xyPlot(
  series: { pts: [number, number][]; color: string; label: string; dash?: boolean }[],
  opts: { width?: number; height?: number; xFmt?: (v: number) => string; yFmt?: (v: number) => string; zeroLine?: boolean; vline?: { x: number; label: string; color: string }[]; points?: { x: number; y: number; color: string; label?: string }[] } = {},
): SVGSVGElement {
  const W = opts.width ?? 560;
  const H = opts.height ?? 280;
  const pad = { l: 56, r: 14, t: 12, b: 26 };
  const all = series.flatMap((s) => s.pts).concat((opts.points ?? []).map((p) => [p.x, p.y] as [number, number]));
  let x0 = Math.min(...all.map((p) => p[0]));
  let x1 = Math.max(...all.map((p) => p[0]));
  let y0 = Math.min(...all.map((p) => p[1]));
  let y1 = Math.max(...all.map((p) => p[1]));
  if (opts.zeroLine) {
    y0 = Math.min(y0, 0);
    y1 = Math.max(y1, 0);
  }
  if (x1 === x0) x1 = x0 + 1;
  if (y1 === y0) y1 = y0 + 1;
  const py = (y1 - y0) * 0.08;
  y0 -= py;
  y1 += py;
  const sx = (v: number) => pad.l + ((v - x0) / (x1 - x0)) * (W - pad.l - pad.r);
  const sy = (v: number) => H - pad.b - ((v - y0) / (y1 - y0)) * (H - pad.t - pad.b);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', style: 'width:100%;height:auto' }) as SVGSVGElement;
  const yf = opts.yFmt ?? dflt;
  const xf = opts.xFmt ?? dflt;
  for (const t of niceTicks(y0, y1, 5)) {
    svg.appendChild(el('line', { x1: pad.l, x2: W - pad.r, y1: sy(t), y2: sy(t), class: t === 0 && opts.zeroLine ? 'grid strong' : 'grid' }));
    svg.appendChild(el('text', { x: pad.l - 6, y: sy(t) + 4, 'text-anchor': 'end', class: 'axis' }, yf(t)));
  }
  for (const t of niceTicks(x0, x1, 6)) svg.appendChild(el('text', { x: sx(t), y: H - 8, 'text-anchor': 'middle', class: 'axis' }, xf(t)));
  for (const v of opts.vline ?? []) {
    svg.appendChild(el('line', { x1: sx(v.x), x2: sx(v.x), y1: pad.t, y2: H - pad.b, stroke: v.color, 'stroke-dasharray': '4 3' }));
    svg.appendChild(el('text', { x: sx(v.x) + 4, y: pad.t + 12, class: 'axis', fill: v.color }, v.label));
  }
  for (const s of series) {
    const d = s.pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join('');
    svg.appendChild(el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-dasharray': s.dash ? '5 4' : 'none' }));
  }
  for (const p of opts.points ?? []) {
    svg.appendChild(el('circle', { cx: sx(p.x), cy: sy(p.y), r: 5, fill: p.color, stroke: 'var(--bg)', 'stroke-width': 2 }));
    if (p.label) svg.appendChild(el('text', { x: sx(p.x) + 8, y: sy(p.y) - 6, class: 'axis', fill: p.color }, p.label));
  }
  return svg;
}

export function legend(items: { color: string; label: string; dash?: boolean }[]): HTMLElement {
  const d = document.createElement('div');
  d.className = 'legend';
  d.innerHTML = items.map((i) => `<span><i style="background:${i.color}${i.dash ? ';opacity:.6' : ''}"></i>${i.label}</span>`).join('');
  return d;
}

export function candlesFromBars(bars: { open: number; high: number; low: number; close: number; volume: number }[]): Candle[] {
  return bars.map((b) => ({ o: b.open / 100, h: b.high / 100, l: b.low / 100, c: b.close / 100, v: b.volume }));
}
