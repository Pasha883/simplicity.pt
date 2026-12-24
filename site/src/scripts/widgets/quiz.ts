// Универсальный интерактивный квиз / числовая домашка с подсказками и сохранением прогресса.
import { btn, el } from './shared';

interface QuizQuestion {
  prompt: string;
  options?: string[];
  correct?: number;
  kind?: 'choice' | 'numeric';
  answer?: string | number;
  tolerance?: number;
  hint?: string;
  explanation?: string;
}

interface SavedState {
  answers: Record<number, { chosen?: number; text?: string; done: boolean; ok: boolean }>;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function mountQuiz(body: HTMLElement, cfg: Record<string, unknown>) {
  const qs = Array.isArray(cfg.questions) ? (cfg.questions as QuizQuestion[]) : [];
  if (qs.length === 0) {
    body.replaceChildren(el('div', { className: 'sp-widget-error', text: 'Список вопросов пуст.' }));
    return;
  }

  const storageKey = `quiz:${location.pathname}:${String(cfg.id ?? 'default')}`;
  const loadSaved = (): SavedState => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedState;
        if (parsed && typeof parsed.answers === 'object') return parsed;
      }
    } catch {}
    return { answers: {} };
  };
  let state = loadSaved();
  const draftInputs: Record<number, string> = {};
  let syncTimer: number | undefined;
  const syncServer = (isReset: boolean) => {
    if (document.body.dataset.userAuth !== '1') return;
    const match = location.pathname.replace(/\/+$/, '').match(/^\/courses\/([a-z0-9-]+)\/([a-z0-9-]+)$/i);
    if (!match) return;
    const qKey = `${match[1]}/${match[2]}/${cfg.id}`;
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => {
      fetch('/api/cabinet/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          quizzes: {
            [qKey]: {
              answers: state.answers,
              updatedAt: new Date().toISOString(),
              ...(isReset ? { reset: true } : {}),
            },
          },
        }),
      }).catch(() => {});
    }, isReset ? 50 : 350);
  };

  const persist = (isReset = false) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {}
    syncServer(isReset);
  };

  const scorePill = el('span', { className: 'sp-pill', text: '' });
  const listEl = el('div', { className: 'sp-quiz-list' });

  function renderQuiz() {
    let solved = 0;
    let right = 0;

    const cards = qs.map((q, qIdx) => {
      const saved = state.answers[qIdx];
      if (saved?.done) {
        solved += 1;
        if (saved.ok) right += 1;
      }

      const card = el('div', { className: 'sp-quiz-card' }, [
        el('div', { className: 'sp-quiz-q', text: `${qIdx + 1}. ${q.prompt}` }),
      ]);

      const isChoice = Array.isArray(q.options) && q.options.length > 0 && q.kind !== 'numeric';
      if (isChoice) {
        const optsWrap = el('div', { className: 'sp-quiz-opts' });
        const correctIdx = Number(q.correct ?? 0);
        q.options!.forEach((optText, optIdx) => {
          const cls = ['sp-btn', 'sp-quiz-opt'];
          if (saved?.done) {
            if (optIdx === correctIdx) cls.push('is-correct');
            else if (saved.chosen === optIdx && !saved.ok) cls.push('is-wrong');
          }
          const b = el('button', {
            className: cls.join(' '),
            attrs: { type: 'button' },
          }, [
            el('span', { className: 'sp-pill mono', text: LETTERS[optIdx] ?? String(optIdx + 1) }),
            el('span', { text: String(optText) }),
          ]);
          b.addEventListener('click', () => {
            const prevOk = Boolean(state.answers[qIdx]?.ok);
            const ok = optIdx === correctIdx;
            state.answers[qIdx] = {
              chosen: optIdx,
              done: true,
              ok,
            };
            persist();
            renderQuiz();
            if (ok && !prevOk) {
              (window as any).__spNotifyXp?.({ delta: 5, label: 'Квиз: верно' });
            }
          });
          optsWrap.append(b);
        });
        card.append(optsWrap);
      } else {
        const numInput = el('input', {
          className: 'sp-input',
          attrs: {
            type: 'text',
            inputmode: typeof q.answer === 'number' ? 'decimal' : 'text',
            placeholder: 'Ваш ответ…',
            value: draftInputs[qIdx] ?? saved?.text ?? '',
          },
        });
        numInput.addEventListener('input', () => {
          draftInputs[qIdx] = numInput.value;
        });
        const checkNumeric = () => {
          const val = numInput.value.trim().replace(',', '.');
          if (!val) return;
          delete draftInputs[qIdx];
          const expNum = Number(q.answer);
          const gotNum = Number(val);
          let ok = false;
          if (Number.isFinite(expNum) && Number.isFinite(gotNum)) {
            const tol = Number(q.tolerance ?? 1e-3);
            ok = Math.abs(gotNum - expNum) <= tol;
          } else {
            ok = val.toLowerCase() === String(q.answer ?? '').trim().toLowerCase();
          }
          const prevOk = Boolean(state.answers[qIdx]?.ok);
          state.answers[qIdx] = { text: numInput.value.trim(), done: true, ok };
          persist();
          renderQuiz();
          if (ok && !prevOk) {
            (window as any).__spNotifyXp?.({ delta: 5, label: 'Квиз: верно' });
          }
        };
        numInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            checkNumeric();
          }
        });
        card.append(
          el('div', { className: 'sp-quiz-num-row' }, [
            numInput,
            btn('Проверить', { className: 'sm primary', onClick: checkNumeric }),
          ]),
        );
      }

      if (q.hint && !saved?.done) {
        const hintBox = el('div', { className: 'sp-quiz-explain', text: `Подсказка: ${q.hint}` });
        hintBox.hidden = true;
        const hintBtn = btn('Подсказка', {
          className: 'sm',
          onClick: () => {
            hintBox.hidden = !hintBox.hidden;
          },
        });
        card.append(el('div', { className: 'sp-btn-row' }, [hintBtn]), hintBox);
      }

      if (saved?.done) {
        const prefix = saved.ok ? 'Верно! ' : 'Мимо. ';
        const fallback = saved.ok
          ? 'Точно!'
          : isChoice
            ? `Правильный вариант: ${LETTERS[Number(q.correct ?? 0)]}.`
            : `Правильный ответ: ${String(q.answer)}.`;
        const msg = q.explanation ? `${prefix}${q.explanation}` : `${prefix}${fallback}`;
        card.append(
          el('div', {
            className: `sp-quiz-explain ${saved.ok ? 'ok' : 'err'}`,
            text: msg,
          }),
        );
      }
      return card;
    });

    listEl.replaceChildren(...cards);
    scorePill.className = `sp-pill ${solved === qs.length && right === qs.length ? 'ok' : ''}`.trim();
    scorePill.textContent = `Счёт: ${right} / ${qs.length}`;
  }

  const resetBtn = btn('Сбросить ответы', {
    className: 'sm',
    onClick: () => {
      state = { answers: {} };
      for (const k of Object.keys(draftInputs)) delete draftInputs[Number(k)];
      persist(true);
      renderQuiz();
    },
  });

  renderQuiz();
  body.replaceChildren(
    listEl,
    el('div', { className: 'sp-quiz-foot' }, [scorePill, resetBtn]),
  );
}
