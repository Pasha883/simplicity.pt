// Интерактивные векторы в 2D: сложение, линейная комбинация αa + βb и скалярное произведение.
import {
  btn,
  createCanvas,
  drawGridAndAxes,
  el,
  fmtNum,
  makeViewport,
  metricCard,
  sliderRow,
  strokePlotFrame,
  type PlotViewport,
} from './shared';

type Mode = 'add' | 'combo' | 'dot';

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  lineWidth = 3,
  dashed = false,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);

  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len > 8) {
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const hs = Math.min(12, len * 0.35);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - hs * Math.cos(ang - 0.42), y1 - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x1 - hs * Math.cos(ang + 0.42), y1 - hs * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBadge(
  ctx: CanvasRenderingContext2D,
  vp: PlotViewport,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  border: string,
) {
  ctx.save();
  ctx.font = 'bold 12px JetBrains Mono, monospace';
  const tw = ctx.measureText(text).width + 10;
  const h = 20;
  const cx = Math.max(vp.padL + tw / 2 + 4, Math.min(vp.padL + vp.plotW - tw / 2 - 4, x));
  const cy = Math.max(vp.padT + h / 2 + 4, Math.min(vp.padT + vp.plotH - h / 2 - 4, y));
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - tw / 2, cy - h / 2, tw, h);
  ctx.strokeRect(cx - tw / 2, cy - h / 2, tw, h);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

export function mountVector2d(body: HTMLElement, cfg: Record<string, unknown>) {
  let mode: Mode = cfg.mode === 'add' || cfg.mode === 'dot' ? cfg.mode : 'combo';
  const parseVec = (v: unknown, fb: [number, number]): [number, number] =>
    Array.isArray(v) && v.length >= 2 && Number.isFinite(Number(v[0])) && Number.isFinite(Number(v[1]))
      ? [Number(v[0]), Number(v[1])]
      : fb;

  let a = parseVec(cfg.a, [2, 3]);
  let b = parseVec(cfg.b, [4, 1]);
  let alpha = typeof cfg.alpha === 'number' ? cfg.alpha : 2;
  let beta = typeof cfg.beta === 'number' ? cfg.beta : 1;
  let dragWhich: 'a' | 'b' | null = null;
  let dragLimY: number | null = null;
  let lastLimX = 10;
  let lastLimY = 7;
  let lastVp: PlotViewport | null = null;

  const m1 = metricCard({ label: 'Вектор a', value: '—', tone: 'accent' });
  const m2 = metricCard({ label: 'Вектор b', value: '—', tone: 'blue' });
  const m3 = metricCard({ label: 'Комбинация αa + βb', value: '—', tone: 'gold', spanSm2: true });
  const orthoBadge = el('span', { className: 'sp-pill ok', text: 'Перпендикулярны! a · b = 0' });
  orthoBadge.hidden = true;

  function computeNeededLimY(aspect: number): number {
    let needX = Math.max(Math.abs(a[0]), Math.abs(b[0]));
    let needY = Math.max(Math.abs(a[1]), Math.abs(b[1]));
    if (mode !== 'dot') {
      const ca = mode === 'add' ? 1 : alpha;
      const cb = mode === 'add' ? 1 : beta;
      const saX = ca * a[0];
      const saY = ca * a[1];
      const sbX = cb * b[0];
      const sbY = cb * b[1];
      const rX = saX + sbX;
      const rY = saY + sbY;
      needX = Math.max(needX, Math.abs(saX), Math.abs(sbX), Math.abs(rX));
      needY = Math.max(needY, Math.abs(saY), Math.abs(sbY), Math.abs(rY));
    } else {
      const b2 = b[0] * b[0] + b[1] * b[1];
      if (b2 > 1e-6) {
        const sp = (a[0] * b[0] + a[1] * b[1]) / b2;
        needX = Math.max(needX, Math.abs(sp * b[0]));
        needY = Math.max(needY, Math.abs(sp * b[1]));
      }
    }
    const pad = 1.6;
    return Math.max(7, Math.ceil(Math.max(needY + pad, (needX + pad) / Math.max(0.5, aspect))));
  }

  function updateMetrics() {
    const dot = a[0] * b[0] + a[1] * b[1];
    const lenA = Math.hypot(a[0], a[1]);
    const lenB = Math.hypot(b[0], b[1]);
    const cosA = lenA > 1e-6 && lenB > 1e-6 ? Math.max(-1, Math.min(1, dot / (lenA * lenB))) : 1;
    const deg = (Math.acos(cosA) * 180) / Math.PI;
    const ca = mode === 'add' ? 1 : alpha;
    const cb = mode === 'add' ? 1 : beta;
    const resX = ca * a[0] + cb * b[0];
    const resY = ca * a[1] + cb * b[1];

    if (mode === 'dot') {
      m1.setLabel('Скалярное a · b');
      m2.setLabel('Угол α');
      m3.setLabel('Длины |a|, |b|');
      m1.setValue(`${fmtNum(dot, 2)}`);
      m2.setValue(`${fmtNum(deg, 1)}° (cos=${fmtNum(cosA, 2)})`);
      m3.setValue(`|a|=${fmtNum(lenA, 2)}, |b|=${fmtNum(lenB, 2)}`);
      orthoBadge.hidden = !(lenA > 0.3 && lenB > 0.3 && Math.abs(cosA) < 0.04);
    } else {
      m1.setLabel('Вектор a');
      m2.setLabel('Вектор b');
      m3.setLabel(mode === 'add' ? 'Сумма a + b' : 'Комбинация αa + βb');
      m1.setValue(`a = (${fmtNum(a[0], 1)}; ${fmtNum(a[1], 1)})`);
      m2.setValue(`b = (${fmtNum(b[0], 1)}; ${fmtNum(b[1], 1)})`);
      m3.setValue(
        mode === 'add'
          ? `a + b = (${fmtNum(resX, 1)}; ${fmtNum(resY, 1)})`
          : `${fmtNum(alpha, 1)}a + ${fmtNum(beta, 1)}b = (${fmtNum(resX, 1)}; ${fmtNum(resY, 1)})`,
      );
      orthoBadge.hidden = true;
    }
  }

  const canvasHandle = createCanvas(
    (w) => (w < 440 ? 250 : 310),
    ({ ctx, width, height, isCompact, colors }) => {
      const estPlotW = Math.max(40, width - (isCompact ? 56 : 72));
      const estPlotH = Math.max(40, height - (isCompact ? 46 : 54));
      const aspect = estPlotW / estPlotH;
      const limY = dragLimY ?? computeNeededLimY(aspect);
      const limX = limY * aspect;
      lastLimX = limX;
      lastLimY = limY;

      const vp = makeViewport(width, height, -limX, limX, -limY, limY, isCompact);
      lastVp = vp;
      const step = limY <= 8 ? 2 : limY <= 16 ? 4 : 5;
      drawGridAndAxes(ctx, vp, -limX, limX, -limY, limY, colors, { isCompact, xStep: step, yStep: step });

      const ox = vp.toPxX(0);
      const oy = vp.toPxY(0);
      const ax = vp.toPxX(a[0]);
      const ay = vp.toPxY(a[1]);
      const bx = vp.toPxX(b[0]);
      const by = vp.toPxY(b[1]);

      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.padL, vp.padT, vp.plotW, vp.plotH);
      ctx.clip();

      if (mode === 'dot') {
        // Проекция a на b и дуга угла
        const b2 = b[0] * b[0] + b[1] * b[1];
        if (b2 > 1e-6) {
          const scalarProj = (a[0] * b[0] + a[1] * b[1]) / b2;
          const px = vp.toPxX(scalarProj * b[0]);
          const py = vp.toPxY(scalarProj * b[1]);
          ctx.save();
          ctx.strokeStyle = colors.ok;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = colors.ok;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.restore();
        }
        if (Math.hypot(a[0], a[1]) > 0.2 && Math.hypot(b[0], b[1]) > 0.2) {
          const angA = Math.atan2(ay - oy, ax - ox);
          const angB = Math.atan2(by - oy, bx - ox);
          let diff = angB - angA;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          ctx.save();
          ctx.strokeStyle = colors.accent3;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ox, oy, isCompact ? 22 : 28, angA, angA + diff, diff < 0);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        const ca = mode === 'add' ? 1 : alpha;
        const cb = mode === 'add' ? 1 : beta;
        const sa: [number, number] = [ca * a[0], ca * a[1]];
        const sb: [number, number] = [cb * b[0], cb * b[1]];
        const res: [number, number] = [sa[0] + sb[0], sa[1] + sb[1]];
        const sax = vp.toPxX(sa[0]);
        const say = vp.toPxY(sa[1]);
        const sbx = vp.toPxX(sb[0]);
        const sby = vp.toPxY(sb[1]);
        const rx = vp.toPxX(res[0]);
        const ry = vp.toPxY(res[1]);

        if (Math.abs(ca - 1) > 0.05) drawArrow(ctx, ox, oy, sax, say, colors.accent, 2, true);
        if (Math.abs(cb - 1) > 0.05) drawArrow(ctx, ox, oy, sbx, sby, colors.accent2, 2, true);

        ctx.save();
        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sax, say);
        ctx.lineTo(rx, ry);
        ctx.lineTo(sbx, sby);
        ctx.stroke();
        ctx.restore();

        drawArrow(ctx, ox, oy, rx, ry, colors.ok, 3.5);
        drawBadge(ctx, vp, rx, ry - 16, mode === 'add' ? 'a+b' : 'c', colors.panel, colors.ok, colors.ok);
      }

      drawArrow(ctx, ox, oy, ax, ay, colors.accent, 3);
      drawArrow(ctx, ox, oy, bx, by, colors.accent2, 3);

      // Крупные маркеры для удобного захвата пальцем
      for (const [px, py, col, lbl] of [
        [ax, ay, colors.accent, 'a'],
        [bx, by, colors.accent2, 'b'],
      ] as Array<[number, number, string, string]>) {
        ctx.save();
        ctx.fillStyle = col;
        ctx.strokeStyle = colors.panel;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawBadge(ctx, vp, px + 14, py - 14, lbl, colors.panel, col, colors.line);
      }
      ctx.restore();
      strokePlotFrame(ctx, vp, colors);
    },
    { draggable: true, ariaLabel: 'Интерактивные векторы' },
  );

  // Drag arrow heads
  const cv = canvasHandle.canvas;
  const getLocal = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  cv.addEventListener('pointerdown', (e) => {
    if (!lastVp) return;
    const { x, y } = getLocal(e);
    const hitR = e.pointerType === 'touch' ? 32 : 18;
    const da = Math.hypot(lastVp.toPxX(a[0]) - x, lastVp.toPxY(a[1]) - y);
    const db = Math.hypot(lastVp.toPxX(b[0]) - x, lastVp.toPxY(b[1]) - y);
    if (da <= hitR && da <= db) dragWhich = 'a';
    else if (db <= hitR) dragWhich = 'b';
    if (dragWhich) {
      dragLimY = lastLimY;
      cv.setPointerCapture(e.pointerId);
      canvasHandle.redraw();
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!dragWhich || !lastVp) return;
    const { x, y } = getLocal(e);
    const maxX = Math.min(12, lastLimX - 0.5);
    const maxY = Math.min(12, lastLimY - 0.5);
    const snap = (v: number, m: number) => Math.max(-m, Math.min(m, Math.round(v * 2) / 2));
    const vec: [number, number] = [snap(lastVp.toMathX(x), maxX), snap(lastVp.toMathY(y), maxY)];
    if (dragWhich === 'a') a = vec;
    else b = vec;
    updateMetrics();
    canvasHandle.redraw();
  });
  const endDrag = () => {
    if (dragWhich) {
      dragWhich = null;
      dragLimY = null;
      canvasHandle.redraw();
    }
  };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  const sAlpha = sliderRow({
    label: 'α (множитель a)',
    min: -2,
    max: 3,
    step: 0.5,
    value: alpha,
    onInput: (v) => {
      alpha = v;
      updateMetrics();
      canvasHandle.redraw();
    },
  });
  const sBeta = sliderRow({
    label: 'β (множитель b)',
    min: -2,
    max: 3,
    step: 0.5,
    value: beta,
    onInput: (v) => {
      beta = v;
      updateMetrics();
      canvasHandle.redraw();
    },
  });
  const sliderBox = el('div', { className: 'sp-slider-grid cols-2' }, [sAlpha.row, sBeta.row]);

  const modeBtns: Array<{ id: Mode; label: string; node?: HTMLButtonElement }> = [
    { id: 'combo', label: 'αa + βb' },
    { id: 'add', label: 'a + b' },
    { id: 'dot', label: 'a · b (угол)' },
  ];
  const syncModeUI = () => {
    for (const m of modeBtns) m.node?.classList.toggle('active', m.id === mode);
    sliderBox.hidden = mode !== 'combo';
    updateMetrics();
    canvasHandle.redraw();
  };
  for (const m of modeBtns) {
    m.node = btn(m.label, {
      className: 'sm mono',
      onClick: () => {
        mode = m.id;
        syncModeUI();
      },
    });
  }
  const presetOrtho = btn('Сделать 90°', {
    className: 'sm',
    onClick: () => {
      mode = 'dot';
      a = [0, 4];
      b = [4, 0];
      syncModeUI();
    },
  });

  syncModeUI();
  body.replaceChildren(
    el('p', {
      className: 'sp-hint',
      text: 'Перетаскивайте концы стрелок a и b прямо на графике. Режим можно переключить ниже:',
    }),
    el('div', { className: 'sp-btn-row' }, [...modeBtns.map((m) => m.node!), presetOrtho, orthoBadge]),
    canvasHandle.wrap,
    sliderBox,
    el('div', { className: 'sp-metrics' }, [m1.card, m2.card, m3.card]),
  );
}
