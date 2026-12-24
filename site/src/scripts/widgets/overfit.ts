// Интерактивное переобучение (Урок 1): обучение vs «дорогая зубрёжка» на полиноме степени d = 1..9.
import { btn, createCanvas, drawGridAndAxes, el, fmtNum, makeViewport, metricCard, sliderRow, strokePlotFrame } from './shared';

interface Pt {
  x: number;
  y: number;
}

const trueFn = (x: number) => 0.72 * Math.sin(Math.PI * x) + 0.22 * Math.cos(1.5 * Math.PI * x);

function randNorm(): number {
  let u = 0;
  for (let i = 0; i < 4; i++) u += Math.random();
  return (u - 2) * 0.85;
}

function makeSplit(nTrain: number, noise: number): { train: Pt[]; test: Pt[] } {
  const train: Pt[] = [];
  for (let i = 0; i < nTrain; i++) {
    const x = -0.92 + (i / Math.max(1, nTrain - 1)) * 1.84;
    train.push({ x, y: trueFn(x) + randNorm() * noise });
  }
  const test: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const x = -0.88 + ((i + 0.43) / 14) * 1.76;
    test.push({ x, y: trueFn(x) + randNorm() * noise });
  }
  return { train, test };
}

function solvePoly(pts: Pt[], degree: number): number[] {
  const d = Math.min(degree, Math.max(1, pts.length - 1));
  const m = d + 1;
  const A: number[][] = Array.from({ length: m }, () => new Array(m + 1).fill(0));
  const ridge = 1e-6;

  for (const { x, y } of pts) {
    const pows = [1];
    for (let k = 1; k < m; k++) pows.push(pows[k - 1] * x);
    for (let r = 0; r < m; r++) {
      for (let c = 0; c < m; c++) A[r][c] += pows[r] * pows[c];
      A[r][m] += pows[r] * y;
    }
  }
  for (let i = 0; i < m; i++) A[i][i] += ridge;

  for (let col = 0; col < m; col++) {
    let piv = col;
    for (let r = col + 1; r < m; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    }
    [A[col], A[piv]] = [A[piv], A[col]];
    const diag = Math.abs(A[col][col]) < 1e-12 ? 1e-12 : A[col][col];
    for (let c = col; c <= m; c++) A[col][c] /= diag;
    for (let r = 0; r < m; r++) {
      if (r === col) continue;
      const factor = A[r][col];
      for (let c = col; c <= m; c++) A[r][c] -= factor * A[col][c];
    }
  }
  return A.map((row) => row[m]);
}

function evalPoly(coeffs: number[], x: number): number {
  let s = 0;
  let px = 1;
  for (const c of coeffs) {
    s += c * px;
    px *= x;
  }
  return s;
}

export function mountOverfit(body: HTMLElement, cfg: Record<string, unknown>) {
  let degree = Math.max(1, Math.min(9, Math.round(Number(cfg.degree) || 3)));
  let noise = Math.max(0.05, Math.min(0.6, Number(cfg.noise) || 0.22));
  let showTest = true;
  let split = makeSplit(10, noise);
  let coeffs = solvePoly(split.train, degree);

  const statusPill = el('span', { className: 'sp-pill', text: '—' });
  const mTrain = metricCard({ label: 'Ошибка на обучении (Train MSE)', value: '—', tone: 'blue' });
  const mTest = metricCard({ label: 'Ошибка на новых данных (Test MSE)', value: '—', tone: 'accent' });

  const recalc = () => {
    coeffs = solvePoly(split.train, degree);
    const mse = (pts: Pt[]) =>
      pts.reduce((s, p) => s + (p.y - evalPoly(coeffs, p.x)) ** 2, 0) / Math.max(1, pts.length);
    const tr = mse(split.train);
    const te = mse(split.test);
    mTrain.setValue(fmtNum(tr, 3));
    mTest.setValue(fmtNum(te, 3));

    if (degree <= 2 && te > 0.14) {
      statusPill.className = 'sp-pill warn';
      statusPill.textContent = 'Недообучение: кривая слишком простая';
    } else if (degree >= 6 && te > tr * 2.1) {
      statusPill.className = 'sp-pill warn';
      statusPill.textContent = 'Дорогая зубрёжка! Модель выучила шум';
    } else {
      statusPill.className = 'sp-pill ok';
      statusPill.textContent = 'Нормально работает на новых точках';
    }
  };

  const canvasHandle = createCanvas(
    (w) => (w < 440 ? 235 : 290),
    ({ ctx, width, height, isCompact, colors }) => {
      const vp = makeViewport(width, height, -1.05, 1.05, -1.5, 1.5, isCompact);
      drawGridAndAxes(ctx, vp, -1.05, 1.05, -1.5, 1.5, colors, { isCompact, xStep: 0.5, yStep: 0.5 });

      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.padL, vp.padT, vp.plotW, vp.plotH);
      ctx.clip();

      // Истинная закономерность (пунктир)
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const x = -1.02 + (i / 140) * 2.04;
        const px = vp.toPxX(x);
        const py = vp.toPxY(trueFn(x));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Модель f_hat(x)
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = -1.02 + (i / 160) * 2.04;
        const y = Math.max(-2.5, Math.min(2.5, evalPoly(coeffs, x)));
        const px = vp.toPxX(x);
        const py = vp.toPxY(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Точки обучения (синие) и новые точки (золотые)
      if (showTest) {
        for (const p of split.test) {
          ctx.fillStyle = colors.accent3;
          ctx.strokeStyle = colors.line;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.rect(vp.toPxX(p.x) - 4.5, vp.toPxY(p.y) - 4.5, 9, 9);
          ctx.fill();
          ctx.stroke();
        }
      }
      for (const p of split.train) {
        ctx.fillStyle = colors.accent2;
        ctx.strokeStyle = colors.line;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(vp.toPxX(p.x), vp.toPxY(p.y), 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      strokePlotFrame(ctx, vp, colors);
    },
    { draggable: false, ariaLabel: 'График переобучения полинома' },
  );

  const sDeg = sliderRow({
    label: 'Степень сложности (d)',
    min: 1,
    max: 9,
    step: 1,
    value: degree,
    formatValue: (v) => `d = ${v}`,
    onInput: (v) => {
      degree = v;
      recalc();
      canvasHandle.redraw();
    },
  });

  const sNoise = sliderRow({
    label: 'Шум в данных',
    min: 0.05,
    max: 0.55,
    step: 0.05,
    value: noise,
    onInput: (v) => {
      noise = v;
      split = makeSplit(10, noise);
      recalc();
      canvasHandle.redraw();
    },
  });

  const btnToggleTest = btn('Скрыть новые точки (Test)', {
    className: 'sm active',
    onClick: () => {
      showTest = !showTest;
      btnToggleTest.textContent = showTest ? 'Скрыть новые точки (Test)' : 'Показать новые точки (Test)';
      btnToggleTest.classList.toggle('active', showTest);
      canvasHandle.redraw();
    },
  });
  const btnResample = btn('Другой шум', {
    className: 'sm',
    onClick: () => {
      split = makeSplit(10, noise);
      recalc();
      canvasHandle.redraw();
    },
  });

  recalc();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Синие кружки — обучающая выборка, жёлтые квадраты — новые точки (Test). Поднимите степень до d = 8..9: ошибка на обучении упадёт почти в ноль, а на новых данных кривая начнёт творить дичь.',
    }),
    canvasHandle.wrap,
    el('div', { className: 'sp-slider-grid cols-2' }, [sDeg.row, sNoise.row]),
    el('div', { className: 'sp-btn-row' }, [btnToggleTest, btnResample, statusPill]),
    el('div', { className: 'sp-metrics' }, [mTrain.card, mTest.card]),
  );
}
