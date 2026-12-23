// A small in-page confirmation dialog (used instead of window.confirm for
// destructive actions, so we can require typing a word to confirm).
import { h } from './dom';

export interface ConfirmOptions {
  title: string;
  body: (HTMLElement | string)[];
  confirmLabel: string;
  /** If set, the user must type this word before the confirm button enables. */
  typeToConfirm?: string;
  danger?: boolean;
}

export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const confirmBtn = h('button', { class: `btn ${opts.danger ? 'danger' : 'primary'}`, disabled: !!opts.typeToConfirm }, opts.confirmLabel) as HTMLButtonElement;
    const cancelBtn = h('button', { class: 'btn ghost' }, 'Cancel') as HTMLButtonElement;
    const input = opts.typeToConfirm
      ? (h('input', {
          type: 'text',
          autocomplete: 'off',
          spellcheck: 'false',
          'aria-label': `Type ${opts.typeToConfirm} to confirm`,
          placeholder: opts.typeToConfirm,
          oninput: () => (confirmBtn.disabled = input!.value.trim().toUpperCase() !== opts.typeToConfirm!.toUpperCase()),
        }) as HTMLInputElement)
      : null;
    const box = h(
      'div',
      { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' },
      h('h2', { id: 'modal-title' }, opts.title),
      ...opts.body.map((b) => (typeof b === 'string' ? h('p', null, b) : b)),
      input ? h('label', { class: 'field' }, h('span', { class: 'field-label' }, `Type ${opts.typeToConfirm} to confirm`), input) : null,
      h('div', { class: 'row modal-actions' }, cancelBtn, confirmBtn),
    );
    const overlay = h('div', { class: 'modal-overlay' }, box);
    const close = (ok: boolean) => {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      prevFocus?.focus?.();
      resolve(ok);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
      if (e.key === 'Enter' && !confirmBtn.disabled && document.activeElement !== cancelBtn) close(true);
    };
    cancelBtn.onclick = () => close(false);
    confirmBtn.onclick = () => close(true);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(false); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    (input ?? cancelBtn).focus();
  });
}
