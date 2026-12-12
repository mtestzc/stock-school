// Tiny DOM helpers. No framework needed for this app.

type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown> & {
  class?: string;
  style?: string;
  html?: string;
};

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'style') el.setAttribute('style', String(v));
      else if (k === 'html') el.innerHTML = String(v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      else if (k === 'value' && 'value' in el) (el as HTMLInputElement).value = String(v);
      else if (k === 'checked' && 'checked' in el) (el as HTMLInputElement).checked = !!v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el: Node, children: Child[]): void {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(String(c)));
  }
}

export function clear(el: Element): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Labeled number input bound to a callback. */
export function numField(
  label: string,
  value: number,
  onInput: (v: number) => void,
  opts: { min?: number; max?: number; step?: number; suffix?: string; prefix?: string; help?: string } = {},
): HTMLElement {
  const input = h('input', {
    type: 'number',
    value,
    min: opts.min,
    max: opts.max,
    step: opts.step ?? 'any',
    inputmode: 'decimal',
    oninput: (e: Event) => {
      const v = parseFloat((e.target as HTMLInputElement).value);
      if (!Number.isNaN(v)) onInput(v);
    },
  });
  return h(
    'label',
    { class: 'field' },
    h('span', { class: 'field-label' }, label),
    h('span', { class: 'field-input' }, opts.prefix ? h('span', { class: 'affix' }, opts.prefix) : null, input, opts.suffix ? h('span', { class: 'affix' }, opts.suffix) : null),
    opts.help ? h('span', { class: 'field-help' }, opts.help) : null,
  );
}

/** Labeled range slider showing its value. */
export function slider(
  label: string,
  value: number,
  onInput: (v: number) => void,
  opts: { min: number; max: number; step?: number; fmt?: (v: number) => string },
): HTMLElement {
  const fmt = opts.fmt ?? ((v: number) => String(v));
  const out = h('output', { class: 'slider-val' }, fmt(value));
  const input = h('input', {
    type: 'range',
    min: opts.min,
    max: opts.max,
    step: opts.step ?? 1,
    value,
    oninput: (e: Event) => {
      const v = parseFloat((e.target as HTMLInputElement).value);
      out.textContent = fmt(v);
      onInput(v);
    },
  });
  return h('label', { class: 'field slider' }, h('span', { class: 'field-label' }, label, out), input);
}

export function select<T extends string>(
  label: string,
  value: T,
  options: { value: T; label: string }[],
  onChange: (v: T) => void,
): HTMLElement {
  const sel = h(
    'select',
    { onchange: (e: Event) => onChange((e.target as HTMLSelectElement).value as T) },
    ...options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)),
  );
  return h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), sel);
}

export function stat(label: string, value: string, tone: 'up' | 'down' | 'neutral' | '' = '', sub?: string): HTMLElement {
  return h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, label), h('div', { class: `stat-value ${tone}` }, value), sub ? h('div', { class: 'stat-sub' }, sub) : null);
}

export function tone(v: number): 'up' | 'down' | 'neutral' {
  return v > 0 ? 'up' : v < 0 ? 'down' : 'neutral';
}

export function debounce<A extends unknown[]>(fn: (...a: A) => void, ms = 120): (...a: A) => void {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: A) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

export function downloadText(filename: string, text: string, type = 'application/json'): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function tabs(names: string[], active: number, onPick: (i: number) => void): HTMLElement {
  return h(
    'div',
    { class: 'tabs', role: 'tablist' },
    ...names.map((n, i) =>
      h('button', { class: `tab ${i === active ? 'active' : ''}`, role: 'tab', 'aria-selected': i === active ? 'true' : 'false', onclick: () => onPick(i) }, n),
    ),
  );
}

// Let `el.append(a, cond ? b : null)` skip null/false/undefined children
// instead of inserting the text "null". Used throughout the UI for
// conditional content.
type MaybeNode = Node | string | null | undefined | false;
declare global {
  interface ParentNode {
    append(...nodes: MaybeNode[]): void;
    replaceChildren(...nodes: MaybeNode[]): void;
  }
}
if (typeof Element !== 'undefined') {
  for (const proto of [Element.prototype, DocumentFragment.prototype, Document.prototype] as unknown as Record<string, unknown>[]) {
    for (const name of ['append', 'replaceChildren']) {
      const orig = proto[name] as (...n: (Node | string)[]) => void;
      if ((orig as unknown as { __patched?: boolean }).__patched) continue;
      const patched = function (this: ParentNode, ...nodes: MaybeNode[]) {
        return orig.apply(this, nodes.filter((n): n is Node | string => n != null && n !== false));
      };
      (patched as unknown as { __patched: boolean }).__patched = true;
      proto[name] = patched;
    }
  }
}
