// Интерактивное умножение матриц: режим московских квартир X·w + b или произвольные A·B.
import { btn, el, fmtNum, metricCard, sliderRow } from './shared';

const MOSCOW_X = [
  [40, 10.4, 18, 24, 18.35],
  [60, 12, 3, 17, 17.63],
  [60, 13, 3, 17, 20.45],
];
const MOSCOW_Y = [6.6, 9.0, 8.2];
const MOSCOW_COLS = ['S', 'K', 'F', 'T', 'D'];
const DEFAULT_W = [0.15, 0.05, 0.02, 0.01, -0.1];

export function mountMatmul(body: HTMLElement, cfg: Record<string, unknown>) {
  const mode = cfg.mode === 'basic' ? 'basic' : 'moscow';

  if (mode === 'basic') {
    const parseMat = (raw: unknown, fb: number[][]): number[][] =>
      Array.isArray(raw) && raw.length && Array.isArray(raw[0])
        ? raw.map((r) => (Array.isArray(r) ? r.map((x) => Number(x) || 0) : []))
        : fb;
    const A = parseMat(cfg.a, [[1, 2], [3, 4]]);
    const B = parseMat(cfg.b, [[5], [6]]);
    const rows = A.length;
    const inner = A[0]?.length ?? 0;
    const cols = B[0]?.length ?? 0;
    if (B.length !== inner || inner === 0 || cols === 0) {
      body.replaceChildren(el('div', { className: 'sp-widget-error', text: 'Несовместимые размерности матриц A и B.' }));
      return;
    }

    let selR = 0;
    let selC = 0;
    const detail = el('div', { className: 'sp-mat-detail' });
    const stage = el('div', { className: 'sp-mat-stage' });
    const scroll = el('div', { className: 'sp-mat-scroll' }, [stage]);

    const renderMatrices = () => {
      const aGrid = el('div', { className: 'sp-mat-grid' });
      aGrid.style.gridTemplateColumns = `repeat(${inner}, auto)`;
      for (let i = 0; i < rows; i++) {
        for (let k = 0; k < inner; k++) {
          aGrid.append(el('span', { className: `sp-mat-cell ${i === selR ? 'hl-row' : ''}`, text: fmtNum(A[i][k], 2) }));
        }
      }

      const bGrid = el('div', { className: 'sp-mat-grid' });
      bGrid.style.gridTemplateColumns = `repeat(${cols}, auto)`;
      for (let k = 0; k < inner; k++) {
        for (let j = 0; j < cols; j++) {
          bGrid.append(el('span', { className: `sp-mat-cell ${j === selC ? 'hl-col' : ''}`, text: fmtNum(B[k][j], 2) }));
        }
      }

      const cGrid = el('div', { className: 'sp-mat-grid' });
      cGrid.style.gridTemplateColumns = `repeat(${cols}, auto)`;
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          let sum = 0;
          for (let k = 0; k < inner; k++) sum += A[i][k] * B[k][j];
          const cell = el('button', {
            className: `sp-mat-cell ${i === selR && j === selC ? 'hl-out' : ''}`,
            text: fmtNum(sum, 2),
            attrs: { type: 'button' },
          });
          cell.addEventListener('click', () => {
            selR = i;
            selC = j;
            renderMatrices();
          });
          cGrid.append(cell);
        }
      }

      stage.replaceChildren(
        el('div', { className: 'sp-mat-box' }, [el('span', { className: 'sp-mat-lbl', text: `A (${rows}×${inner})` }), aGrid]),
        el('span', { className: 'sp-mat-op', text: '×' }),
        el('div', { className: 'sp-mat-box' }, [el('span', { className: 'sp-mat-lbl', text: `B (${inner}×${cols})` }), bGrid]),
        el('span', { className: 'sp-mat-op', text: '=' }),
        el('div', { className: 'sp-mat-box' }, [el('span', { className: 'sp-mat-lbl', text: `C (${rows}×${cols})` }), cGrid]),
      );

      const terms = [];
      let total = 0;
      for (let k = 0; k < inner; k++) {
        total += A[selR][k] * B[k][selC];
        terms.push(`${fmtNum(A[selR][k], 2)}·${fmtNum(B[k][selC], 2)}`);
      }
      detail.textContent = `C[${selR + 1},${selC + 1}] = ${terms.join(' + ')} = ${fmtNum(total, 2)}`;
    };

    renderMatrices();
    body.replaceChildren(
      el('p', { className: 'sp-hint', text: 'Нажмите на любую ячейку результата C, чтобы подсветить строку и столбец:' }),
      scroll,
      detail,
    );
    return;
  }

  // Режим "moscow": 3 квартиры X (3x5), веса w (5x1), bias b -> y_hat vs y
  let w = [...DEFAULT_W];
  let b = 1.0;
  let selRow = 0;

  const detail = el('div', { className: 'sp-mat-detail' });
  const stage = el('div', { className: 'sp-mat-stage' });
  const scroll = el('div', { className: 'sp-mat-scroll' }, [stage]);
  const mMse = metricCard({ label: 'MSE (млн²)', value: '—', tone: 'accent' });
  const mDiff = metricCard({ label: 'Ср. ошибка |ŷ − y|', value: '—', tone: 'blue' });

  function renderMoscow() {
    const preds = MOSCOW_X.map((row) => row.reduce((s, v, idx) => s + v * w[idx], 0) + b);
    let sse = 0;
    let sae = 0;
    for (let i = 0; i < 3; i++) {
      const e = preds[i] - MOSCOW_Y[i];
      sse += e * e;
      sae += Math.abs(e);
    }
    mMse.setValue(fmtNum(sse / 3, 3));
    mDiff.setValue(`${fmtNum(sae / 3, 2)} млн ₽`);

    const xGrid = el('div', { className: 'sp-mat-grid' });
    xGrid.style.gridTemplateColumns = 'repeat(5, auto)';
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 5; j++) {
        const cell = el('button', {
          className: `sp-mat-cell ${i === selRow ? 'hl-row' : ''}`,
          text: fmtNum(MOSCOW_X[i][j], 2),
          attrs: { type: 'button', title: `${MOSCOW_COLS[j]} кв.${i + 1}` },
        });
        cell.addEventListener('click', () => {
          selRow = i;
          renderMoscow();
        });
        xGrid.append(cell);
      }
    }

    const wGrid = el('div', { className: 'sp-mat-grid' });
    wGrid.style.gridTemplateColumns = 'auto';
    for (let j = 0; j < 5; j++) {
      wGrid.append(el('span', { className: 'sp-mat-cell hl-col', text: fmtNum(w[j], 2) }));
    }

    const yGrid = el('div', { className: 'sp-mat-grid' });
    yGrid.style.gridTemplateColumns = 'repeat(2, auto)';
    for (let i = 0; i < 3; i++) {
      const cell = el('button', {
        className: `sp-mat-cell ${i === selRow ? 'hl-out' : ''}`,
        text: fmtNum(preds[i], 3),
        attrs: { type: 'button' },
      });
      cell.addEventListener('click', () => {
        selRow = i;
        renderMoscow();
      });
      yGrid.append(cell, el('span', { className: 'sp-mat-cell', text: fmtNum(MOSCOW_Y[i], 1) }));
    }

    stage.replaceChildren(
      el('div', { className: 'sp-mat-box' }, [el('span', { className: 'sp-mat-lbl', text: 'X (3×5: S K F T D)' }), xGrid]),
      el('span', { className: 'sp-mat-op', text: '·' }),
      el('div', { className: 'sp-mat-box' }, [el('span', { className: 'sp-mat-lbl', text: 'w (5×1)' }), wGrid]),
      el('span', { className: 'sp-mat-op', text: '+' }),
      el('div', { className: 'sp-mat-box' }, [
        el('span', { className: 'sp-mat-lbl', text: `b = ${fmtNum(b, 2)}` }),
        el('div', { className: 'sp-mat-grid' }, [0, 1, 2].map(() => el('span', { className: 'sp-mat-cell', text: fmtNum(b, 2) }))),
      ]),
      el('span', { className: 'sp-mat-op', text: '=' }),
      el('div', { className: 'sp-mat-box' }, [el('span', { className: 'sp-mat-lbl', text: 'ŷ (прогноз) | y' }), yGrid]),
    );

    const names = ['Кв. A', 'Кв. B', 'Кв. C'];
    const parts = MOSCOW_X[selRow].map((x, j) => `${fmtNum(x, 2)}·(${fmtNum(w[j], 2)})`);
    detail.textContent = `${names[selRow]}: ŷ = ${parts.join(' + ')} + ${fmtNum(b, 2)} = ${fmtNum(preds[selRow], 3)} (истина: ${MOSCOW_Y[selRow]})`;
  }

  const sliderConfigs = [
    { idx: 0, label: 'w₁ (площадь S)', min: -0.2, max: 0.4, step: 0.01 },
    { idx: 1, label: 'w₂ (кухня K)', min: -0.3, max: 0.4, step: 0.01 },
    { idx: 2, label: 'w₃ (этаж F)', min: -0.2, max: 0.2, step: 0.01 },
    { idx: 3, label: 'w₄ (этажей T)', min: -0.2, max: 0.2, step: 0.01 },
    { idx: 4, label: 'w₅ (расст. D)', min: -0.4, max: 0.2, step: 0.01 },
  ];
  const sliders = sliderConfigs.map((sc) =>
    sliderRow({
      label: sc.label,
      min: sc.min,
      max: sc.max,
      step: sc.step,
      value: w[sc.idx],
      onInput: (v) => {
        w[sc.idx] = v;
        renderMoscow();
      },
    }),
  );
  const sBias = sliderRow({
    label: 'b (смещение)',
    min: -3,
    max: 5,
    step: 0.1,
    value: b,
    onInput: (v) => {
      b = v;
      renderMoscow();
    },
  });

  const resetBtn = btn('Сбросить веса из урока', {
    className: 'sm',
    onClick: () => {
      w = [...DEFAULT_W];
      b = 1.0;
      sliders.forEach((s, idx) => s.setValue(w[idx]));
      sBias.setValue(b);
      renderMoscow();
    },
  });

  renderMoscow();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Нажмите на любую квартиру в столбце ŷ, чтобы увидеть расчёт скалярного произведения, и покрутите веса w₁..w₅:',
    }),
    scroll,
    detail,
    el('div', { className: 'sp-slider-grid cols-2' }, [...sliders.map((s) => s.row), sBias.row]),
    el('div', { className: 'sp-btn-row' }, [resetBtn]),
    el('div', { className: 'sp-metrics' }, [mMse.card, mDiff.card]),
  );
}
