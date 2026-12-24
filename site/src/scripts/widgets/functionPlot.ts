// Универсальный плоттер формул из Markdown с ползунками параметров и опциональной секущей/касательной.
import { compileSafeExpr, type CompiledExpr } from '../../lib/widgets';
import { createCanvas, drawGridAndAxes, el, fmtNum, makeViewport, metricCard, sliderRow, strokePlotFrame } from './shared';

interface ParamDef {
  name: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
}

export function mountFunctionPlot(body: HTMLElement, cfg: Record<string, unknown>) {
  const exprStr = String(cfg.expr ?? 'x^2');
  const expr2Str = cfg.expr2 ? String(cfg.expr2) : '';
  let f1: CompiledExpr;
  let f2: CompiledExpr | null = null;
  try {
    f1 = compileSafeExpr(exprStr);
    if (expr2Str) f2 = compileSafeExpr(expr2Str);
  } catch (e) {
    body.replaceChildren(el('div', { className: 'sp-widget-error', text: String(e) }));
    return;
  }

  const xr = Array.isArray(cfg.xRange) && cfg.xRange.length >= 2 ? cfg.xRange.map(Number) : [-5, 5];
  const yr = Array.isArray(cfg.yRange) && cfg.yRange.length >= 2 ? cfg.yRange.map(Number) : [-6, 10];
  const xMin = Number.isFinite(xr[0]) ? xr[0] : -5;
  const xMax = Number.isFinite(xr[1]) ? xr[1] : 5;
  const yMin = Number.isFinite(yr[0]) ? yr[0] : -6;
  const yMax = Number.isFinite(yr[1]) ? yr[1] : 10;

  const paramsList: ParamDef[] = Array.isArray(cfg.params)
    ? cfg.params
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          name: String(p.name ?? 'a'),
          label: String(p.label ?? p.name ?? 'a'),
          min: Number(p.min ?? -5),
          max: Number(p.max ?? 5),
          step: Number(p.step ?? 0.1) || 0.1,
          value: Number(p.value ?? 1),
        }))
    : [];

  const vars: Record<string, number> = { x: 0 };
  for (const p of paramsList) vars[p.name] = p.value;

  const secantCfg =
    cfg.secant && typeof cfg.secant === 'object'
      ? (cfg.secant as { x0Param?: string; hParam?: string })
      : null;

  const mSecSlope = metricCard({ label: 'Наклон секущей', value: '—', tone: 'accent' });
  const mTanSlope = metricCard({ label: 'Касательная f\'(x₀)', value: '—', tone: 'blue' });
  const metricsBox = el('div', { className: 'sp-metrics' }, [mSecSlope.card, mTanSlope.card]);
  metricsBox.hidden = !secantCfg;

  const updateSecantMetrics = () => {
    if (!secantCfg) return;
    const x0 = vars[secantCfg.x0Param ?? 'x0'] ?? 1;
    const h = vars[secantCfg.hParam ?? 'h'] ?? 0.5;
    const y0 = f1({ ...vars, x: x0 });
    const y1 = f1({ ...vars, x: x0 + h });
    const secSlope = Math.abs(h) < 1e-6 ? NaN : (y1 - y0) / h;
    const eps = 1e-4;
    const tanSlope = (f1({ ...vars, x: x0 + eps }) - f1({ ...vars, x: x0 - eps })) / (2 * eps);
    mSecSlope.setValue(Number.isFinite(secSlope) ? fmtNum(secSlope, 3) : 'Δx = 0!');
    mTanSlope.setValue(fmtNum(tanSlope, 3));
  };

  const canvasHandle = createCanvas(
    (w) => (w < 440 ? 235 : 290),
    ({ ctx, width, height, isCompact, colors }) => {
      const vp = makeViewport(width, height, xMin, xMax, yMin, yMax, isCompact);
      drawGridAndAxes(ctx, vp, xMin, xMax, yMin, yMax, colors, { isCompact, xLabel: 'x', yLabel: `y = ${exprStr}` });

      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.padL, vp.padT, vp.plotW, vp.plotH);
      ctx.clip();

      const drawCurve = (fn: CompiledExpr, color: string, dashed = false, lineWidth = 3, dashPattern = [6, 4]) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        if (dashed) ctx.setLineDash(dashPattern);
        ctx.beginPath();
        let down = false;
        let prevY = NaN;
        const jump = (yMax - yMin) * 0.65;
        for (let i = 0; i <= 240; i++) {
          const x = xMin + (i / 240) * (xMax - xMin);
          const y = fn({ ...vars, x });
          if (!Number.isFinite(y) || y < yMin - jump || y > yMax + jump) {
            down = false;
            prevY = NaN;
            continue;
          }
          if (down && Number.isFinite(prevY) && Math.abs(y - prevY) > jump) down = false;
          const px = vp.toPxX(x);
          const py = vp.toPxY(y);
          if (!down) {
            ctx.moveTo(px, py);
            down = true;
          } else {
            ctx.lineTo(px, py);
          }
          prevY = y;
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawCurve(f1, colors.accent2);
      if (f2) drawCurve(f2, colors.accent3, true, 2.5, [7, 4]);

      if (secantCfg) {
        const x0 = vars[secantCfg.x0Param ?? 'x0'] ?? 1;
        const h = vars[secantCfg.hParam ?? 'h'] ?? 0.5;
        const y0 = f1({ ...vars, x: x0 });
        const eps = 1e-4;
        const tan = (f1({ ...vars, x: x0 + eps }) - f1({ ...vars, x: x0 - eps })) / (2 * eps);

        if (Number.isFinite(y0) && Number.isFinite(tan)) {
          // Касательная (зелёный пунктир)
          ctx.strokeStyle = colors.ok;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(vp.toPxX(xMin), vp.toPxY(y0 + tan * (xMin - x0)));
          ctx.lineTo(vp.toPxX(xMax), vp.toPxY(y0 + tan * (xMax - x0)));
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Секущая (розовая)
        if (Math.abs(h) >= 1e-4 && Number.isFinite(y0)) {
          const y1 = f1({ ...vars, x: x0 + h });
          if (Number.isFinite(y1)) {
            const sec = (y1 - y0) / h;
            ctx.strokeStyle = colors.accent;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(vp.toPxX(xMin), vp.toPxY(y0 + sec * (xMin - x0)));
            ctx.lineTo(vp.toPxX(xMax), vp.toPxY(y0 + sec * (xMax - x0)));
            ctx.stroke();

            ctx.fillStyle = colors.accent3;
            ctx.strokeStyle = colors.line;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(vp.toPxX(x0 + h), vp.toPxY(y1), 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        if (Number.isFinite(y0)) {
          ctx.fillStyle = colors.accent;
          ctx.strokeStyle = colors.line;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(vp.toPxX(x0), vp.toPxY(y0), 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      strokePlotFrame(ctx, vp, colors);
    },
    { draggable: false, ariaLabel: 'График функции' },
  );

  const sliders = paramsList.map((p) =>
    sliderRow({
      label: p.label,
      min: p.min,
      max: p.max,
      step: p.step,
      value: p.value,
      onInput: (v) => {
        vars[p.name] = v;
        updateSecantMetrics();
        canvasHandle.redraw();
      },
    }),
  );

  const legendItems: HTMLElement[] = [
    el('span', { className: 'sp-legend-item' }, [
      el('span', { className: 'sp-legend-swatch solid blue' }),
      'f(x)',
    ]),
  ];
  if (f2) {
    legendItems.push(
      el('span', { className: 'sp-legend-item' }, [
        el('span', { className: 'sp-legend-swatch dashed gold' }),
        "f'(x)",
      ]),
    );
  }
  if (secantCfg) {
    legendItems.push(
      el('span', { className: 'sp-legend-item' }, [
        el('span', { className: 'sp-legend-swatch solid accent' }),
        'секущая',
      ]),
      el('span', { className: 'sp-legend-item' }, [
        el('span', { className: 'sp-legend-swatch dashed green' }),
        'касательная',
      ]),
    );
  }
  const legendEl = el('div', { className: 'sp-legend' }, legendItems);

  updateSecantMetrics();
  body.replaceChildren(
    canvasHandle.wrap,
    legendEl,
    sliders.length ? el('div', { className: `sp-slider-grid ${sliders.length > 1 ? 'cols-2' : ''}`.trim() }, sliders.map((s) => s.row)) : el('div'),
    metricsBox,
  );
}
