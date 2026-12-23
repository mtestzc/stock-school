import { GENERAL_SOURCES, glossary, LESSON_ORDER, LEVELS, lessonNumber } from '../content/course';
import { createAccount } from '../core/portfolio';
import { exportJson, lessonProgress, streak, validateImport } from '../core/progress';
import { h, downloadText } from '../ui/dom';
import { resetWholeSite } from '../ui/reset';
import { ACHIEVEMENTS, getState, levelOf, setState, toast, update } from '../ui/store';

export function glossaryPage(root: HTMLElement) {
  root.classList.add('narrow');
  const all = glossary();
  const listEl = h('div');
  const search = h('input', { type: 'search', placeholder: `Search ${all.length} terms…`, oninput: () => draw() });
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const items = all.filter((t) => !q || t.term.toLowerCase().includes(q) || t.def.toLowerCase().includes(q));
    listEl.replaceChildren(
      ...items.map((t) => h('div', { class: 'gloss-item' }, h('b', null, t.term), h('div', null, t.def), h('a', { class: 'small', href: `#/lesson/${t.lessonId}` }, `Lesson ${lessonNumber(t.lessonId)}: ${t.lessonTitle}`))),
      items.length ? null : h('div', { class: 'empty' }, 'No matching terms.'),
    );
  };
  root.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Glossary'), h('p', null, 'Every new word from every lesson, in plain English.'))), search, listEl);
  draw();
}

export function profilePage(root: HTMLElement) {
  root.classList.add('narrow');
  const s = getState();
  const lv = levelOf(s.xp);
  const passed = LESSON_ORDER.filter((id) => lessonProgress(s, id).passed).length;
  const challenges = LESSON_ORDER.filter((id) => lessonProgress(s, id).challengeDone).length;
  const fileInput = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    class: 'hidden',
    onchange: async (e: Event) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      try {
        const next = validateImport(JSON.parse(await f.text()));
        if (!window.confirm('Replace your current progress with the imported file?')) return;
        setState(next);
        toast('Progress imported.', 'success');
        location.reload();
      } catch (err) {
        toast(`Import failed: ${(err as Error).message}`, 'error');
      }
    },
  }) as HTMLInputElement;

  root.append(
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Progress & settings'), h('p', null, 'Everything is saved in this browser. Export a backup file to move it to another device.'))),
    h('div', { class: 'stats' }, h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Level'), h('div', { class: 'stat-value' }, String(lv.level)), h('div', { class: 'stat-sub' }, `${lv.into}/${lv.need} XP to next`)), h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'XP'), h('div', { class: 'stat-value' }, String(s.xp))), h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Lessons passed'), h('div', { class: 'stat-value' }, `${passed}/${LESSON_ORDER.length}`)), h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Challenges'), h('div', { class: 'stat-value' }, `${challenges}/${LESSON_ORDER.length}`)), h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Streak'), h('div', { class: 'stat-value' }, `${streak(s)}d`))),
    h('h2', { style: 'margin-top:22px' }, 'Achievements'),
    h('div', { class: 'grid g3' }, ...ACHIEVEMENTS.map((a) => h('div', { class: `ach ${s.achievements.includes(a.id) ? '' : 'locked'}` }, h('span', { class: 'ico' }, a.icon), h('div', null, h('b', null, a.title), h('div', { class: 'small muted' }, a.desc))))),
    h('h2', { style: 'margin-top:22px' }, 'Quiz scores'),
    h(
      'div',
      { class: 'card table-wrap' },
      h(
        'table',
        { class: 'data' },
        h('thead', null, h('tr', null, h('th', null, 'Lesson'), h('th', { class: 'num' }, 'Best'), h('th', { class: 'num' }, 'Attempts'), h('th', null, 'Challenge'))),
        h('tbody', null, ...LEVELS.flatMap((l) => l.lessons.map((x) => { const p = lessonProgress(s, x.id); return h('tr', null, h('td', null, h('a', { href: `#/lesson/${x.id}` }, `${lessonNumber(x.id)} ${x.title}`)), h('td', { class: `num ${p.passed ? 'up' : ''}` }, p.attempts ? `${Math.round(p.bestScore * 100)}%` : '–'), h('td', { class: 'num' }, String(p.attempts)), h('td', null, p.challengeDone ? '★' : '')); }))),
      ),
    ),
    h('h2', { style: 'margin-top:22px' }, 'Backup'),
    h(
      'div',
      { class: 'card row' },
      h('button', { class: 'btn primary', onclick: () => downloadText(`stock-school-progress-${new Date().toISOString().slice(0, 10)}.json`, exportJson(getState())) }, '⬇ Export progress'),
      h('button', { class: 'btn', onclick: () => fileInput.click() }, '⬆ Import progress'),
      fileInput,
      h('span', { class: 'small muted' }, 'Exports include lessons, XP, paper account and journal. They never include API keys or real market data.'),
    ),
    h('h2', { style: 'margin-top:22px' }, 'Settings'),
    h(
      'div',
      { class: 'card stack' },
      h(
        'label',
        { class: 'field' },
        h('span', { class: 'field-label' }, 'Theme'),
        h('select', { onchange: (e: Event) => update((x) => (x.settings.theme = (e.target as HTMLSelectElement).value as 'dark' | 'light' | 'auto')) }, ...(['auto', 'dark', 'light'] as const).map((t) => h('option', { value: t, selected: s.settings.theme === t }, t[0].toUpperCase() + t.slice(1)))),
      ),
      h(
        'label',
        { class: 'field' },
        h('span', { class: 'field-label' }, 'Paper trading commission per order (applies after reset)'),
        h('span', { class: 'field-input' }, h('span', { class: 'affix' }, '$'), h('input', { type: 'number', min: 0, step: 0.5, value: s.trader.account.fees.perOrder / 100, onchange: (e: Event) => update((x) => (x.trader.account.fees.perOrder = Math.max(0, Math.round(parseFloat((e.target as HTMLInputElement).value || '0') * 100)))) })),
      ),
      h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: !!s.flags.unlockAll, onchange: (e: Event) => update((x) => (x.flags.unlockAll = (e.target as HTMLInputElement).checked)) }), 'Unlock all lessons (for reviewing or teaching; skips the quiz gate)'),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn ghost', onclick: () => { if (window.confirm('Reset the paper trading account to $10,000? Trades and journal will be cleared.')) { update((x) => (x.trader.account = createAccount(1_000_000, x.trader.account.fees))); toast('Paper account reset.', 'info'); } } }, 'Reset paper account'),
      ),
    ),
    h(
      'div',
      { class: 'card danger-zone', style: 'margin-top:16px' },
      h('h2', null, 'Reset the whole website'),
      h('p', { class: 'small muted' }, 'Start completely fresh: erases all progress, XP, achievements, the paper account and journal, settings, loaded real data and your saved API key from this browser. Nothing is stored anywhere else, so this cannot be undone.'),
      h('button', { class: 'btn danger', onclick: () => void resetWholeSite() }, 'Reset everything…'),
    ),
  );
}

export function aboutPage(root: HTMLElement) {
  root.classList.add('narrow');
  root.append(
    h('h1', null, 'About & sources'),
    h(
      'div',
      { class: 'card lesson-body stack' },
      h('h3', { style: 'margin-top:0' }, 'What this is'),
      h('p', null, 'Stock School is a free, self-paced course that teaches stocks from zero: foundations, buying and selling, long-term investing, trading, quantitative methods, and safety. Every lesson has an explanation, an interactive lab, a quiz and a challenge, plus five simulators.'),
      h('h3', null, 'Honesty policy'),
      h('ul', null, h('li', null, 'Nobody can reliably predict stock prices. Nothing here claims to.'), h('li', null, 'Simulated data is always labeled SIMULATED and never presented as real.'), h('li', null, 'Real data is only what you load with your own key or file, labeled REAL with its source.'), h('li', null, 'No real money, no brokerage connections, no trading accounts.'), h('li', null, 'This is education, not financial, investment or tax advice.')),
      h('h3', null, 'Privacy'),
      h('p', null, 'There are no accounts, cookies, analytics or servers. Your progress, paper account, real datasets and API key are stored only in your browser\'s local storage. Exports never include your key.'),
      h('h3', null, 'Rules and facts are dated'),
      h('p', null, 'Trading and tax rules were checked against official sources in December 2026. Rules change: always check the source before relying on a number.'),
      h('h3', null, 'Main sources'),
      h('ul', { class: 'sources' }, ...GENERAL_SOURCES.map((s) => h('li', null, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.label)))),
      h('p', { class: 'small muted' }, 'Each lesson also lists its own sources at the bottom of the Learn tab.'),
    ),
  );
}
