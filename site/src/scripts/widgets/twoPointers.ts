// Визуализатор алгоритма двух указателей (Урок Я.Кружок ч. 1 — A. Прогулка без повторов).
import { btn, el, metricCard } from './shared';

interface TpStep {
  ind1: number;
  ind2: number;
  inUse: Set<string>;
  maxLen: number;
  bestL: number;
  bestR: number;
  action: string;
  dupIdx: number;
}

function buildSteps(str: string): TpStep[] {
  const s = [...str];
  const steps: TpStep[] = [];
  if (s.length === 0) return steps;
  let ind1 = 0;
  let maxLen = 0;
  let bestL = 0;
  let bestR = -1;
  const inUse = new Set<string>();

  for (let ind2 = 0; ind2 < s.length; ind2++) {
    const ch = s[ind2];
    if (inUse.has(ch)) {
      steps.push({
        ind1,
        ind2,
        inUse: new Set(inUse),
        maxLen,
        bestL,
        bestR,
        dupIdx: ind2,
        action: `Повтор '${ch}'! Заходим в while и сдвигаем левый указатель ind1`,
      });
    }
    while (inUse.has(ch)) {
      const rem = s[ind1];
      inUse.delete(rem);
      ind1 += 1;
      steps.push({
        ind1,
        ind2,
        inUse: new Set(inUse),
        maxLen,
        bestL,
        bestR,
        dupIdx: inUse.has(ch) ? ind2 : -1,
        action: `Убрали '${rem}', сдвинули ind1 → ${ind1}`,
      });
    }
    inUse.add(ch);
    const len = ind2 - ind1 + 1;
    let note = `Добавили '${ch}', окно [${ind1}..${ind2}], длина = ${len}`;
    if (len > maxLen) {
      maxLen = len;
      bestL = ind1;
      bestR = ind2;
      note = `Новый рекорд! '${ch}' добавлен, max_len = ${maxLen}`;
    }
    steps.push({
      ind1,
      ind2,
      inUse: new Set(inUse),
      maxLen,
      bestL,
      bestR,
      dupIdx: -1,
      action: note,
    });
  }
  return steps;
}

export function mountTwoPointers(body: HTMLElement, cfg: Record<string, unknown>) {
  let str = String(cfg.text ?? 'abcbacbb').slice(0, 24) || 'abcbacbb';
  let steps = buildSteps(str);
  let idx = 0;
  let timer = 0;

  const input = el('input', {
    className: 'sp-input',
    attrs: {
      type: 'text',
      value: str,
      maxlength: '24',
      placeholder: 'Введите строку (до 24 симв.)',
      'aria-label': 'Строка для алгоритма двух указателей',
    },
  });

  const tape = el('div', { className: 'sp-tp-tape' });
  const actionBanner = el('div', { className: 'sp-mat-detail' });
  const mWindow = metricCard({ label: 'Текущее окно [ind1..ind2]', value: '—', tone: 'blue' });
  const mSet = metricCard({ label: 'Множество in_use', value: '—', tone: 'gold' });
  const mBest = metricCard({ label: 'Рекорд max_len', value: '—', tone: 'accent', spanSm2: true });

  function render() {
    const chars = [...str];
    const st = steps[idx];
    if (!st) {
      tape.replaceChildren(el('span', { className: 'sp-hint', text: 'Введите непустую строку.' }));
      return;
    }

    const cells = chars.map((ch, i) => {
      const cls = ['sp-tp-cell'];
      if (i >= st.ind1 && i <= st.ind2) cls.push('in-win');
      if (i >= st.bestL && i <= st.bestR) cls.push('is-best');
      if (i === st.dupIdx) cls.push('is-dup');

      const ptrs: string[] = [];
      if (i === st.ind1) ptrs.push('L');
      if (i === st.ind2) ptrs.push('R');

      return el('div', { className: cls.join(' ') }, [
        el('span', { className: 'sp-tp-ptr', text: ptrs.join(',') || ' ' }),
        el('span', { className: 'sp-tp-char', text: ch }),
        el('span', { className: 'sp-metric-lbl', text: String(i) }),
      ]);
    });
    tape.replaceChildren(...cells);

    actionBanner.textContent = `Шаг ${idx + 1}/${steps.length}: ${st.action}`;
    mWindow.setValue(`[${st.ind1}..${st.ind2}] (длина ${Math.max(0, st.ind2 - st.ind1 + 1)})`);
    mSet.setValue(`{${[...st.inUse].join(', ')}}`);
    const bestSub = st.bestR >= st.bestL ? chars.slice(st.bestL, st.bestR + 1).join('') : '';
    mBest.setValue(`${st.maxLen}${bestSub ? ` ("${bestSub}")` : ''}`);
  }

  const stopPlay = () => {
    if (timer) {
      clearInterval(timer);
      timer = 0;
      btnPlay.textContent = '▶ Авто';
      btnPlay.classList.remove('active');
    }
  };

  input.addEventListener('input', () => {
    stopPlay();
    str = input.value.trim() || 'a';
    steps = buildSteps(str);
    idx = 0;
    render();
  });

  const btnPrev = btn('◀ Назад', {
    className: 'sm',
    onClick: () => {
      stopPlay();
      idx = Math.max(0, idx - 1);
      render();
    },
  });
  const btnNext = btn('Шаг ▶', {
    className: 'sm primary',
    onClick: () => {
      stopPlay();
      idx = Math.min(steps.length - 1, idx + 1);
      render();
    },
  });
  const btnPlay = btn('▶ Авто', {
    className: 'sm',
    onClick: () => {
      if (timer) {
        stopPlay();
        return;
      }
      if (idx >= steps.length - 1) idx = 0;
      btnPlay.textContent = '⏸ Пауза';
      btnPlay.classList.add('active');
      timer = window.setInterval(() => {
        if (idx >= steps.length - 1) {
          stopPlay();
          return;
        }
        idx += 1;
        render();
      }, 650);
    },
  });
  const btnReset = btn('Сброс', {
    className: 'sm',
    onClick: () => {
      stopPlay();
      idx = 0;
      render();
    },
  });

  render();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'L = ind1 (левый указатель), R = ind2 (правый указатель), зелёное подчёркивание — лучший найденный отрезок.',
    }),
    el('div', { className: 'sp-btn-row' }, [input, btnPrev, btnNext, btnPlay, btnReset]),
    tape,
    actionBanner,
    el('div', { className: 'sp-metrics' }, [mWindow.card, mSet.card, mBest.card]),
  );
}
