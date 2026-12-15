// Progressive enhancement only: every control below is a real link or button that
// already works without JavaScript (tabs link to their pages, inner windows close by link).

const root = document.documentElement;

// ---------------------------------------------------------------------------
// Theme toggle: follows the system until the visitor picks a theme.
// ---------------------------------------------------------------------------
const toggle = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');

function currentTheme(): 'light' | 'dark' {
  const forced = root.dataset.theme;
  if (forced === 'light' || forced === 'dark') return forced;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function syncToggle() {
  if (!toggle) return;
  const dark = currentTheme() === 'dark';
  toggle.setAttribute('aria-pressed', String(dark));
  toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

toggle?.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {
    /* storage unavailable: the choice lasts for this page view */
  }
  syncToggle();
});
syncToggle();

// ---------------------------------------------------------------------------
// Explorer tabs on the desktop (ARIA tabs pattern, manual URLs kept as fallback).
// ---------------------------------------------------------------------------
const tablist = document.querySelector<HTMLElement>('[data-tablist]');
const tabs = tablist ? Array.from(tablist.querySelectorAll<HTMLAnchorElement>('[role="tab"]')) : [];

function selectTab(tab: HTMLAnchorElement, { focus = false, updateHash = false } = {}) {
  for (const t of tabs) {
    const selected = t === tab;
    t.setAttribute('aria-selected', String(selected));
    t.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls') ?? '');
    if (panel) panel.hidden = !selected;
  }
  if (focus) tab.focus();
  if (updateHash) history.replaceState(null, '', `#${tab.dataset.tab}`);
}

function initTabs() {
  if (!tabs.length) return;
  for (const tab of tabs) {
    tab.addEventListener('click', (e) => {
      // Let modified clicks (new tab, new window) follow the real link.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      selectTab(tab, { updateHash: true });
    });
    tab.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(tab);
      let target: HTMLAnchorElement | undefined;
      if (e.key === 'ArrowRight') target = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') target = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') target = tabs[0];
      else if (e.key === 'End') target = tabs[tabs.length - 1];
      else if (e.key === ' ') target = tab;
      if (!target) return;
      e.preventDefault();
      selectTab(target, { focus: true, updateHash: true });
    });
  }

  // Old one-page links (/#projects, /#skills, /#contact) open the matching tab.
  const fromHash = () => {
    const id = location.hash.slice(1);
    const tab = tabs.find((t) => t.dataset.tab === id);
    if (tab) {
      restoreWindow('explorer');
      selectTab(tab);
    }
  };
  selectTab(tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? tabs[0]);
  fromHash();
  addEventListener('hashchange', fromHash);
}

// ---------------------------------------------------------------------------
// Desktop windows: the close button hides a window and leaves a taskbar button
// that brings it back. Inner pages close by link instead (see Window.astro).
// ---------------------------------------------------------------------------
const taskArea = document.querySelector<HTMLElement>('[data-tasks]');
const closable = Array.from(document.querySelectorAll<HTMLElement>('[data-window]')).filter((w) =>
  w.querySelector('[data-close]'),
);
const taskButtons = new Map<string, HTMLButtonElement>();

function restoreWindow(id: string) {
  const win = document.querySelector<HTMLElement>(`[data-window="${id}"]`);
  const btn = taskButtons.get(id);
  if (!win || !win.hidden) return;
  win.hidden = false;
  btn?.setAttribute('aria-pressed', 'true');
  win.focus({ preventScroll: true });
  win.scrollIntoView({ block: 'nearest' });
}

function closeWindow(id: string) {
  const win = document.querySelector<HTMLElement>(`[data-window="${id}"]`);
  const btn = taskButtons.get(id);
  if (!win) return;
  win.hidden = true;
  btn?.setAttribute('aria-pressed', 'false');
  btn?.focus();
}

if (taskArea) {
  for (const win of closable) {
    const id = win.dataset.window!;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'task';
    btn.textContent = win.dataset.title ?? id;
    btn.setAttribute('aria-pressed', 'true');
    btn.title = `Show or hide ${win.dataset.title ?? id}`;
    btn.addEventListener('click', () => (win.hidden ? restoreWindow(id) : closeWindow(id)));
    taskArea.append(btn);
    taskButtons.set(id, btn);
    win.querySelector<HTMLButtonElement>('[data-close]')?.addEventListener('click', () => closeWindow(id));
  }
}

// Tabs last: opening a tab from the URL may need to restore the explorer window.
initTabs();
