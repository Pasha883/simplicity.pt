// Общие утилиты для клиентских интерактивных виджетов: тема, HiDPI Canvas,
// оси координат, слайдеры и форматирование чисел.

export interface ThemeColors {
  bg: string;
  panel: string;
  panel2: string;
  fg: string;
  muted: string;
  line: string;
  accent: string;
  accent2: string;
  accent3: string;
  accentSoft: string;
  grid: string;
  ok: string;
  isDark: boolean;
}

export function getThemeColors(node: Element): ThemeColors {
  const cs = getComputedStyle(node);
  const g = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  const isDark = document.documentElement.dataset.scheme === 'dark';
  return {
    bg: g('--bg', isDark ? '#0e0c16' : '#f3f0e8'),
    panel: g('--panel', isDark ? '#161322' : '#fffdf7'),
    panel2: g('--panel-2', isDark ? '#1c1830' : '#f8f5ec'),
    fg: g('--fg', isDark ? '#ece8f6' : '#1b1724'),
    muted: g('--muted', isDark ? '#9c95ad' : '#6d6578'),
    line: g('--line', isDark ? '#ece8f6' : '#1b1724'),
    accent: g('--accent', isDark ? '#ff4d9a' : '#ff2e88'),
    accent2: g('--accent-2', isDark ? '#6d8bff' : '#3157ff'),
    accent3: g('--accent-3', isDark ? '#ffd75e' : '#ffcf3d'),
    accentSoft: g('--accent-soft', isDark ? '#3a1830' : '#ffe1ee'),
    grid: isDark ? 'rgba(236, 232, 246, 0.11)' : 'rgba(27, 23, 36, 0.09)',
    ok: g('--ok', isDark ? '#34d399' : '#15803d'),
    isDark,
  };
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts: {
    className?: string;
    text?: string;
    attrs?: Record<string, string>;
  } = {},
  children: Array<Node | string | null | undefined> = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (opts.className) node.className = opts.className;
  if (opts.text !== undefined) node.textContent = opts.text;
  if (opts.attrs) {
    for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, v);
  }
  for (const ch of children) {
    if (ch !== null && ch !== undefined) node.append(ch);
  }
  return node;
}

export function fmtNum(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const rounded = Number(v.toFixed(digits));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

export function sliderRow(opts: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  formatValue?: (v: number) => string;
  onInput: (v: number) => void;
}) {
  const format = opts.formatValue ?? ((v) => fmtNum(v, 2));
  const valEl = el('span', { className: 'sp-slider-val', text: format(opts.value) });
  const input = el('input', {
    className: 'sp-range',
    attrs: {
      type: 'range',
      min: String(opts.min),
      max: String(opts.max),
      step: String(opts.step),
      value: String(opts.value),
      'aria-label': opts.label,
    },
  });
  input.addEventListener('input', () => {
    const num = Number(input.value);
    valEl.textContent = format(num);
    opts.onInput(num);
  });
  const row = el('label', { className: 'sp-slider-row' }, [
    el('span', { className: 'sp-slider-lbl', text: opts.label }),
    input,
    valEl,
  ]);
  return {
    row,
    input,
    setValue(v: number) {
      input.value = String(v);
      valEl.textContent = format(v);
    },
  };
}

export function btn(
  label: string,
  opts: { className?: string; title?: string; onClick: () => void },
): HTMLButtonElement {
  const b = el('button', {
    className: `sp-btn ${opts.className ?? ''}`.trim(),
    text: label,
    attrs: {
      type: 'button',
      ...(opts.title ? { title: opts.title } : {}),
    },
  });
  b.addEventListener('click', opts.onClick);
  return b;
}

export function metricCard(opts: {
  label: string;
  value: string;
  tone?: 'accent' | 'blue' | 'gold';
  spanSm2?: boolean;
}) {
  const lblEl = el('span', { className: 'sp-metric-lbl', text: opts.label });
  const valEl = el('span', { className: 'sp-metric-val', text: opts.value });
  const card = el(
    'div',
    {
      className: `sp-metric ${opts.tone ?? ''} ${opts.spanSm2 ? 'span-sm-2' : ''}`.trim(),
    },
    [lblEl, valEl],
  );
  return {
    card,
    setLabel(l: string) {
      lblEl.textContent = l;
    },
    setValue(v: string) {
      valEl.textContent = v;
    },
  };
}

export interface DrawFrame {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  isCompact: boolean;
  colors: ThemeColors;
}

export interface CanvasHandle {
  canvas: HTMLCanvasElement;
  wrap: HTMLDivElement;
  redraw: () => void;
  size: () => { width: number; height: number; isCompact: boolean };
}

export function createCanvas(
  getHeight: (width: number) => number,
  draw: (frame: DrawFrame) => void,
  opts: { draggable?: boolean; ariaLabel?: string } = {},
): CanvasHandle {
  const canvas = el('canvas', {
    className: `sp-canvas ${opts.draggable ? 'sp-canvas-drag' : ''}`.trim(),
    attrs: opts.ariaLabel ? { 'aria-label': opts.ariaLabel } : {},
  });
  const wrap = el('div', { className: 'sp-canvas-wrap' }, [canvas]);

  let lastW = 560;
  let lastH = getHeight(lastW);

  const redraw = () => {
    const rawW = wrap.clientWidth || lastW || 560;
    const width = Math.max(240, rawW);
    const height = Math.max(160, Math.round(getHeight(width)));
    lastW = width;
    lastH = height;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(width * dpr);
    const pxH = Math.round(height * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = getThemeColors(wrap);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = colors.panel2;
    ctx.fillRect(0, 0, width, height);

    draw({
      ctx,
      width,
      height,
      isCompact: width < 440,
      colors,
    });
  };

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => redraw());
    ro.observe(wrap);
  }
  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(() => redraw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });
  }
  requestAnimationFrame(redraw);

  return {
    canvas,
    wrap,
    redraw,
    size: () => ({ width: lastW, height: lastH, isCompact: lastW < 440 }),
  };
}

export interface PlotViewport {
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  toPxX: (x: number) => number;
  toPxY: (y: number) => number;
  toMathX: (px: number) => number;
  toMathY: (py: number) => number;
}

export function makeViewport(
  width: number,
  height: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  isCompact: boolean,
): PlotViewport {
  const padL = isCompact ? 40 : 50;
  const padR = isCompact ? 16 : 22;
  const padT = isCompact ? 16 : 20;
  const padB = isCompact ? 30 : 34;
  const plotW = Math.max(40, width - padL - padR);
  const plotH = Math.max(40, height - padT - padB);
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;

  const toPxX = (x: number) => padL + ((x - xMin) / xSpan) * plotW;
  const toPxY = (y: number) => padT + (1 - (y - yMin) / ySpan) * plotH;
  const toMathX = (px: number) => xMin + ((px - padL) / plotW) * xSpan;
  const toMathY = (py: number) => yMin + (1 - (py - padT) / plotH) * ySpan;

  return { padL, padR, padT, padB, plotW, plotH, toPxX, toPxY, toMathX, toMathY };
}

export function strokePlotFrame(ctx: CanvasRenderingContext2D, vp: PlotViewport, colors: ThemeColors) {
  ctx.save();
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(vp.padL, vp.padT, vp.plotW, vp.plotH);
  ctx.restore();
}

function niceStep(range: number, targetTicks: number): number {
  const rough = range / Math.max(2, targetTicks);
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const frac = rough / pow;
  const mult = frac <= 1.2 ? 1 : frac <= 2.4 ? 2 : frac <= 5.5 ? 5 : 10;
  return mult * pow;
}

export function drawGridAndAxes(
  ctx: CanvasRenderingContext2D,
  vp: PlotViewport,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  colors: ThemeColors,
  opts: { isCompact?: boolean; xStep?: number; yStep?: number; xLabel?: string; yLabel?: string } = {},
) {
  const xStep = opts.xStep ?? niceStep(xMax - xMin, opts.isCompact ? 4 : 7);
  const yStep = opts.yStep ?? niceStep(yMax - yMin, opts.isCompact ? 4 : 6);

  ctx.save();
  ctx.font = `${opts.isCompact ? 10 : 11}px JetBrains Mono, monospace`;
  ctx.lineWidth = 1;

  let lastXLabelPx = -Infinity;
  const xStart = Math.ceil(xMin / xStep) * xStep;
  for (let x = xStart; x <= xMax + xStep * 0.001; x += xStep) {
    const px = vp.toPxX(x);
    ctx.strokeStyle = Math.abs(x) < xStep * 0.01 ? colors.muted : colors.grid;
    ctx.beginPath();
    ctx.moveTo(px, vp.padT);
    ctx.lineTo(px, vp.padT + vp.plotH);
    ctx.stroke();

    if (px - lastXLabelPx >= 26) {
      const label = fmtNum(x, 2);
      const tx = Math.max(vp.padL + 6, Math.min(vp.padL + vp.plotW + vp.padR - 8, px));
      ctx.fillStyle = colors.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(label, tx, vp.padT + vp.plotH + 6);
      lastXLabelPx = px;
    }
  }

  const yStart = Math.ceil(yMin / yStep) * yStep;
  for (let y = yStart; y <= yMax + yStep * 0.001; y += yStep) {
    const py = vp.toPxY(y);
    ctx.strokeStyle = Math.abs(y) < yStep * 0.01 ? colors.muted : colors.grid;
    ctx.beginPath();
    ctx.moveTo(vp.padL, py);
    ctx.lineTo(vp.padL + vp.plotW, py);
    ctx.stroke();

    ctx.fillStyle = colors.muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(fmtNum(y, 2), vp.padL - 6, py);
  }

  strokePlotFrame(ctx, vp, colors);

  const drawLabelPill = (text: string, x: number, y: number, align: CanvasTextAlign, baseline: CanvasTextBaseline) => {
    const w = ctx.measureText(text).width + 6;
    const h = 15;
    const bx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    const by = baseline === 'bottom' ? y - h : baseline === 'middle' ? y - h / 2 : y;
    ctx.save();
    ctx.fillStyle = colors.panel2;
    ctx.globalAlpha = 0.86;
    ctx.fillRect(bx, by, w, h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.muted;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, align === 'right' ? x - 3 : align === 'left' ? x + 3 : x, baseline === 'bottom' ? y - 2 : y + 2);
    ctx.restore();
  };

  if (opts.xLabel) {
    drawLabelPill(opts.xLabel, vp.padL + vp.plotW - 4, vp.padT + vp.plotH - 4, 'right', 'bottom');
  }
  if (opts.yLabel) {
    drawLabelPill(opts.yLabel, vp.padL + 4, vp.padT + 4, 'left', 'top');
  }
  ctx.restore();
}
