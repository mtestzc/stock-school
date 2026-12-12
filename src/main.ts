import './styles.css';
import { h } from './ui/dom';
import { getState, levelOf, subscribe } from './ui/store';
import { badge, setDataBadge } from './ui/badge';
import { homePage } from './pages/home';
import { coursePage, lessonPage } from './pages/course';
import { tradePage } from './pages/trade';
import { orderBookPage } from './pages/orderbook';
import { replayPage } from './pages/replay';
import { backtestPage } from './pages/backtest';
import { monteCarloPage } from './pages/montecarlo';
import { dataPage } from './pages/data';
import { aboutPage, glossaryPage, profilePage } from './pages/misc';

export type Cleanup = (() => void) | void;
export type Page = (root: HTMLElement, params: string[]) => Cleanup;

const routes: { re: RegExp; page: Page; nav: string }[] = [
  { re: /^\/?$/, page: homePage, nav: '/' },
  { re: /^\/course$/, page: coursePage, nav: '/course' },
  { re: /^\/lesson\/([a-z0-9]+)(?:\/(learn|lab|quiz|challenge))?$/, page: lessonPage, nav: '/course' },
  { re: /^\/trade$/, page: tradePage, nav: '/trade' },
  { re: /^\/orderbook$/, page: orderBookPage, nav: '/orderbook' },
  { re: /^\/replay$/, page: replayPage, nav: '/replay' },
  { re: /^\/backtest$/, page: backtestPage, nav: '/backtest' },
  { re: /^\/montecarlo$/, page: monteCarloPage, nav: '/montecarlo' },
  { re: /^\/data$/, page: dataPage, nav: '/data' },
  { re: /^\/glossary$/, page: glossaryPage, nav: '/glossary' },
  { re: /^\/profile$/, page: profilePage, nav: '/profile' },
  { re: /^\/about$/, page: aboutPage, nav: '/about' },
];

const NAV = [
  { title: 'Learn', items: [['/', '🏠', 'Dashboard'], ['/course', '🎓', 'Course'], ['/glossary', '📖', 'Glossary']] },
  {
    title: 'Simulators',
    items: [
      ['/trade', '💹', 'Paper Trading'],
      ['/orderbook', '📚', 'Order Book'],
      ['/replay', '⏪', 'Historical Replay'],
      ['/backtest', '🧪', 'Backtester'],
      ['/montecarlo', '🎲', 'Monte Carlo Risk'],
    ],
  },
  { title: 'You', items: [['/data', '🗄️', 'Data sources'], ['/profile', '👤', 'Progress & settings'], ['/about', 'ℹ️', 'About & sources']] },
];

const BOTTOM = [
  ['/', '🏠', 'Home'],
  ['/course', '🎓', 'Learn'],
  ['/trade', '💹', 'Trade'],
  ['/backtest', '🧪', 'Test'],
  ['/profile', '👤', 'Me'],
];

const root = document.getElementById('app')!;
const xpChip = h('a', { class: 'xp-chip', href: '#/profile', style: 'text-decoration:none' });
const app = h('div', { class: 'app' });
const main = h('main', { class: 'main', id: 'main' });
const sidebar = h('nav', { class: 'sidebar nav', 'aria-label': 'Main' });
const bottom = h('nav', { class: 'bottom-nav', 'aria-label': 'Quick' });

function applyTheme() {
  const t = getState().settings.theme;
  const dark = t === 'dark' || (t === 'auto' && !window.matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

function renderXp() {
  const s = getState();
  const lv = levelOf(s.xp);
  xpChip.replaceChildren(
    h('span', { class: 'xp-text' }, `Lv ${lv.level} · ${s.xp} XP`),
    h('span', { class: 'xp-bar', title: `${lv.into} / ${lv.need} XP to next level` }, h('i', { style: `width:${(100 * lv.into) / lv.need}%` })),
  );
}

function buildShell() {
  const toggle = () => app.classList.toggle('nav-open');
  const topbar = h(
    'header',
    { class: 'topbar' },
    h('button', { class: 'menu-btn', 'aria-label': 'Menu', onclick: toggle }, '☰'),
    h('a', { class: 'brand', href: '#/' }, h('span', { class: 'logo' }, '↗'), h('span', null, 'Stock', h('span', { class: 'name-long' }, ' School'))),
    h('span', { class: 'spacer' }),
    badge,
    xpChip,
  );
  for (const g of NAV) {
    sidebar.appendChild(
      h('div', { class: 'nav-group' }, h('div', { class: 'nav-title' }, g.title), ...g.items.map(([href, ico, label]) => h('a', { href: `#${href}`, 'data-nav': href }, h('span', { class: 'ico' }, ico), label))),
    );
  }
  sidebar.appendChild(h('div', { class: 'small muted', style: 'padding:10px' }, 'Educational only. No real money, no broker connections. Not financial advice.'));
  for (const [href, ico, label] of BOTTOM) bottom.appendChild(h('a', { href: `#${href}`, 'data-nav': href }, h('span', { class: 'ico' }, ico), label));
  app.append(topbar, sidebar, h('div', { class: 'scrim', onclick: toggle }), main, bottom);
  root.appendChild(app);
}

let cleanup: Cleanup;

function route() {
  const path = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  const match = routes.map((r) => ({ r, m: r.re.exec(path) })).find((x) => x.m);
  if (typeof cleanup === 'function') cleanup();
  cleanup = undefined;
  app.classList.remove('nav-open');
  main.replaceChildren();
  setDataBadge(null);
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.getAttribute('data-nav') === (match?.r.nav ?? '')));
  const host = h('div', { class: 'page' });
  main.appendChild(host);
  if (!match) {
    host.append(h('h1', null, 'Page not found'), h('a', { href: '#/' }, 'Go home'));
    return;
  }
  cleanup = match.r.page(host, match.m!.slice(1).filter((x) => x != null) as string[]);
  window.scrollTo(0, 0);
  main.focus?.();
}

buildShell();
applyTheme();
renderXp();
subscribe(() => {
  renderXp();
  applyTheme();
});
window.matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
window.addEventListener('hashchange', route);
route();
