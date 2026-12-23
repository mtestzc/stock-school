// "Reset the whole website": wipes everything this site stored in this browser.
import { resetAllSiteData } from '../core/progress';
import { h } from './dom';
import { confirmDialog } from './modal';
import { freezeState } from './store';

export async function resetWholeSite(): Promise<void> {
  const ok = await confirmDialog({
    title: 'Reset the whole website?',
    body: [
      'This puts Stock School back to how it was on your first visit, in this browser:',
      h('ul', null,
        h('li', null, 'All lesson, quiz and challenge progress, XP, streaks and achievements'),
        h('li', null, 'Your paper trading account, orders, history and journal (back to $10,000)'),
        h('li', null, 'Saved replays, settings and theme'),
        h('li', null, 'Any real price data you loaded and your saved data-source API key'),
      ),
      h('p', null, h('b', null, 'This cannot be undone. '), 'Export a backup from Progress & settings first if you might want it back.'),
    ],
    confirmLabel: 'Reset everything',
    typeToConfirm: 'RESET',
    danger: true,
  });
  if (!ok) return;
  freezeState();
  resetAllSiteData(localStorage);
  try {
    resetAllSiteData(sessionStorage);
  } catch {
    /* sessionStorage unavailable */
  }
  location.hash = '#/';
  location.reload();
}
