export {};

// Уроки и разборы используют одинаковые панели. На планшете левая панель
// уже встроена в страницу, правая остаётся выдвижной до 1280 px.
const bar = document.querySelector<HTMLElement>('.lbar')!;
const scrim = document.querySelector<HTMLElement>('.scrim')!;
const triggers = [...bar.querySelectorAll<HTMLButtonElement>('[data-open]')];
let current: { panel: HTMLElement; trigger: HTMLButtonElement } | null = null;

function closePanel(restoreFocus = true) {
  if (!current) return;
  const { panel, trigger } = current;
  current = null;
  panel.classList.remove('open');
  panel.removeAttribute('role');
  panel.removeAttribute('aria-modal');
  trigger.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('drawer-open');
  scrim.classList.remove('is-open');
  if (restoreFocus && trigger.getClientRects().length) trigger.focus({ preventScroll: true });
}

function openPanel(id: string) {
  const trigger = triggers.find(button => button.dataset.open === id);
  const panel = document.getElementById(id);
  if (!trigger?.getClientRects().length || !panel || document.querySelector('dialog[open]')) return;
  closePanel(false);
  current = { panel, trigger };
  trigger.setAttribute('aria-expanded', 'true');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.classList.add('open');
  scrim.classList.add('is-open');
  document.documentElement.classList.add('drawer-open');
  const active = panel.querySelector('[aria-current], a.active');
  if (active) {
    const offset = active.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    panel.scrollTop += offset - panel.clientHeight / 2;
  }
  panel.querySelector<HTMLElement>('.drawer-x')?.focus({ preventScroll: true });
}

for (const trigger of triggers) {
  trigger.addEventListener('click', () => openPanel(trigger.dataset.open!));
}
for (const el of document.querySelectorAll('.drawer [data-close], .scrim')) {
  el.addEventListener('click', () => closePanel());
}
document.querySelectorAll('.drawer a').forEach(a => a.addEventListener('click', () => closePanel(false)));
for (const width of [1024, 1280]) {
  matchMedia(`(min-width: ${width}px)`).addEventListener('change', () => closePanel(false));
}
document.addEventListener('keydown', event => {
  if (!current || document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape') closePanel();
  if (event.key !== 'Tab' || !current) return;
  const items = [...current.panel.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)')];
  const first = items[0];
  const last = items[items.length - 1];
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});

// Не перехватываем прокрутку таблиц, жесты в графиках, просмотр фото и выделение текста.
let start: { x: number; y: number; time: number } | null = null;
document.addEventListener('touchstart', event => {
  start = null;
  if (event.touches.length !== 1 || !bar.getClientRects().length || window.getSelection()?.toString()) return;
  const el = event.target;
  if (!(el instanceof Element) || el.closest('dialog, .sp-widget, canvas, input, textarea, select, button, .cm-editor, pre, table, .katex-display')) return;
  for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
    if (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX)) return;
  }
  const touch = event.touches[0];
  start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
}, { passive: true });
document.addEventListener('touchmove', event => {
  if (start && Math.abs(event.touches[0].clientY - start.y) > 48) start = null;
}, { passive: true });
document.addEventListener('touchend', event => {
  const initial = start;
  start = null;
  const touch = event.changedTouches[0];
  if (!initial || !touch || event.timeStamp - initial.time > 600) return;
  const dx = touch.clientX - initial.x;
  if (Math.abs(dx) < Math.max(58, Math.abs(touch.clientY - initial.y) * 1.45)) return;
  const id = dx < 0 ? 'toc' : 'side';
  if (!current) openPanel(id);
  else if (current.panel.id !== id) closePanel();
}, { passive: true });
document.addEventListener('touchcancel', () => { start = null; }, { passive: true });
