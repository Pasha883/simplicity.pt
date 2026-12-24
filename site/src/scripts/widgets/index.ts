// Точка входа для монтирования всех интерактивных виджетов на странице урока и в превью админки.
import { mountCurseDim } from './curseDim';
import { mountFunctionPlot } from './functionPlot';
import { mountKmeans } from './kmeans';
import { mountLimitExplorer } from './limitExplorer';
import { mountLinreg1d } from './linreg1d';
import { mountMatmul } from './matmul';
import { mountOverfit } from './overfit';
import { mountPyCode } from './pyCode';
import { mountQuiz } from './quiz';
import { mountRlGrid } from './rlGrid';
import { el } from './shared';
import { mountTwoPointers } from './twoPointers';
import { mountVector2d } from './vector2d';

type Mounter = (body: HTMLElement, cfg: Record<string, unknown>) => void;

const MOUNTERS: Record<string, Mounter> = {
  'linreg-1d': mountLinreg1d,
  'vector-2d': mountVector2d,
  matmul: mountMatmul,
  'limit-explorer': mountLimitExplorer,
  'rl-grid': mountRlGrid,
  kmeans: mountKmeans,
  'curse-dim': mountCurseDim,
  overfit: mountOverfit,
  'function-plot': mountFunctionPlot,
  'two-pointers': mountTwoPointers,
  quiz: mountQuiz,
  'py-code': mountPyCode,
};

export function mountWidgets(root: ParentNode = document) {
  const nodes = root.querySelectorAll<HTMLElement>('.sp-widget[data-widget]');
  nodes.forEach((widgetEl) => {
    const kind = widgetEl.dataset.widget ?? '';
    if (!kind || kind === 'error' || widgetEl.dataset.bound === '1') return;

    const body = widgetEl.querySelector<HTMLElement>('.sp-widget-body');
    const mountFn = MOUNTERS[kind];
    if (!body || !mountFn) return;

    widgetEl.dataset.bound = '1';

    const mountNow = () => {
      if (widgetEl.dataset.mounted === '1') return;
      let cfg: Record<string, unknown> = {};
      try {
        cfg = JSON.parse(widgetEl.dataset.config || '{}');
      } catch {}

      try {
        widgetEl.dataset.mounted = '1';
        mountFn(body, cfg);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        body.replaceChildren(el('div', { className: 'sp-widget-error', text: `Ошибка запуска виджета: ${msg}` }));
      }
    };

    if (!(widgetEl instanceof HTMLDetailsElement) || widgetEl.open) {
      mountNow();
    } else {
      widgetEl.addEventListener('toggle', () => {
        if (widgetEl.open) mountNow();
      });
    }
  });
}

if (typeof window !== 'undefined') {
  (window as unknown as { __mountWidgets?: typeof mountWidgets }).__mountWidgets = mountWidgets;
}
