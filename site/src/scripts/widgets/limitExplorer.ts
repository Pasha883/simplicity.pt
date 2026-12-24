// Интерактивный исследователь пределов: выколотая точка 0/0, разрыв 1/x или произвольная формула.
import { compileSafeExpr, type CompiledExpr } from '../../lib/widgets';
import { btn, createCanvas, drawGridAndAxes, el, fmtNum, makeViewport, metricCard, sliderRow, strokePlotFrame } from './shared';

interface LimitPreset {
  expr: string;
  label: string;
  x0: number;
  limitVal: number | null;
  yMin: number;
  yMax: number;
  note: string;
}

const PRESETS: Record<string, LimitPreset> = {
  hole: {
    expr: '(x^2 - 1) / (x - 1)',
    label: 'f(x) = (x² − 1) / (x − 1)',
    x0: 1,
    limitVal: 2,
    yMin: -1,
    yMax: 4,
    note: 'При x = 1 получаем 0/0 (дырка в точке (1; 2)), но предел с обеих сторон равен 2!',
  },
  inv: {
    expr: '1 / x',
    label: 'f(x) = 1 / x',
    x0: 0,
    limitVal: null,
    yMin: -6,
    yMax: 6,
    note: 'Справа (x > 0) график улетает в +∞, слева (x < 0) в −∞. Двустороннего предела нет!',
  },
  sinc: {
    expr: 'sin(x) / x',
    label: 'f(x) = sin(x) / x',
    x0: 0,
    limitVal: 1,
    yMin: -0.5,
    yMax: 1.5,
    note: 'Первый замечательный предел: в нуле 0/0, но предел равен ровно 1.',
  },
  homework: {
    expr: '(x^2 - 4) / (x - 2)',
    label: 'f(x) = (x² − 4) / (x − 2)',
    x0: 2,
    limitVal: 4,
    yMin: 0,
    yMax: 7,
    note: 'Проверьте поведение рядом с x = 2 слева и справа.',
  },
};

export function mountLimitExplorer(body: HTMLElement, cfg: Record<string, unknown>) {
  const presetKey = typeof cfg.preset === 'string' && PRESETS[cfg.preset] ? cfg.preset : 'hole';
  const base = PRESETS[presetKey];
  const exprStr = String(cfg.expr ?? base.expr);
  const labelStr = String(cfg.label ?? (cfg.expr ? `f(x) = ${exprStr}` : base.label));
  const x0 = typeof cfg.x0 === 'number' && Number.isFinite(cfg.x0) ? cfg.x0 : base.x0;
  const limitVal =
    cfg.limitVal === null ? null : typeof cfg.limitVal === 'number' ? cfg.limitVal : cfg.expr ? null : base.limitVal;

  let fn: CompiledExpr;
  try {
    fn = compileSafeExpr(exprStr);
  } catch (e) {
    body.replaceChildren(el('div', { className: 'sp-widget-error', text: String(e) }));
    return;
  }

  let zoom = 1;
  let probeX = Number((x0 - 0.5).toFixed(4));

  const mX = metricCard({ label: 'Текущий x', value: '—', tone: 'blue' });
  const mFx = metricCard({ label: 'Значение f(x)', value: '—', tone: 'accent' });
  const mDelta = metricCard({
    label: limitVal !== null ? `Предел при x → ${fmtNum(x0, 2)}` : `x₀ = ${fmtNum(x0, 2)}`,
    value: '—',
    tone: 'gold',
    spanSm2: true,
  });

  const isAtHole = (x: number) => Math.abs(x - x0) < 1e-6;
  const evalAt = (x: number) => (isAtHole(x) ? NaN : fn({ x }));

  function updateMetrics() {
    const val = evalAt(probeX);
    const delta = probeX - x0;
    const side = delta < -1e-6 ? 'слева' : delta > 1e-6 ? 'справа' : 'точно в x₀';
    mX.setValue(`${fmtNum(probeX, 4)} (${side})`);
    mFx.setValue(Number.isFinite(val) ? fmtNum(val, 5) : 'не определено!');
    mDelta.setValue(
      limitVal !== null ? `L = ${fmtNum(limitVal, 3)}  (Δx = ${fmtNum(delta, 4)})` : `справа +∞ / слева −∞`,
    );
  }

  const canvasHandle = createCanvas(
    (w) => (w < 440 ? 230 : 285),
    ({ ctx, width, height, isCompact, colors }) => {
      const halfX = 2.4 / zoom;
      const xMin = x0 - halfX;
      const xMax = x0 + halfX;
      const centerY = limitVal ?? 0;
      const halfY = (base.yMax - base.yMin) / (2 * Math.sqrt(zoom));
      const yMin = limitVal !== null ? centerY - halfY : base.yMin;
      const yMax = limitVal !== null ? centerY + halfY : base.yMax;

      const vp = makeViewport(width, height, xMin, xMax, yMin, yMax, isCompact);
      drawGridAndAxes(ctx, vp, xMin, xMax, yMin, yMax, colors, { isCompact, xLabel: 'x', yLabel: labelStr });

      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.padL, vp.padT, vp.plotW, vp.plotH);
      ctx.clip();

      // Асимптота или направляющая x = x0
      const px0 = vp.toPxX(x0);
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px0, vp.padT);
      ctx.lineTo(px0, vp.padT + vp.plotH);
      ctx.stroke();
      ctx.setLineDash([]);

      // График f(x) с обходом вертикальных разрывов
      const steps = 280;
      const jumpThresh = (yMax - yMin) * 0.55;
      ctx.strokeStyle = colors.accent2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let penDown = false;
      let prevY = NaN;
      for (let i = 0; i <= steps; i++) {
        const x = xMin + (i / steps) * (xMax - xMin);
        if (Math.abs(x - x0) < (xMax - xMin) / 400) {
          penDown = false;
          prevY = NaN;
          continue;
        }
        const y = fn({ x });
        if (!Number.isFinite(y) || y < yMin - jumpThresh || y > yMax + jumpThresh) {
          penDown = false;
          prevY = NaN;
          continue;
        }
        if (penDown && Number.isFinite(prevY) && Math.abs(y - prevY) > jumpThresh) {
          penDown = false;
        }
        const px = vp.toPxX(x);
        const py = vp.toPxY(y);
        if (!penDown) {
          ctx.moveTo(px, py);
          penDown = true;
        } else {
          ctx.lineTo(px, py);
        }
        prevY = y;
      }
      ctx.stroke();

      // Выколотая точка (x0, L)
      if (limitVal !== null) {
        const pyL = vp.toPxY(limitVal);
        ctx.fillStyle = colors.panel2;
        ctx.strokeStyle = colors.accent2;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px0, pyL, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Текущая точка-зонд (probeX, f(probeX))
      const fy = evalAt(probeX);
      const qpx = vp.toPxX(probeX);
      if (Number.isFinite(fy)) {
        const clampedPy = Math.max(vp.padT + 11, Math.min(vp.padT + vp.plotH - 11, vp.toPxY(fy)));
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(qpx, vp.padT + vp.plotH);
        ctx.lineTo(qpx, clampedPy);
        ctx.lineTo(vp.padL, clampedPy);
        ctx.stroke();
        ctx.setLineDash([]);

        if (fy > yMax || fy < yMin) {
          const dir = fy > yMax ? -1 : 1;
          ctx.fillStyle = colors.accent;
          ctx.strokeStyle = colors.line;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(qpx, clampedPy + dir * 7);
          ctx.lineTo(qpx - 6, clampedPy - dir * 5);
          ctx.lineTo(qpx + 6, clampedPy - dir * 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = colors.accent;
          ctx.strokeStyle = colors.line;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(qpx, clampedPy, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Красный крестик на оси x в точке дырки
        const pyBase = vp.padT + vp.plotH - 12;
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(qpx - 6, pyBase - 6);
        ctx.lineTo(qpx + 6, pyBase + 6);
        ctx.moveTo(qpx + 6, pyBase - 6);
        ctx.lineTo(qpx - 6, pyBase + 6);
        ctx.stroke();
      }

      ctx.restore();
      strokePlotFrame(ctx, vp, colors);
    },
    { draggable: false, ariaLabel: 'График исследования предела' },
  );

  const sX = sliderRow({
    label: 'Точка x',
    min: Number((x0 - 2).toFixed(2)),
    max: Number((x0 + 2).toFixed(2)),
    step: 0.005,
    value: probeX,
    formatValue: (v) => fmtNum(v, 3),
    onInput: (v) => {
      probeX = v;
      updateMetrics();
      canvasHandle.redraw();
    },
  });

  const setX = (nx: number) => {
    probeX = Number(nx.toFixed(4));
    sX.setValue(probeX);
    updateMetrics();
    canvasHandle.redraw();
  };

  const quickSteps = [-0.5, -0.1, -0.01, 0, 0.01, 0.1, 0.5].map((d) =>
    btn(d === 0 ? `x = ${fmtNum(x0, 1)}` : d > 0 ? `x₀+${d}` : `x₀${d}`, {
      className: `sm mono ${d === 0 ? 'primary' : ''}`.trim(),
      onClick: () => setX(x0 + d),
    }),
  );

  const zoomBtns = [1, 5, 25].map((z) => {
    const b = btn(`Зум ${z}×`, {
      className: `sm mono ${z === zoom ? 'active' : ''}`.trim(),
      onClick: () => {
        zoom = z;
        const half = 2.4 / zoom;
        sX.input.min = String(Number((x0 - half).toFixed(3)));
        sX.input.max = String(Number((x0 + half).toFixed(3)));
        sX.input.step = String(Number((half / 400).toFixed(4)));
        probeX = Math.max(x0 - half, Math.min(x0 + half, probeX));
        sX.setValue(probeX);
        zoomBtns.forEach((btnEl, idx) => btnEl.classList.toggle('active', [1, 5, 25][idx] === z));
        updateMetrics();
        canvasHandle.redraw();
      },
    });
    return b;
  });

  updateMetrics();
  body.replaceChildren(
    el('p', { className: 'sp-hint', text: base.note }),
    canvasHandle.wrap,
    sX.row,
    el('div', { className: 'sp-btn-row' }, [...quickSteps, ...zoomBtns]),
    el('div', { className: 'sp-metrics' }, [mX.card, mFx.card, mDelta.card]),
  );
}
