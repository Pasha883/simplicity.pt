// Виджет-песочница Python прямо внутри урока (Pyodide Web Worker + редактор с Ctrl+Enter).
import { createPyEditor } from '../py-editor';
import { resolveRunError, runPython, warmupPyodide, type PyPackageName, type PyRunResult } from '../py-runner';
import { el } from './shared';

export function mountPyCode(body: HTMLElement, cfg: Record<string, unknown>) {
  const starter = String(cfg.code ?? cfg.starter ?? '# напишите код\n').trimEnd();
  const setupCode = cfg.setup ? String(cfg.setup) : '';
  const testCode = cfg.tests ? String(cfg.tests) : '';
  const hint = cfg.hint ? String(cfg.hint) : '';
  const rawPkgs = Array.isArray(cfg.packages) ? cfg.packages : [];
  const packages = rawPkgs.filter((p): p is PyPackageName => p === 'numpy' || p === 'pandas');
  const minLines = Math.max(5, Math.min(18, Number(cfg.minLines) || Math.min(12, starter.split('\n').length + 1)));

  const wrap = el('div', { className: 'py-widget' });

  const metaRow = el('div', { className: 'py-meta-row' });
  const pkgBox = el('div', { className: 'py-pkgs' });
  pkgBox.append(el('span', { className: 'chip mono', text: 'Python 3.12' }));
  for (const pkg of packages) {
    pkgBox.append(el('span', { className: 'chip hot mono', text: pkg }));
  }
  const statusEl = el('span', { className: 'py-status mono muted', text: 'Запускаем среду…' });
  metaRow.append(pkgBox, statusEl);

  const editorHost = el('div', { className: 'py-editor-host' });

  const actions = el('div', { className: 'py-actions' });
  const runBtn = el('button', {
    className: 'sp-btn primary',
    type: 'button',
    text: testCode ? '▶ Проверить' : '▶ Запустить',
  });
  const resetBtn = el('button', { className: 'sp-btn sm', type: 'button', text: 'Сбросить' });
  const kbdHint = el('span', { className: 'py-kbd-hint mono muted', text: 'Ctrl+Enter' });
  actions.append(runBtn, resetBtn, kbdHint);

  const casesBox = el('div', { className: 'py-cases' });
  casesBox.hidden = true;

  const outLabel = el('div', { className: 'py-out-wrap' });
  const outTitle = el('div', { className: 'py-out-hdr mono muted', text: 'вывод (stdout)' });
  const outPre = el('pre', { className: 'py-out mono' });
  outLabel.append(outTitle, outPre);
  outLabel.hidden = true;

  const errPre = el('pre', { className: 'py-err mono' });
  errPre.hidden = true;

  let busy = false;
  let lastEditTime = 0;

  const setStatus = (phase: string, detail: string) => {
    statusEl.textContent = detail;
    statusEl.classList.toggle('is-ready', phase === 'ready');
    statusEl.classList.toggle('is-busy', phase === 'core' || phase === 'packages' || phase === 'running');
  };

  const renderResult = (res: PyRunResult) => {
    if (res.stdout.trim()) {
      outPre.textContent = res.stdout.replace(/\n$/, '');
      outLabel.hidden = false;
    } else {
      outPre.textContent = '';
      outLabel.hidden = true;
    }

    if (res.error) {
      errPre.textContent = res.error;
      errPre.hidden = false;
    } else {
      errPre.textContent = '';
      errPre.hidden = true;
    }
    editor.setError(resolveRunError(res));

    if (testCode) {
      casesBox.replaceChildren();
      const summary = el('div', {
        className: `py-cases-head mono ${res.ok ? 'is-ok' : 'is-bad'}`,
        text: res.ok
          ? `✓ Все проверки пройдены (${res.passed}/${res.total})`
          : res.error
            ? '× Ошибка выполнения'
            : `× Пройдено ${res.passed} из ${res.total}`,
      });
      casesBox.append(summary);
      for (const c of res.cases) {
        const row = el('div', { className: `py-case-row mono ${c.ok ? 'is-ok' : 'is-bad'}` });
        row.append(
          el('span', { className: 'py-case-mark', text: c.ok ? '✓' : '×' }),
          el('span', { className: 'py-case-name', text: c.name }),
        );
        if (!c.ok && c.error) {
          row.append(el('span', { className: 'py-case-err', text: c.error }));
        }
        casesBox.append(row);
      }
      casesBox.hidden = false;
    } else if (!res.stdout.trim() && !res.error) {
      outPre.textContent = '(выполнено без вывода)';
      outLabel.hidden = false;
    }

    setStatus('ready', `готово · ${res.ms} мс`);
  };

  const handleRun = async () => {
    if (busy) return;
    busy = true;
    runBtn.disabled = true;
    editor.setError(null);
    setStatus('running', 'Выполняем…');
    try {
      const res = await runPython(
        {
          code: editor.getValue(),
          packages,
          setupCode,
          testCode,
          mode: testCode ? 'tests' : 'free',
        },
        (phase, detail) => {
          if (phase !== 'ready') setStatus(phase, detail);
        },
      );
      renderResult(res);
    } finally {
      busy = false;
      runBtn.disabled = false;
    }
  };

  const editor = createPyEditor(editorHost, {
    value: starter,
    minLines,
    packages,
    ariaLabel: 'Редактор кода Python',
    onRun: handleRun,
    onChange: () => {
      lastEditTime = Date.now();
    },
  });

  runBtn.addEventListener('click', handleRun);
  resetBtn.addEventListener('click', () => {
    if (busy) return;
    editor.setValue(starter, true);
    editor.setError(null);
    outLabel.hidden = true;
    errPre.hidden = true;
    casesBox.hidden = true;
    if (lastEditTime >= 0) editor.focus();
  });

  wrap.append(metaRow, editorHost, actions, casesBox, outLabel, errPre);

  if (hint) {
    const det = document.createElement('details');
    det.className = 'py-hint';
    const sum = el('summary', { className: 'mono muted', text: 'Подсказка' });
    const hBody = el('p', { className: 'py-hint-body', text: hint });
    det.append(sum, hBody);
    wrap.append(det);
  }

  body.replaceChildren(wrap);

  // Тихий прогрев Pyodide сразу при открытии виджета, чтобы первый клик срабатывал мгновенно.
  void warmupPyodide(packages, setStatus);
}
