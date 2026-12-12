import type { Dataset } from '../core/data';
import { allDatasets, datasetById } from '../core/data';
import { h } from './dom';

/** A select box listing simulated and real datasets, grouped and clearly labeled. */
export function datasetPicker(currentId: string, onPick: (ds: Dataset) => void, opts: { label?: string } = {}): HTMLElement {
  const all = allDatasets();
  const sims = all.filter((d) => d.kind === 'simulated');
  const reals = all.filter((d) => d.kind === 'real');
  const sel = h(
    'select',
    { onchange: (e: Event) => onPick(datasetById((e.target as HTMLSelectElement).value)) },
    h('optgroup', { label: 'SIMULATED (random model, not real)' }, ...sims.map((d) => h('option', { value: d.id, selected: d.id === currentId }, `${d.symbol} · ${d.name}`))),
    reals.length
      ? h('optgroup', { label: 'REAL (your own data, personal use)' }, ...reals.map((d) => h('option', { value: d.id, selected: d.id === currentId }, `${d.symbol} · ${d.dates![0]} → ${d.dates![d.dates!.length - 1]}`)))
      : h('optgroup', { label: 'REAL: none loaded (see Data sources)' }),
  );
  return h('label', { class: 'field' }, h('span', { class: 'field-label' }, opts.label ?? 'Dataset'), sel);
}
