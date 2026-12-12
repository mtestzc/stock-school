import { h } from '../ui/dom';

/** Standard lab layout: controls on the left, output on the right (stacked on phones). */
export function layout(el: HTMLElement): { controls: HTMLElement; out: HTMLElement } {
  const controls = h('div', { class: 'stack' });
  const out = h('div', { style: 'min-width:0' });
  el.append(h('div', { class: 'lab-grid' }, controls, out));
  return { controls, out };
}
