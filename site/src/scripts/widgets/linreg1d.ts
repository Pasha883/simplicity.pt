// Интерактивная линейная регрессия y = kx + b (перетаскивание точек, остатки, прогноз и МНК).
import { btn, createCanvas, drawGridAndAxes, el, fmtNum, makeViewport, metricCard, sliderRow, strokePlotFrame } from './shared';

type Pt = [number, number];

const DEFAULT_POINTS: Pt[] = [
  [100, 200],
  [150, 309],
  [200, 421],
  [301, 503],
];

function fitOls(pts: Pt[]): { k: number; b: number } {
  const n = pts.length;
  if (n < 2) return { k: 0, b: pts[0]?.[1] ?? 0 };
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  let num = 0;
  let den = 0;
  for (const [x, y] of pts) {
    num += (x - mx) * (y - my);
    den += (x - mx) * (x - mx);
  }
  const k = den < 1e-9 ? 0 : num / den;
  return { k, b: my - k * mx };
}

export function mountLinreg1d(body: HTMLElement, cfg: Record<string, unknown>) {
  const rawPts = Array.isArray(cfg.points) && cfg.points.length >= 2 ? cfg.points : DEFAULT_POINTS;
  const initialPts: Pt[] = rawPts
    .map((p) => (Array.isArray(p) && p.length >= 2 ? [Number(p[0]), Number(p[1])] as Pt : null))
    .filter((p): p is Pt => Boolean(p && Number.isFinite(p[0]) && Number.isFinite(p[1])));

  let points: Pt[] = initialPts.map((p) => [...p] as Pt);
  const queryX = typeof cfg.queryX === 'number' && Number.isFinite(cfg.queryX) ? cfg.queryX : 253;
  const xLabel = String(cfg.xLabel ?? 'X');
  const yLabel = String(cfg.yLabel ?? 'y');

  const allX = [...points.map((p) => p[0]), queryX];
  const allY = points.map((p) => p[1]);
  const spanX = Math.max(10, Math.max(...allX) - Math.min(...allX));
  const spanY = Math.max(10, Math.max(...allY) - Math.min(...allY));
  const xMin = Math.floor((Math.min(...allX) - spanX * 0.2) / 10) * 10;
  const xMax = Math.ceil((Math.max(...allX) + spanX * 0.2) / 10) * 10;
  const yMin = Math.floor((Math.min(...allY) - spanY * 0.25) / 10) * 10;
  const yMax = Math.ceil((Math.max(...allY) + spanY * 0.28) / 10) * 10;

  const olsInit = fitOls(points);
  const kAbs = Math.max(3, Math.ceil(Math.abs(olsInit.k) * 2.4 * 10) / 10);
  const bSpan = Math.max(120, Math.round(spanY * 0.9));

  const initK = typeof cfg.k === 'number' ? cfg.k : Number((olsInit.k * 0.65).toFixed(2));
  const initB = typeof cfg.b === 'number' ? cfg.b : Number((olsInit.b + spanY * 0.15).toFixed(0));
  let k = initK;
  let b = initB;
  let dragIdx = -1;
  let lastVp: ReturnType<typeof makeViewport> | null = null;
  let animRaf = 0;

  const mMse = metricCard({ label: 'MSE (ср. кв. ошибка)', value: '—', tone: 'accent' });
  const mMae = metricCard({ label: 'MAE (ср. откл.)', value: '—', tone: 'blue' });
  const mPred = metricCard({ label: `Прогноз при x = ${queryX}`, value: '—', tone: 'gold', spanSm2: true });

  function updateMetrics() {
    const n = points.length || 1;
    let sse = 0;
    let sae = 0;
    for (const [x, y] of points) {
      const err = y - (k * x + b);
      sse += err * err;
      sae += Math.abs(err);
    }
    mMse.setValue(fmtNum(sse / n, 1));
    mMae.setValue(fmtNum(sae / n, 1));
    mPred.setValue(`${fmtNum(k * queryX + b, 1)} (${yLabel})`);
  }

  const canvasHandle = createCanvas(
    (w) => (w < 440 ? 235 : 295),
    ({ ctx, width, height, isCompact, colors }) => {
      const vp = makeViewport(width, height, xMin, xMax, yMin, yMax, isCompact);
      lastVp = vp;
      drawGridAndAxes(ctx, vp, xMin, xMax, yMin, yMax, colors, { isCompact, xLabel, yLabel });

      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.padL, vp.padT, vp.plotW, vp.plotH);
      ctx.clip();

      // Остатки от прямой
      for (const [x, y] of points) {
        const px = vp.toPxX(x);
        const pyTrue = vp.toPxY(y);
        const pyHat = vp.toPxY(k * x + b);
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, pyTrue);
        ctx.lineTo(px, pyHat);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Прямая y = kx + b
      ctx.strokeStyle = colors.accent2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(vp.toPxX(xMin), vp.toPxY(k * xMin + b));
      ctx.lineTo(vp.toPxX(xMax), vp.toPxY(k * xMax + b));
      ctx.stroke();

      // Точка прогноза при queryX
      const qx = vp.toPxX(queryX);
      const qy = vp.toPxY(k * queryX + b);
      ctx.strokeStyle = colors.ok;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(qx, vp.padT + vp.plotH);
      ctx.lineTo(qx, qy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colors.accent3;
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(qx, qy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Обучающие точки
      for (let i = 0; i < points.length; i++) {
        const [x, y] = points[i];
        const px = vp.toPxX(x);
        const py = vp.toPxY(y);
        ctx.fillStyle = i === dragIdx ? colors.accent3 : colors.accent;
        ctx.strokeStyle = colors.line;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, i === dragIdx ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      strokePlotFrame(ctx, vp, colors);
    },
    { draggable: true, ariaLabel: 'График линейной регрессии' },
  );

  const sK = sliderRow({
    label: 'Наклон k',
    min: -kAbs,
    max: kAbs,
    step: 0.05,
    value: k,
    formatValue: (v) => fmtNum(v, 2),
    onInput: (v) => {
      cancelAnimationFrame(animRaf);
      k = v;
      updateMetrics();
      canvasHandle.redraw();
    },
  });

  const sB = sliderRow({
    label: 'Смещение b',
    min: Math.round(olsInit.b - bSpan),
    max: Math.round(olsInit.b + bSpan),
    step: 1,
    value: b,
    formatValue: (v) => fmtNum(v, 0),
    onInput: (v) => {
      cancelAnimationFrame(animRaf);
      b = v;
      updateMetrics();
      canvasHandle.redraw();
    },
  });

  // Pointer Events: перетаскивание существующих точек или добавление новой по тапу/клику
  const cv = canvasHandle.canvas;
  const getLocal = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  cv.addEventListener('pointerdown', (e) => {
    if (!lastVp) return;
    const { x, y } = getLocal(e);
    const hitR = e.pointerType === 'touch' ? 28 : 15;
    let best = -1;
    let bestD = Infinity;
    points.forEach(([mx, my], idx) => {
      const d = Math.hypot(lastVp!.toPxX(mx) - x, lastVp!.toPxY(my) - y);
      if (d <= hitR && d < bestD) {
        best = idx;
        bestD = d;
      }
    });
    if (best >= 0) {
      dragIdx = best;
      cv.setPointerCapture(e.pointerId);
      canvasHandle.redraw();
    } else if (x >= lastVp.padL && x <= lastVp.padL + lastVp.plotW && y >= lastVp.padT && y <= lastVp.padT + lastVp.plotH) {
      if (points.length >= 16) points.shift();
      points.push([Number(lastVp.toMathX(x).toFixed(1)), Number(lastVp.toMathY(y).toFixed(1))]);
      dragIdx = points.length - 1;
      cv.setPointerCapture(e.pointerId);
      updateMetrics();
      canvasHandle.redraw();
    }
  });

  cv.addEventListener('pointermove', (e) => {
    if (dragIdx < 0 || !lastVp) return;
    const { x, y } = getLocal(e);
    const padX = (xMax - xMin) * 0.02;
    const padY = (yMax - yMin) * 0.02;
    const nx = Math.min(xMax - padX, Math.max(xMin + padX, lastVp.toMathX(x)));
    const ny = Math.min(yMax - padY, Math.max(yMin + padY, lastVp.toMathY(y)));
    points[dragIdx] = [Number(nx.toFixed(1)), Number(ny.toFixed(1))];
    updateMetrics();
    canvasHandle.redraw();
  });

  const endDrag = () => {
    if (dragIdx >= 0) {
      dragIdx = -1;
      canvasHandle.redraw();
    }
  };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  const fitBtn = btn('Подобрать оптимальную (МНК)', {
    className: 'primary',
    onClick: () => {
      cancelAnimationFrame(animRaf);
      const target = fitOls(points);
      const startK = k;
      const startB = b;
      const t0 = performance.now();
      const dur = 360;
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - p, 3);
        k = Number((startK + (target.k - startK) * ease).toFixed(2));
        b = Number((startB + (target.b - startB) * ease).toFixed(1));
        sK.setValue(k);
        sB.setValue(Math.round(b));
        updateMetrics();
        canvasHandle.redraw();
        if (p < 1) animRaf = requestAnimationFrame(step);
      };
      animRaf = requestAnimationFrame(step);
    },
  });

  const resetBtn = btn('Сбросить', {
    onClick: () => {
      cancelAnimationFrame(animRaf);
      points = initialPts.map((p) => [...p] as Pt);
      k = initK;
      b = initB;
      sK.setValue(k);
      sB.setValue(b);
      updateMetrics();
      canvasHandle.redraw();
    },
  });

  updateMetrics();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Двигайте ползунки или перетаскивайте точки прямо на графике (клик по пустому месту добавит новую). Жёлтая точка — прогноз для X = ' + queryX + '.',
    }),
    canvasHandle.wrap,
    el('div', { className: 'sp-slider-grid cols-2' }, [sK.row, sB.row]),
    el('div', { className: 'sp-btn-row' }, [fitBtn, resetBtn]),
    el('div', { className: 'sp-metrics' }, [mMse.card, mMae.card, mPred.card]),
  );
}
