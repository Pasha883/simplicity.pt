// Нативные SSR SVG-диаграммы и математические графики для Markdown-блоков ```diagram / ```figure.
// Без относительных импортов, чтобы валидатор scripts/check-widgets.mjs мог запускать модуль напрямую.

export type DiagramType = 'plot' | 'product-area' | 'chain-flow';

export interface DiagramDeps {
  parseConfig: (raw: string) => Record<string, unknown>;
  compileExpr: (expr: string) => (vars: Record<string, number>) => number;
}

export interface ParsedDiagramOk {
  ok: true;
  type: DiagramType;
  caption?: string;
  config: Record<string, unknown>;
}

export interface ParsedDiagramErr {
  ok: false;
  error: string;
}

export type ParsedDiagramResult = ParsedDiagramOk | ParsedDiagramErr;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DotPoint {
  x: number;
  y: number;
  r: number;
}

interface PendingLabel {
  ax: number;
  ay: number;
  prefX: number;
  prefY: number;
  text: string;
  color: string;
  strokeWidth: string;
  textColor: string;
  opacity?: string;
  allowLeader: boolean;
}

const escXml = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const fmt = (n: number, digits = 2): string => {
  if (!Number.isFinite(n)) return '0';
  const r = Number(n.toFixed(digits));
  return Object.is(r, -0) ? '0' : String(r);
};

const clamp = (v: number, lo: number, hi: number): number => (hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));

function hashId(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `sp-diag-${(h >>> 0).toString(36)}`;
}

function resolveColor(c: unknown, fb = 'var(--accent-2)'): string {
  const s = String(c ?? '').trim().toLowerCase();
  if (!s) return fb;
  if (s === 'blue') return 'var(--accent-2)';
  if (s === 'accent' || s === 'pink') return 'var(--accent)';
  if (s === 'gold' || s === 'yellow') return 'var(--accent-3)';
  if (s === 'green' || s === 'ok') return 'var(--diag-ok, #15803d)';
  if (s === 'muted') return 'var(--muted)';
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
  return fb;
}

function niceStep(span: number, targetTicks: number): number {
  const rough = Math.abs(span) / Math.max(2, targetTicks);
  const pow = Math.pow(10, Math.floor(Math.log10(rough || 1)));
  const frac = rough / pow;
  const mult = frac <= 1.2 ? 1 : frac <= 2.4 ? 2 : frac <= 5.5 ? 5 : 10;
  return mult * pow;
}

function boxesOverlap(a: Box, b: Box, pad = 4): boolean {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w + pad > b.x &&
    a.y < b.y + b.h + pad &&
    a.y + a.h + pad > b.y
  );
}

function pointNearBox(px: number, py: number, box: Box, pad: number): boolean {
  return px >= box.x - pad && px <= box.x + box.w + pad && py >= box.y - pad && py <= box.y + box.h + pad;
}

function pushSegmentSamples(
  out: Array<[number, number]>,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  xLo: number,
  xHi: number,
  yLo: number,
  yHi: number,
) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.min(80, Math.ceil(dist / 5)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= xLo - 12 && px <= xHi + 12 && py >= yLo - 12 && py <= yHi + 12) {
      out.push([px, py]);
    }
  }
}

const VALID_TYPES = new Set<DiagramType>(['plot', 'product-area', 'chain-flow']);

export function parseDiagramBlock(raw: string, deps: DiagramDeps): ParsedDiagramResult {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { ok: false, error: 'Пустой блок диаграммы' };

  let cfg: Record<string, unknown>;
  try {
    cfg = deps.parseConfig(trimmed);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const rawType = String(cfg.type ?? '').trim() as DiagramType;
  if (!rawType || !VALID_TYPES.has(rawType)) {
    return {
      ok: false,
      error: `Неизвестный тип диаграммы "${rawType || '?'}". Доступны: plot, product-area, chain-flow`,
    };
  }

  if (rawType === 'plot') {
    const curves = Array.isArray(cfg.curves) ? cfg.curves : [];
    const points = Array.isArray(cfg.points) ? cfg.points : [];
    if (curves.length === 0 && points.length === 0) {
      return { ok: false, error: 'Диаграмма plot должна содержать curves или points' };
    }
    try {
      for (const c of curves) {
        const expr = String((c as Record<string, unknown>)?.expr ?? '').trim();
        if (!expr) return { ok: false, error: 'У каждой кривой в curves должен быть задан expr' };
        deps.compileExpr(expr);
      }
      const tangents = Array.isArray(cfg.tangents) ? cfg.tangents : [];
      for (const t of tangents) {
        const expr = String((t as Record<string, unknown>)?.expr ?? '').trim();
        if (!expr) return { ok: false, error: 'У каждой касательной в tangents должен быть задан expr' };
        deps.compileExpr(expr);
      }
      const secants = Array.isArray(cfg.secants) ? cfg.secants : [];
      for (const s of secants) {
        const expr = String((s as Record<string, unknown>)?.expr ?? '').trim();
        if (!expr) return { ok: false, error: 'У каждой секущей в secants должен быть задан expr' };
        deps.compileExpr(expr);
      }
    } catch (e) {
      return { ok: false, error: `Ошибка формулы в диаграмме: ${e instanceof Error ? e.message : String(e)}` };
    }
  }

  if (rawType === 'chain-flow') {
    const nodes = Array.isArray(cfg.nodes) ? cfg.nodes : [];
    if (nodes.length < 2) {
      return { ok: false, error: 'Диаграмма chain-flow должна содержать минимум 2 узла в nodes' };
    }
  }

  const caption = cfg.caption !== undefined ? String(cfg.caption).trim() : undefined;
  return { ok: true, type: rawType, caption, config: cfg };
}

function renderPlotSvg(cfg: Record<string, unknown>, compileExpr: DiagramDeps['compileExpr'], uid: string): {
  svg: string;
  legendHtml: string;
} {
  const W = 680;
  const H = 340;
  const padL = 52;
  const padR = 22;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xr = Array.isArray(cfg.xRange) && cfg.xRange.length >= 2 ? cfg.xRange.map(Number) : [-3, 3];
  const yr = Array.isArray(cfg.yRange) && cfg.yRange.length >= 2 ? cfg.yRange.map(Number) : [-2, 8];
  const xMin = Number.isFinite(xr[0]) ? xr[0] : -3;
  const xMax = Number.isFinite(xr[1]) && xr[1] > xMin ? xr[1] : xMin + 6;
  const yMin = Number.isFinite(yr[0]) ? yr[0] : -2;
  const yMax = Number.isFinite(yr[1]) && yr[1] > yMin ? yr[1] : yMin + 10;

  const toX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
  const toY = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin)) * plotH;

  const xStep = Number(cfg.xStep) > 0 ? Number(cfg.xStep) : niceStep(xMax - xMin, 6);
  const yStep = Number(cfg.yStep) > 0 ? Number(cfg.yStep) : niceStep(yMax - yMin, 5);

  const parts: string[] = [];
  const defs: string[] = [
    `<clipPath id="${uid}-clip"><rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}"/></clipPath>`,
  ];
  const segments = Array.isArray(cfg.segments) ? (cfg.segments as Array<Record<string, unknown>>) : [];
  segments.forEach((seg, idx) => {
    if (seg.arrow === true) {
      const color = resolveColor(seg.color, 'var(--accent)');
      defs.push(
        `<marker id="${uid}-arr-${idx}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="${color}"/></marker>`,
      );
    }
  });
  parts.push(`<defs>${defs.join('')}</defs>`);
  parts.push(`<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="var(--panel-2)"/>`);

  // Grid & ticks
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax + xStep * 0.001; x += xStep) {
    const px = toX(x);
    const isZero = Math.abs(x) < xStep * 0.01;
    parts.push(
      `<line x1="${fmt(px, 1)}" y1="${padT}" x2="${fmt(px, 1)}" y2="${padT + plotH}" stroke="${
        isZero ? 'var(--muted)' : 'var(--diag-grid, rgba(27, 23, 36, 0.11))'
      }" stroke-width="${isZero ? '1.3' : '1'}"/>`,
    );
    parts.push(
      `<text x="${fmt(px, 1)}" y="${padT + plotH + 17}" fill="var(--muted)" font-family="var(--font-mono)" font-size="11" text-anchor="middle">${escXml(fmt(x, 2))}</text>`,
    );
  }
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax + yStep * 0.001; y += yStep) {
    const py = toY(y);
    const isZero = Math.abs(y) < yStep * 0.01;
    parts.push(
      `<line x1="${padL}" y1="${fmt(py, 1)}" x2="${padL + plotW}" y2="${fmt(py, 1)}" stroke="${
        isZero ? 'var(--muted)' : 'var(--diag-grid, rgba(27, 23, 36, 0.11))'
      }" stroke-width="${isZero ? '1.3' : '1'}"/>`,
    );
    parts.push(
      `<text x="${padL - 8}" y="${fmt(py + 4, 1)}" fill="var(--muted)" font-family="var(--font-mono)" font-size="11" text-anchor="end">${escXml(fmt(y, 2))}</text>`,
    );
  }

  const geoLayer: string[] = [];
  const leaderLayer: string[] = [];
  const labelLayer: string[] = [];
  const legendItems: string[] = [];

  const curvePts: Array<[number, number]> = [];
  const linePts: Array<[number, number]> = [];
  const dotPts: DotPoint[] = [];
  const pendingLabels: PendingLabel[] = [];

  const xLabel = String(cfg.xLabel ?? 'x');
  const yLabel = String(cfg.yLabel ?? 'y');
  const xLblW = Math.max(24, xLabel.length * 7.0 + 10);
  const yLblW = Math.max(24, yLabel.length * 7.0 + 10);
  const axisBoxes: Box[] = [
    { x: padL + plotW - xLblW - 2, y: padT + plotH - 22, w: xLblW, h: 18 },
    { x: padL + 4, y: padT + 2, w: yLblW, h: 18 },
  ];

  // Curves
  const curves = Array.isArray(cfg.curves) ? (cfg.curves as Array<Record<string, unknown>>) : [];
  const defaultPalette = ['var(--accent-2)', 'var(--accent)', 'var(--diag-ok, #15803d)', 'var(--accent-3)'];
  const jump = (yMax - yMin) * 0.7;

  curves.forEach((c, idx) => {
    const expr = String(c.expr ?? '');
    const fn = compileExpr(expr);
    const color = resolveColor(c.color, defaultPalette[idx % defaultPalette.length]);
    const dashed = c.dashed === true;
    let d = '';
    let penDown = false;
    let prevY = NaN;
    let prevPx = NaN;
    let prevPy = NaN;
    for (let i = 0; i <= 240; i++) {
      const x = xMin + (i / 240) * (xMax - xMin);
      const y = fn({ x });
      if (!Number.isFinite(y) || y < yMin - jump || y > yMax + jump) {
        penDown = false;
        prevY = NaN;
        continue;
      }
      if (penDown && Number.isFinite(prevY) && Math.abs(y - prevY) > jump) {
        penDown = false;
      }
      const nPx = toX(x);
      const nPy = toY(y);
      const px = fmt(nPx, 1);
      const py = fmt(nPy, 1);
      if (penDown) {
        pushSegmentSamples(curvePts, prevPx, prevPy, nPx, nPy, padL, padL + plotW, padT, padT + plotH);
      } else if (nPy >= padT - 12 && nPy <= padT + plotH + 12) {
        curvePts.push([nPx, nPy]);
      }
      d += penDown ? ` L${px} ${py}` : ` M${px} ${py}`;
      penDown = true;
      prevY = y;
      prevPx = nPx;
      prevPy = nPy;
    }
    if (d) {
      geoLayer.push(
        `<path d="${d.trim()}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"${
          dashed ? ' stroke-dasharray="7 4"' : ''
        }/>`,
      );
    }
    const label = String(c.label ?? expr).trim();
    if (label) {
      legendItems.push(
        `<span class="sp-diag-leg-item"><span class="sp-diag-swatch${dashed ? ' dashed' : ''}" style="color:${color}"></span>${escXml(label)}</span>`,
      );
    }
  });

  // Tangents
  const tangents = Array.isArray(cfg.tangents) ? (cfg.tangents as Array<Record<string, unknown>>) : [];
  tangents.forEach((t) => {
    const expr = String(t.expr ?? '');
    const fn = compileExpr(expr);
    const x0 = Number(t.x0 ?? 0);
    if (!Number.isFinite(x0)) return;
    const y0 = fn({ x: x0 });
    const eps = 1e-4;
    const slope = (fn({ x: x0 + eps }) - fn({ x: x0 - eps })) / (2 * eps);
    if (!Number.isFinite(y0) || !Number.isFinite(slope)) return;

    const segLen = Number(t.len) > 0 ? Number(t.len) : (xMax - xMin) * 0.34;
    const x1 = x0 - segLen / 2;
    const x2 = x0 + segLen / 2;
    const y1 = y0 + slope * (x1 - x0);
    const y2 = y0 + slope * (x2 - x0);
    const color = resolveColor(t.color, 'var(--fg)');

    const sx1 = toX(x1);
    const sy1 = toY(y1);
    const sx2 = toX(x2);
    const sy2 = toY(y2);
    const cx = toX(x0);
    const cy = toY(y0);

    pushSegmentSamples(linePts, sx1, sy1, sx2, sy2, padL, padL + plotW, padT, padT + plotH);
    dotPts.push({ x: cx, y: cy, r: 5 });

    geoLayer.push(
      `<line x1="${fmt(sx1, 1)}" y1="${fmt(sy1, 1)}" x2="${fmt(sx2, 1)}" y2="${fmt(sy2, 1)}" stroke="${color}" stroke-width="2" stroke-dasharray="5 4"/>`,
    );
    geoLayer.push(
      `<circle cx="${fmt(cx, 1)}" cy="${fmt(cy, 1)}" r="4.8" fill="${color}" stroke="var(--panel)" stroke-width="1.8"/>`,
    );
    const lbl = t.label !== undefined ? String(t.label).trim() : '';
    if (lbl) {
      const dx = Number.isFinite(Number(t.dx)) ? Number(t.dx) : 10;
      const dy = Number.isFinite(Number(t.dy)) ? Number(t.dy) : -24;
      pendingLabels.push({
        ax: cx,
        ay: cy,
        prefX: cx + dx,
        prefY: cy + dy,
        text: lbl,
        color,
        strokeWidth: '1.6',
        textColor: 'var(--fg)',
        allowLeader: true,
      });
    }
  });

  // Custom segments (guides, asymptotes, arrows)
  segments.forEach((seg, idx) => {
    const x1 = Number(seg.x1);
    const y1 = Number(seg.y1);
    const x2 = Number(seg.x2);
    const y2 = Number(seg.y2);
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const color = resolveColor(seg.color, 'var(--muted)');
    const dashed = seg.dashed === true;
    const arrow = seg.arrow === true;
    const sx1 = toX(x1);
    const sy1 = toY(y1);
    const sx2 = toX(x2);
    const sy2 = toY(y2);
    pushSegmentSamples(linePts, sx1, sy1, sx2, sy2, padL, padL + plotW, padT, padT + plotH);
    geoLayer.push(
      `<line x1="${fmt(sx1, 1)}" y1="${fmt(sy1, 1)}" x2="${fmt(sx2, 1)}" y2="${fmt(sy2, 1)}" stroke="${color}" stroke-width="${
        arrow ? '2.4' : '1.8'
      }"${dashed ? ' stroke-dasharray="5 4"' : ''}${arrow ? ` marker-end="url(#${uid}-arr-${idx})"` : ''}/>`,
    );
    const lbl = String(seg.label ?? '').trim();
    if (lbl) {
      const midX = (sx1 + sx2) / 2;
      const midY = (sy1 + sy2) / 2;
      const dx = Number.isFinite(Number(seg.dx)) ? Number(seg.dx) : 0;
      const dy = Number.isFinite(Number(seg.dy)) ? Number(seg.dy) : -20;
      pendingLabels.push({
        ax: midX,
        ay: midY,
        prefX: midX + dx,
        prefY: midY + dy,
        text: lbl,
        color,
        strokeWidth: '1.4',
        textColor: 'var(--fg)',
        allowLeader: true,
      });
    }
  });

  // Exact secants through (x1, f(x1)) and (x2, f(x2))
  const secants = Array.isArray(cfg.secants) ? (cfg.secants as Array<Record<string, unknown>>) : [];
  secants.forEach((sec) => {
    const expr = String(sec.expr ?? '');
    const fn = compileExpr(expr);
    const sx1 = Number(sec.x1);
    const sx2 = Number(sec.x2);
    if (!Number.isFinite(sx1) || !Number.isFinite(sx2) || Math.abs(sx2 - sx1) < 1e-6) return;
    const sy1 = fn({ x: sx1 });
    const sy2 = fn({ x: sx2 });
    if (!Number.isFinite(sy1) || !Number.isFinite(sy2)) return;
    const slope = (sy2 - sy1) / (sx2 - sx1);
    const padSpan = (xMax - xMin) * 0.25;
    const lx1 = Math.min(sx1, sx2) - padSpan;
    const lx2 = Math.max(sx1, sx2) + padSpan;
    const ly1 = sy1 + slope * (lx1 - sx1);
    const ly2 = sy1 + slope * (lx2 - sx1);
    const color = resolveColor(sec.color, 'var(--accent)');
    const px1 = toX(lx1);
    const py1 = toY(ly1);
    const px2 = toX(lx2);
    const py2 = toY(ly2);
    pushSegmentSamples(linePts, px1, py1, px2, py2, padL, padL + plotW, padT, padT + plotH);
    geoLayer.push(
      `<line x1="${fmt(px1, 1)}" y1="${fmt(py1, 1)}" x2="${fmt(px2, 1)}" y2="${fmt(py2, 1)}" stroke="${color}" stroke-width="2.4"/>`,
    );
    const secLabel = String(sec.label ?? '').trim();
    if (secLabel) {
      legendItems.push(
        `<span class="sp-diag-leg-item"><span class="sp-diag-swatch" style="color:${color}"></span>${escXml(secLabel)}</span>`,
      );
    }
  });

  // Explicit annotated points
  const points = Array.isArray(cfg.points) ? (cfg.points as Array<Record<string, unknown>>) : [];
  points.forEach((pt) => {
    const px0 = Number(pt.x);
    const py0 = Number(pt.y);
    if (!Number.isFinite(px0) || !Number.isFinite(py0)) return;
    const color = resolveColor(pt.color, 'var(--accent)');
    const hollow = pt.hollow === true;
    const cx = toX(px0);
    const cy = toY(py0);
    dotPts.push({ x: cx, y: cy, r: 5.2 });
    geoLayer.push(
      `<circle cx="${fmt(cx, 1)}" cy="${fmt(cy, 1)}" r="5" fill="${hollow ? 'var(--panel)' : color}" stroke="${color}" stroke-width="2.2"/>`,
    );
    const lbl = String(pt.label ?? '').trim();
    if (lbl) {
      const dx = Number.isFinite(Number(pt.dx)) ? Number(pt.dx) : 14;
      const dy = Number.isFinite(Number(pt.dy)) ? Number(pt.dy) : -22;
      pendingLabels.push({
        ax: cx,
        ay: cy,
        prefX: cx + dx,
        prefY: cy + dy,
        text: lbl,
        color,
        strokeWidth: '1.4',
        textColor: 'var(--fg)',
        allowLeader: true,
      });
    }
  });

  // Text callout annotations
  const annotations = Array.isArray(cfg.annotations) ? (cfg.annotations as Array<Record<string, unknown>>) : [];
  annotations.forEach((an) => {
    const ax0 = Number(an.x);
    const ay0 = Number(an.y);
    const text = String(an.text ?? '').trim();
    if (!Number.isFinite(ax0) || !Number.isFinite(ay0) || !text) return;
    const color = resolveColor(an.color, 'var(--fg)');
    const cx = toX(ax0);
    const cy = toY(ay0);
    pendingLabels.push({
      ax: cx,
      ay: cy,
      prefX: cx,
      prefY: cy,
      text,
      color,
      strokeWidth: '1.3',
      textColor: color,
      opacity: '0.96',
      allowLeader: false,
    });
  });

  // Place all queued labels with full awareness of curves, lines, dots, axis labels, and previous labels
  const placedBoxes: Box[] = [];
  const labelBoxHeight = 20;

  const evalPosition = (
    lx: number,
    ly: number,
    tw: number,
    th: number,
    prefX: number,
    prefY: number,
    ax: number,
    ay: number,
  ): { penalty: number; totalScore: number; box: Box } => {
    const box: Box = { x: lx - tw / 2, y: ly - th / 2, w: tw, h: th };
    let penalty = 0;

    for (const ab of axisBoxes) {
      if (boxesOverlap(box, ab, 4)) penalty += 100_000;
    }
    for (const pb of placedBoxes) {
      if (boxesOverlap(box, pb, 5)) penalty += 100_000;
    }
    for (const dp of dotPts) {
      if (pointNearBox(dp.x, dp.y, box, dp.r + 5)) penalty += 14_000;
    }
    for (let i = 0; i < curvePts.length; i++) {
      const [px, py] = curvePts[i];
      if (pointNearBox(px, py, box, 4.5)) penalty += 450;
    }
    for (let i = 0; i < linePts.length; i++) {
      const [px, py] = linePts[i];
      if (pointNearBox(px, py, box, 4.5)) penalty += 450;
    }

    const distPref = Math.hypot(lx - prefX, ly - prefY);
    const distAnchor = Math.hypot(lx - ax, ly - ay);
    const totalScore = penalty + distPref * 0.8 + distAnchor * 0.45;
    return { penalty, totalScore, box };
  };

  for (const item of pendingLabels) {
    const tw = Math.max(42, item.text.length * 7.2 + 16);
    const th = labelBoxHeight;
    const minCx = padL + tw / 2 + 6;
    const maxCx = padL + plotW - tw / 2 - 6;
    const minCy = padT + th / 2 + 6;
    const maxCy = padT + plotH - th / 2 - 6;

    const clampedPrefX = clamp(item.prefX, minCx, maxCx);
    const clampedPrefY = clamp(item.prefY, minCy, maxCy);
    let best = evalPosition(clampedPrefX, clampedPrefY, tw, th, item.prefX, item.prefY, item.ax, item.ay);

    if (best.penalty > 0) {
      const candidates: Array<[number, number]> = [];
      const seen = new Set<string>();
      const pushCand = (cx: number, cy: number) => {
        const kx = clamp(cx, minCx, maxCx);
        const ky = clamp(cy, minCy, maxCy);
        const key = `${Math.round(kx)}:${Math.round(ky)}`;
        if (!seen.has(key)) {
          seen.add(key);
          candidates.push([kx, ky]);
        }
      };

      const radii = [26, 40, 56, 76, 98, 126, 156];
      for (const r of radii) {
        const rx = r + Math.min(48, tw * 0.25);
        for (let k = 0; k < 16; k++) {
          const ang = (k * Math.PI) / 8;
          pushCand(item.ax + rx * Math.cos(ang), item.ay + r * Math.sin(ang));
        }
      }
      // Explicit horizontal clearance around wide label edges relative to anchor & preferred point
      const hClears = [tw / 2 + 14, -(tw / 2 + 14), tw / 2 + 28, -(tw / 2 + 28), 0];
      const vOffsets = [0, -24, 24, -44, 44, -68, 68, -92, 92];
      for (const hx of hClears) {
        for (const vy of vOffsets) {
          pushCand(item.ax + hx, item.ay + vy);
          pushCand(item.prefX + hx * 0.5, item.prefY + vy);
        }
      }

      for (const [cx, cy] of candidates) {
        const res = evalPosition(cx, cy, tw, th, item.prefX, item.prefY, item.ax, item.ay);
        if (res.totalScore < best.totalScore) {
          best = res;
        }
      }
    }

    placedBoxes.push(best.box);
    const lx = best.box.x + tw / 2;
    const ly = best.box.y + th / 2;

    if (item.allowLeader) {
      const nx = clamp(item.ax, best.box.x, best.box.x + tw);
      const ny = clamp(item.ay, best.box.y, best.box.y + th);
      const dist = Math.hypot(nx - item.ax, ny - item.ay);
      if (dist > 12) {
        const ux = (nx - item.ax) / dist;
        const uy = (ny - item.ay) / dist;
        const xStart = item.ax + ux * 6;
        const yStart = item.ay + uy * 6;
        if (Math.hypot(nx - xStart, ny - yStart) > 3) {
          leaderLayer.push(
            `<line x1="${fmt(xStart, 1)}" y1="${fmt(yStart, 1)}" x2="${fmt(nx, 1)}" y2="${fmt(ny, 1)}" stroke="${item.color}" stroke-width="1.3" stroke-dasharray="3 2" opacity="0.78"/>`,
          );
        }
      }
    }

    const opAttr = item.opacity ? ` opacity="${item.opacity}"` : '';
    labelLayer.push(
      `<rect x="${fmt(best.box.x, 1)}" y="${fmt(best.box.y, 1)}" width="${fmt(tw, 1)}" height="${th}" fill="var(--panel)" stroke="${item.color}" stroke-width="${item.strokeWidth}"${opAttr}/>`,
    );
    labelLayer.push(
      `<text x="${fmt(lx, 1)}" y="${fmt(ly + 4, 1)}" fill="${item.textColor}" font-family="var(--font-mono)" font-size="11" font-weight="700" text-anchor="middle">${escXml(item.text)}</text>`,
    );
  }

  parts.push(`<g clip-path="url(#${uid}-clip)">${geoLayer.join('')}${leaderLayer.join('')}${labelLayer.join('')}</g>`);
  parts.push(`<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="none" stroke="var(--line)" stroke-width="1.8"/>`);

  parts.push(
    `<text x="${padL + plotW - 6}" y="${padT + plotH - 7}" fill="var(--muted)" font-family="var(--font-mono)" font-size="11" text-anchor="end">${escXml(xLabel)}</text>`,
  );
  parts.push(
    `<text x="${padL + 8}" y="${padT + 15}" fill="var(--muted)" font-family="var(--font-mono)" font-size="11" text-anchor="start">${escXml(yLabel)}</text>`,
  );

  const svg = `<svg class="sp-diagram-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escXml(cfg.caption ?? 'Математический график')}">${parts.join('')}</svg>`;
  const legendHtml = legendItems.length ? `<div class="sp-diag-legend">${legendItems.join('')}</div>` : '';
  return { svg, legendHtml };
}

function renderProductAreaSvg(cfg: Record<string, unknown>): string {
  const fLbl = String(cfg.fLabel ?? 'f(x)');
  const gLbl = String(cfg.gLabel ?? 'g(x)');
  const dfLbl = String(cfg.dfLabel ?? 'Δf');
  const dgLbl = String(cfg.dgLabel ?? 'Δg');

  const x0 = 90;
  const y0 = 96;
  const w0 = 204;
  const h0 = 148;
  const dw = 56;
  const dh = 46;

  return `<svg class="sp-diagram-svg" viewBox="0 0 680 310" role="img" aria-label="${escXml(cfg.caption ?? 'Геометрический смысл правила произведения')}">
    <rect x="0" y="0" width="680" height="310" fill="var(--panel)"/>
    <!-- Базовый прямоугольник f·g -->
    <rect x="${x0}" y="${y0}" width="${w0}" height="${h0}" fill="var(--panel-2)" stroke="var(--line)" stroke-width="2"/>
    <text x="${x0 + w0 / 2}" y="${y0 + h0 / 2 + 6}" fill="var(--fg)" font-family="var(--font-mono)" font-size="18" font-weight="700" text-anchor="middle">${escXml(fLbl)} · ${escXml(gLbl)}</text>

    <!-- Правая полоса g·Δf -->
    <rect x="${x0 + w0}" y="${y0}" width="${dw}" height="${h0}" fill="color-mix(in srgb, var(--accent-2) 22%, var(--panel))" stroke="var(--accent-2)" stroke-width="2"/>
    <text x="${x0 + w0 + dw / 2}" y="${y0 + h0 / 2 + 5}" fill="var(--accent-2)" font-family="var(--font-mono)" font-size="13" font-weight="700" text-anchor="middle">g·${escXml(dfLbl)}</text>

    <!-- Верхняя полоса f·Δg -->
    <rect x="${x0}" y="${y0 - dh}" width="${w0}" height="${dh}" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
    <text x="${x0 + w0 / 2}" y="${y0 - dh / 2 + 5}" fill="var(--accent)" font-family="var(--font-mono)" font-size="14" font-weight="700" text-anchor="middle">f·${escXml(dgLbl)}</text>

    <!-- Уголочек Δf·Δg -->
    <rect x="${x0 + w0}" y="${y0 - dh}" width="${dw}" height="${dh}" fill="color-mix(in srgb, var(--accent-3) 26%, var(--panel))" stroke="var(--accent-3)" stroke-width="2" stroke-dasharray="4 3"/>
    <text x="${x0 + w0 + dw / 2}" y="${y0 - dh / 2 + 4}" fill="var(--fg)" font-family="var(--font-mono)" font-size="11" font-weight="700" text-anchor="middle">${escXml(dfLbl)}·${escXml(dgLbl)}</text>

    <!-- Выноска к уголку -->
    <line x1="${x0 + w0 + dw + 4}" y1="${y0 - dh / 2}" x2="${x0 + w0 + dw + 24}" y2="${y0 - dh / 2 - 12}" stroke="var(--muted)" stroke-width="1.5"/>
    <text x="${x0 + w0 + dw + 28}" y="${y0 - dh / 2 - 9}" fill="var(--muted)" font-family="var(--font-mono)" font-size="11" font-weight="700">→ 0 (мелочь!)</text>

    <!-- Размеры сторон снизу и слева -->
    <line x1="${x0}" y1="${y0 + h0 + 18}" x2="${x0 + w0}" y2="${y0 + h0 + 18}" stroke="var(--line)" stroke-width="1.5"/>
    <line x1="${x0}" y1="${y0 + h0 + 13}" x2="${x0}" y2="${y0 + h0 + 23}" stroke="var(--line)" stroke-width="1.5"/>
    <line x1="${x0 + w0}" y1="${y0 + h0 + 13}" x2="${x0 + w0}" y2="${y0 + h0 + 23}" stroke="var(--line)" stroke-width="1.5"/>
    <text x="${x0 + w0 / 2}" y="${y0 + h0 + 36}" fill="var(--fg)" font-family="var(--font-mono)" font-size="13" font-weight="700" text-anchor="middle">${escXml(fLbl)}</text>

    <line x1="${x0 + w0}" y1="${y0 + h0 + 18}" x2="${x0 + w0 + dw}" y2="${y0 + h0 + 18}" stroke="var(--accent-2)" stroke-width="1.8"/>
    <line x1="${x0 + w0 + dw}" y1="${y0 + h0 + 13}" x2="${x0 + w0 + dw}" y2="${y0 + h0 + 23}" stroke="var(--accent-2)" stroke-width="1.8"/>
    <text x="${x0 + w0 + dw / 2}" y="${y0 + h0 + 36}" fill="var(--accent-2)" font-family="var(--font-mono)" font-size="13" font-weight="700" text-anchor="middle">${escXml(dfLbl)}</text>

    <line x1="${x0 - 20}" y1="${y0}" x2="${x0 - 20}" y2="${y0 + h0}" stroke="var(--line)" stroke-width="1.5"/>
    <line x1="${x0 - 25}" y1="${y0}" x2="${x0 - 15}" y2="${y0}" stroke="var(--line)" stroke-width="1.5"/>
    <line x1="${x0 - 25}" y1="${y0 + h0}" x2="${x0 - 15}" y2="${y0 + h0}" stroke="var(--line)" stroke-width="1.5"/>
    <text x="${x0 - 30}" y="${y0 + h0 / 2 + 4}" fill="var(--fg)" font-family="var(--font-mono)" font-size="13" font-weight="700" text-anchor="end">${escXml(gLbl)}</text>

    <line x1="${x0 - 20}" y1="${y0 - dh}" x2="${x0 - 20}" y2="${y0}" stroke="var(--accent)" stroke-width="1.8"/>
    <line x1="${x0 - 25}" y1="${y0 - dh}" x2="${x0 - 15}" y2="${y0 - dh}" stroke="var(--accent)" stroke-width="1.8"/>
    <text x="${x0 - 30}" y="${y0 - dh / 2 + 4}" fill="var(--accent)" font-family="var(--font-mono)" font-size="13" font-weight="700" text-anchor="end">${escXml(dgLbl)}</text>

    <!-- Правая панель: разбор формулы -->
    <rect x="396" y="48" width="268" height="208" fill="var(--panel-2)" stroke="var(--line)" stroke-width="2"/>
    <text x="414" y="78" fill="var(--fg)" font-family="var(--font-mono)" font-size="14" font-weight="700">Прирост площади ΔS:</text>

    <rect x="414" y="96" width="14" height="14" fill="color-mix(in srgb, var(--accent-2) 26%, var(--panel))" stroke="var(--accent-2)" stroke-width="1.6"/>
    <text x="436" y="108" fill="var(--fg)" font-family="var(--font-mono)" font-size="13">+ g · ${escXml(dfLbl)}  (правая полоса)</text>

    <rect x="414" y="126" width="14" height="14" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>
    <text x="436" y="138" fill="var(--fg)" font-family="var(--font-mono)" font-size="13">+ f · ${escXml(dgLbl)}  (верхняя полоса)</text>

    <rect x="414" y="156" width="14" height="14" fill="color-mix(in srgb, var(--accent-3) 30%, var(--panel))" stroke="var(--accent-3)" stroke-width="1.6" stroke-dasharray="3 2"/>
    <text x="436" y="168" fill="var(--muted)" font-family="var(--font-mono)" font-size="12">+ ${escXml(dfLbl)}·${escXml(dgLbl)} → 0</text>

    <line x1="414" y1="188" x2="646" y2="188" stroke="var(--line)" stroke-width="1.2" opacity="0.35"/>
    <text x="414" y="214" fill="var(--fg)" font-family="var(--font-mono)" font-size="13" font-weight="700">Делим на Δx и Δx → 0:</text>
    <text x="414" y="238" fill="var(--accent)" font-family="var(--font-mono)" font-size="16" font-weight="700">(f · g)' = f'g + fg'</text>
  </svg>`;
}

function renderChainFlowSvg(cfg: Record<string, unknown>, uid: string): string {
  const nodes = (Array.isArray(cfg.nodes) ? cfg.nodes : []) as Array<Record<string, unknown>>;
  const forward = (Array.isArray(cfg.forward) ? cfg.forward : []) as Array<Record<string, unknown>>;
  const backward = (Array.isArray(cfg.backward) ? cfg.backward : []) as Array<Record<string, unknown>>;
  const result = cfg.result !== undefined ? String(cfg.result).trim() : '';

  const W = 680;
  const H = result ? 248 : 204;
  const n = nodes.length;
  const padX = 16;
  const gap = n >= 4 ? 54 : 62;
  const boxW = Math.floor((W - padX * 2 - gap * (n - 1)) / n);
  const boxH = 58;
  const topY = 66;

  const xs = nodes.map((_, i) => padX + i * (boxW + gap));

  const parts: string[] = [
    `<defs>
      <marker id="${uid}-arr-fwd" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,1 L7,4 L0,7 Z" fill="var(--accent-2)"/>
      </marker>
      <marker id="${uid}-arr-bwd" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
        <path d="M0,1 L7,4 L0,7 Z" fill="var(--accent)"/>
      </marker>
    </defs>`,
    `<rect x="0" y="0" width="${W}" height="${H}" fill="var(--panel)"/>`,
    `<text x="18" y="25" fill="var(--accent-2)" font-family="var(--font-mono)" font-size="12" font-weight="700">прямой проход →</text>`,
    `<text x="${W - 18}" y="25" fill="var(--accent)" font-family="var(--font-mono)" font-size="12" font-weight="700" text-anchor="end">← производные перемножаются</text>`,
  ];

  // Nodes
  nodes.forEach((node, i) => {
    const x = xs[i];
    const title = String(node.title ?? '');
    const sub = String(node.sub ?? '').trim();
    const tone = node.tone ? resolveColor(node.tone) : 'var(--line)';
    parts.push(
      `<rect x="${x}" y="${topY}" width="${boxW}" height="${boxH}" fill="var(--panel-2)" stroke="${tone}" stroke-width="2"/>`,
    );
    parts.push(
      `<text x="${x + boxW / 2}" y="${topY + (sub ? 25 : 34)}" fill="var(--fg)" font-family="var(--font-mono)" font-size="${n >= 4 ? 13.5 : 15}" font-weight="700" text-anchor="middle">${escXml(title)}</text>`,
    );
    if (sub) {
      parts.push(
        `<text x="${x + boxW / 2}" y="${topY + 45}" fill="var(--muted)" font-family="var(--font-mono)" font-size="${n >= 4 ? 11 : 11.5}" text-anchor="middle">${escXml(sub)}</text>`,
      );
    }
  });

  // Forward arrows between boxes + backward arrows underneath
  for (let i = 0; i < n - 1; i++) {
    const xStart = xs[i] + boxW + 4;
    const xEnd = xs[i + 1] - 4;
    const midX = (xStart + xEnd) / 2;
    const midY = topY + boxH / 2;

    parts.push(
      `<line x1="${xStart}" y1="${midY}" x2="${xEnd}" y2="${midY}" stroke="var(--accent-2)" stroke-width="2.2" marker-end="url(#${uid}-arr-fwd)"/>`,
    );
    const fLbl = String(forward[i]?.label ?? '').trim();
    if (fLbl) {
      const fPillW = Math.max(36, fLbl.length * 6.8 + 10);
      const pillCy = topY - 14;
      parts.push(
        `<line x1="${fmt(midX, 1)}" y1="${fmt(pillCy + 9, 1)}" x2="${fmt(midX, 1)}" y2="${fmt(midY - 3, 1)}" stroke="var(--accent-2)" stroke-width="1.2" stroke-dasharray="2 2" opacity="0.65"/>`,
      );
      parts.push(
        `<rect x="${fmt(midX - fPillW / 2, 1)}" y="${fmt(pillCy - 9, 1)}" width="${fmt(fPillW, 1)}" height="18" fill="var(--panel)" stroke="color-mix(in srgb, var(--accent-2) 55%, transparent)" stroke-width="1.2"/>`,
      );
      parts.push(
        `<text x="${fmt(midX, 1)}" y="${fmt(pillCy + 4, 1)}" fill="var(--accent-2)" font-family="var(--font-mono)" font-size="11.5" font-weight="700" text-anchor="middle">${escXml(fLbl)}</text>`,
      );
    }

    const bY = topY + boxH + 30;
    const bxRight = xs[i + 1] + boxW * 0.25;
    const bxLeft = xs[i] + boxW * 0.75;
    parts.push(
      `<line x1="${bxRight}" y1="${bY}" x2="${bxLeft}" y2="${bY}" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#${uid}-arr-bwd)"/>`,
    );
    const bLbl = String(backward[i]?.label ?? '').trim();
    if (bLbl) {
      const pillW = Math.max(48, bLbl.length * 7.4 + 16);
      const pillX = (bxRight + bxLeft) / 2 - pillW / 2;
      parts.push(
        `<rect x="${fmt(pillX, 1)}" y="${bY + 8}" width="${fmt(pillW, 1)}" height="24" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>`,
      );
      parts.push(
        `<text x="${fmt((bxRight + bxLeft) / 2, 1)}" y="${bY + 24}" fill="var(--accent)" font-family="var(--font-mono)" font-size="12.5" font-weight="700" text-anchor="middle">${escXml(bLbl)}</text>`,
      );
    }
  }

  if (result) {
    const rw = Math.min(W - 40, Math.max(260, result.length * 8.4 + 34));
    parts.push(
      `<rect x="${fmt((W - rw) / 2, 1)}" y="${H - 42}" width="${fmt(rw, 1)}" height="28" fill="var(--panel-2)" stroke="var(--line)" stroke-width="1.6"/>`,
    );
    parts.push(
      `<text x="${W / 2}" y="${H - 23}" fill="var(--fg)" font-family="var(--font-mono)" font-size="13" font-weight="700" text-anchor="middle">${escXml(result)}</text>`,
    );
  }

  return `<svg class="sp-diagram-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escXml(cfg.caption ?? 'Схема правила цепочки')}">${parts.join('')}</svg>`;
}

export function renderDiagramHtml(parsed: ParsedDiagramResult, compileExpr: DiagramDeps['compileExpr']): string {
  if (!parsed.ok) {
    return `<div class="sp-widget-error">Ошибка диаграммы: ${escXml(parsed.error)}</div>`;
  }

  const uid = hashId(JSON.stringify(parsed));
  let bodyHtml = '';
  let legendHtml = '';

  if (parsed.type === 'plot') {
    const out = renderPlotSvg(parsed.config, compileExpr, uid);
    bodyHtml = out.svg;
    legendHtml = out.legendHtml;
  } else if (parsed.type === 'product-area') {
    bodyHtml = renderProductAreaSvg(parsed.config);
  } else if (parsed.type === 'chain-flow') {
    bodyHtml = renderChainFlowSvg(parsed.config, uid);
  }

  const capHtml = parsed.caption ? `<figcaption>${escXml(parsed.caption)}</figcaption>` : '';
  return `<figure class="sp-diagram" data-zoomable-diagram><div class="sp-diagram-stage" data-zoom-trigger role="button" tabindex="0" aria-label="Увеличить график">${bodyHtml}</div>${legendHtml}<div class="sp-diagram-foot">${capHtml}<button type="button" class="sp-diag-zoom-btn mono" data-zoom-trigger aria-label="Открыть график крупнее">Увеличить ↗</button></div></figure>`;
}
