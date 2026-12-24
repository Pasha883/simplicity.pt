import type { TopicId } from './task-bank-types';
import type { TopicMastery } from './task-bank';
import {
  SKILL_CLUSTERS,
  type MicroSkillId,
  type MicroSkillStat,
  type SkillClusterId,
} from './micro-skills';

export interface SkillEdge {
  from: TopicId;
  to: TopicId;
}

export const SKILL_GRAPH_EDGES: SkillEdge[] = [
  { from: 'ml-basics', to: 'python-da' },
  { from: 'python-da', to: 'features-tasks' },
  { from: 'ml-basics', to: 'linalg' },
  { from: 'features-tasks', to: 'linreg' },
  { from: 'linalg', to: 'linreg' },
  { from: 'linalg', to: 'calculus' },
  { from: 'linreg', to: 'prob-stats' },
  { from: 'calculus', to: 'trees-dl' },
  { from: 'prob-stats', to: 'trees-dl' },
  { from: 'prob-stats', to: 'olymp' },
  { from: 'trees-dl', to: 'olymp' },
];

const GRAPH_COORDS_H: Record<TopicId, { col: number; row: number }> = {
  'ml-basics': { col: 0, row: 0 },
  'python-da': { col: 0, row: 1 },
  'features-tasks': { col: 0, row: 2 },
  linalg: { col: 1, row: 0 },
  linreg: { col: 1, row: 1 },
  calculus: { col: 2, row: 0 },
  'prob-stats': { col: 2, row: 1 },
  'trees-dl': { col: 3, row: 0 },
  olymp: { col: 3, row: 1 },
};

const GRAPH_COORDS_V: Record<TopicId, { col: number; row: number }> = {
  'ml-basics': { col: 0, row: 0 },
  'python-da': { col: 1, row: 0 },
  linalg: { col: 0, row: 1 },
  'features-tasks': { col: 1, row: 1 },
  calculus: { col: 0, row: 2 },
  linreg: { col: 1, row: 2 },
  'prob-stats': { col: 1, row: 3 },
  'trees-dl': { col: 0, row: 4 },
  olymp: { col: 1, row: 4 },
};

const RADAR_ORDER: TopicId[] = [
  'ml-basics',
  'python-da',
  'features-tasks',
  'linreg',
  'trees-dl',
  'olymp',
  'prob-stats',
  'calculus',
  'linalg',
];

const TIER_LABEL: Record<TopicMastery['skillTier'], string> = {
  empty: 'не начато',
  start: 'старт',
  mid: 'в процессе',
  strong: 'уверенно',
  master: 'мастер',
};

const DIFF_ORDER_BARS: Array<{ key: 'base' | 'mid' | 'olymp'; tag: string; cls: string }> = [
  { key: 'base', tag: 'Б', cls: 'sm-bar-base' },
  { key: 'mid', tag: 'С', cls: 'sm-bar-mid' },
  { key: 'olymp', tag: 'О', cls: 'sm-bar-olymp' },
];

const escapeXml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export function buildSkillGraphSvg(
  mastery: TopicMastery[],
  selectedId: TopicId,
  orientation: 'horizontal' | 'vertical',
): string {
  const byId = new Map<TopicId, TopicMastery>(mastery.map((m) => [m.topic.id, m]));
  const isHoriz = orientation === 'horizontal';
  const coordsMap = isHoriz ? GRAPH_COORDS_H : GRAPH_COORDS_V;

  const nw = isHoriz ? 158 : 148;
  const nh = isHoriz ? 96 : 88;
  const gx = isHoriz ? 30 : 24;
  const gy = isHoriz ? 46 : 28;
  const padX = isHoriz ? 18 : 10;
  const padY = isHoriz ? 24 : 16;
  const stepX = nw + gx;
  const stepY = nh + gy;

  const coordValues = Object.values(coordsMap);
  const maxCol = Math.max(...coordValues.map((c) => c.col));
  const maxRow = Math.max(...coordValues.map((c) => c.row));
  const width = padX * 2 + maxCol * stepX + nw;
  const height = padY * 2 + maxRow * stepY + nh;

  const prefix = isHoriz ? 'sm-h' : 'sm-v';

  const posMap = new Map<
    TopicId,
    { m: TopicMastery; x: number; y: number; col: number; row: number }
  >();

  for (const m of mastery) {
    const c = coordsMap[m.topic.id];
    posMap.set(m.topic.id, {
      m,
      col: c.col,
      row: c.row,
      x: padX + c.col * stepX,
      y: padY + c.row * stepY,
    });
  }

  const edgesSvg: string[] = [];
  for (const edge of SKILL_GRAPH_EDGES) {
    const from = posMap.get(edge.from);
    const to = posMap.get(edge.to);
    if (!from || !to) continue;

    let d = '';
    if (from.col === to.col && to.row > from.row) {
      const x1 = from.x + nw / 2;
      const y1 = from.y + nh;
      const x2 = to.x + nw / 2;
      const y2 = to.y - 3;
      d = `M ${x1} ${y1} L ${x2} ${y2}`;
    } else if (from.row === to.row && to.col > from.col) {
      const x1 = from.x + nw;
      const y1 = from.y + nh / 2;
      const x2 = to.x - 3;
      const y2 = to.y + nh / 2;
      d = `M ${x1} ${y1} L ${x2} ${y2}`;
    } else if (to.col < from.col && to.row > from.row) {
      // Вертикальная диагональ (на мобилке: prob-stats (1,2) -> trees-dl (0,3))
      const x1 = from.x + nw * 0.25;
      const y1 = from.y + nh;
      const x2 = to.x + nw * 0.75;
      const y2 = to.y - 3;
      const midY = (y1 + y2) / 2;
      d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
    } else {
      // Горизонтальная диагональ вверх (на ПК: prob-stats (2,1) -> trees-dl (3,0))
      const x1 = from.x + nw;
      const y1 = from.y + nh * 0.35;
      const x2 = to.x - 3;
      const y2 = to.y + nh * 0.65;
      const midX = (x1 + x2) / 2;
      d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
    }

    const fromPct = from.m.weightedPct;
    const toPct = to.m.weightedPct;
    const edgeCls =
      fromPct >= 75 && toPct >= 50
        ? 'sm-edge is-done'
        : fromPct >= 25
          ? 'sm-edge is-active'
          : 'sm-edge';
    const marker =
      edgeCls === 'sm-edge is-done'
        ? `url(#${prefix}-arrow-done)`
        : edgeCls === 'sm-edge is-active'
          ? `url(#${prefix}-arrow-active)`
          : `url(#${prefix}-arrow)`;

    edgesSvg.push(`<path class="${edgeCls}" d="${d}" fill="none" marker-end="${marker}" />`);
  }

  const barTrackX = isHoriz ? 26 : 24;
  const barTrackW = nw - barTrackX - 10;
  const nodesSvg: string[] = [];

  for (const m of mastery) {
    const pos = posMap.get(m.topic.id);
    if (!pos) continue;
    const { x, y } = pos;
    const isSelected = m.topic.id === selectedId;
    const cls = `sm-node sm-tier-${m.skillTier}${isSelected ? ' is-selected' : ''}`;
    const labelAria = `${m.topic.title}: ${m.weightedPct}%, решено ${m.tasksSolved} из ${m.tasksTotal} (${TIER_LABEL[m.skillTier]})`;

    const barsSvg: string[] = [];
    const barStartY = isHoriz ? y + 48 : y + 43;
    const barRowGap = isHoriz ? 10 : 9;
    DIFF_ORDER_BARS.forEach((b, idx) => {
      const bucket = m.byDiff[b.key];
      const ratio = bucket.total > 0 ? Math.min(1, bucket.solved / bucket.total) : 0;
      const fillW = ratio > 0 ? Math.max(4, Math.round(barTrackW * ratio)) : 0;
      const rowY = barStartY + idx * barRowGap;
      barsSvg.push(
        `<text class="sm-bar-lbl" x="${x + 10}" y="${rowY + 5}">${b.tag}</text>` +
          `<rect class="sm-bar-track" x="${x + barTrackX}" y="${rowY}" width="${barTrackW}" height="5" rx="0" />` +
          (fillW > 0
            ? `<rect class="${b.cls}" x="${x + barTrackX}" y="${rowY}" width="${fillW}" height="5" rx="0" />`
            : ''),
      );
    });

    const footerY = y + nh - 8;
    const scoreText = `${m.weightedPct}%`;
    const solvedText = `${m.tasksSolved}/${m.tasksTotal} · ${m.weightedPoints} очк.`;

    nodesSvg.push(
      `<g class="${cls}" data-sm-node="${escapeXml(m.topic.id)}" role="button" tabindex="0" aria-pressed="${isSelected ? 'true' : 'false'}" aria-label="${escapeXml(labelAria)}">` +
        `<title>${escapeXml(labelAria)}</title>` +
        `<rect class="sm-shadow" x="${x + 3}" y="${y + 3}" width="${nw}" height="${nh}" rx="0" />` +
        `<rect class="sm-box" x="${x}" y="${y}" width="${nw}" height="${nh}" rx="0" />` +
        `<text class="sm-node-title" x="${x + 10}" y="${y + 19}">${escapeXml(m.topic.shortTitle)}</text>` +
        `<text class="sm-node-pct" x="${x + nw - 10}" y="${y + 19}" text-anchor="end">${escapeXml(scoreText)}</text>` +
        `<text class="sm-node-meta" x="${x + 10}" y="${y + (isHoriz ? 36 : 33)}">${escapeXml(solvedText)}</text>` +
        barsSvg.join('') +
        `<text class="sm-node-tier" x="${x + nw - 10}" y="${footerY}" text-anchor="end">${escapeXml(TIER_LABEL[m.skillTier])}</text>` +
        `</g>`,
    );
  }

  return (
    `<svg class="sm-svg sm-svg-${orientation}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Карта знаний по темам и сложности">` +
    `<defs>` +
    `<marker id="${prefix}-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-muted" /></marker>` +
    `<marker id="${prefix}-arrow-active" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-accent" /></marker>` +
    `<marker id="${prefix}-arrow-done" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-done" /></marker>` +
    `</defs>` +
    edgesSvg.join('') +
    nodesSvg.join('') +
    `</svg>`
  );
}

function polarPoint(cx: number, cy: number, radius: number, angleRad: number): [number, number] {
  return [
    Math.round((cx + radius * Math.cos(angleRad)) * 10) / 10,
    Math.round((cy + radius * Math.sin(angleRad)) * 10) / 10,
  ];
}

export function buildSkillRadarSvg(mastery: TopicMastery[], selectedId: TopicId): string {
  const byId = new Map<TopicId, TopicMastery>(mastery.map((m) => [m.topic.id, m]));
  const items = RADAR_ORDER.map((id) => byId.get(id)).filter((x): x is TopicMastery => Boolean(x));

  const width = 540;
  const height = 410;
  const cx = 270;
  const cy = 205;
  const maxR = 116;
  const n = items.length;
  const minR = 4;

  const angleAt = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;

  const ringsSvg: string[] = [];
  for (const pct of [25, 50, 75, 100]) {
    const r = (maxR * pct) / 100;
    const pts = items
      .map((_, i) => polarPoint(cx, cy, r, angleAt(i)).join(','))
      .join(' ');
    ringsSvg.push(`<polygon class="sm-radar-ring${pct === 100 ? ' is-outer' : ''}" points="${pts}" />`);
    ringsSvg.push(
      `<text class="sm-radar-tick" x="${cx + 4}" y="${Math.round(cy - r + 11)}">${pct}%</text>`,
    );
  }

  const spokesSvg: string[] = [];
  items.forEach((m, i) => {
    const [x2, y2] = polarPoint(cx, cy, maxR, angleAt(i));
    const isSel = m.topic.id === selectedId;
    spokesSvg.push(
      `<line class="sm-radar-spoke${isSel ? ' is-selected' : ''}" data-sm-spoke="${escapeXml(m.topic.id)}" x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" />`,
    );
  });

  const buildLayerPoly = (ratioFn: (m: TopicMastery) => number, cls: string): string => {
    const pts = items
      .map((m, i) => {
        const ratio = Math.max(0, Math.min(1, ratioFn(m)));
        const r = ratio > 0 ? minR + (maxR - minR) * ratio : minR;
        return polarPoint(cx, cy, r, angleAt(i)).join(',');
      })
      .join(' ');
    return `<polygon class="${cls}" points="${pts}" />`;
  };

  const basePoly = buildLayerPoly(
    (m) => (m.byDiff.base.total > 0 ? m.byDiff.base.solved / m.byDiff.base.total : 0),
    'sm-radar-poly-base',
  );
  const olympPoly = buildLayerPoly(
    (m) => (m.byDiff.olymp.total > 0 ? m.byDiff.olymp.solved / m.byDiff.olymp.total : 0),
    'sm-radar-poly-olymp',
  );
  const weightedPoly = buildLayerPoly((m) => m.weightedPct / 100, 'sm-radar-poly-weighted');

  const verticesAndLabelsSvg: string[] = [];
  items.forEach((m, i) => {
    const ang = angleAt(i);
    const ratio = Math.max(0, Math.min(1, m.weightedPct / 100));
    const vr = ratio > 0 ? minR + (maxR - minR) * ratio : minR;
    const [vx, vy] = polarPoint(cx, cy, vr, ang);
    const [hx, hy] = polarPoint(cx, cy, maxR + 12, ang);
    const [lx, ly] = polarPoint(cx, cy, maxR + 22, ang);

    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const anchor = Math.abs(cosA) < 0.2 ? 'middle' : cosA > 0 ? 'start' : 'end';
    const labelY = sinA < -0.5 ? ly - 4 : sinA > 0.5 ? ly + 10 : ly + 3;
    const isSel = m.topic.id === selectedId;
    const aria = `${m.topic.shortTitle}: ${m.weightedPct}% (${m.tasksSolved}/${m.tasksTotal})`;

    verticesAndLabelsSvg.push(
      `<g class="sm-node sm-radar-item${isSel ? ' is-selected' : ''}" data-sm-node="${escapeXml(m.topic.id)}" role="button" tabindex="0" aria-pressed="${isSel ? 'true' : 'false'}" aria-label="${escapeXml(aria)}">` +
        `<title>${escapeXml(aria)}</title>` +
        `<line class="sm-radar-hit" x1="${cx}" y1="${cy}" x2="${hx}" y2="${hy}" stroke="transparent" stroke-width="24" />` +
        `<rect class="sm-radar-dot" x="${vx - 4}" y="${vy - 4}" width="8" height="8" rx="0" />` +
        `<text class="sm-radar-lbl" x="${lx}" y="${labelY}" text-anchor="${anchor}">${escapeXml(m.topic.shortTitle)} <tspan class="sm-radar-lbl-pct">${m.weightedPct}%</tspan></text>` +
        `</g>`,
    );
  });

  return (
    `<svg class="sm-svg sm-svg-radar" viewBox="0 0 ${width} ${height}" role="img" aria-label="Радар навыков по ${items.length} темам с учётом сложности">` +
    ringsSvg.join('') +
    spokesSvg.join('') +
    basePoly +
    olympPoly +
    weightedPoly +
    verticesAndLabelsSvg.join('') +
    `</svg>`
  );
}

export function buildMicroSkillGraphSvg(
  stats: MicroSkillStat[],
  selectedId: MicroSkillId,
): string {
  const width = 1264;
  const height = 644;

  const CLUSTER_CENTERS: Record<SkillClusterId, { cx: number; cy: number }> = {
    'ml-core': { cx: 210, cy: 195 },
    'data-prep': { cx: 255, cy: 465 },
    'linear-models': { cx: 565, cy: 200 },
    'math-opt': { cx: 615, cy: 460 },
    'prob-stats': { cx: 940, cy: 195 },
    'dl-olymp': { cx: 995, cy: 460 },
  };

  interface LayoutNode {
    s: MicroSkillStat;
    x: number;
    y: number;
    hx: number;
    hy: number;
    r: number;
  }

  const byCluster = new Map<SkillClusterId, MicroSkillStat[]>();
  for (const c of SKILL_CLUSTERS) byCluster.set(c.id, []);
  for (const s of stats) byCluster.get(s.cluster)?.push(s);

  const layoutNodes: LayoutNode[] = [];
  const nodeById = new Map<MicroSkillId, LayoutNode>();

  for (const c of SKILL_CLUSTERS) {
    const group = byCluster.get(c.id) || [];
    const anchor = CLUSTER_CENTERS[c.id];
    const count = Math.max(1, group.length);
    const rx = count >= 6 ? 114 : 104;
    const ry = count >= 6 ? 82 : 76;

    group.forEach((s, idx) => {
      const angle = -Math.PI / 2 - 0.35 + (2 * Math.PI * idx) / count;
      const hx = anchor.cx + Math.cos(angle) * rx;
      const hy = anchor.cy + Math.sin(angle) * ry;
      const r = Math.round(12 + Math.min(8, Math.sqrt(s.total) * 1.85));
      const ln: LayoutNode = { s, x: hx, y: hy, hx, hy, r };
      layoutNodes.push(ln);
      nodeById.set(s.id, ln);
    });
  }

  // Детерминированная релаксация, чтобы кружки и подписи стояли свободно без перекрытий
  const minDist = 112;
  for (let iter = 0; iter < 24; iter++) {
    for (let i = 0; i < layoutNodes.length; i++) {
      const a = layoutNodes[i];
      for (let j = i + 1; j < layoutNodes.length; j++) {
        const b = layoutNodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        if (d < minDist) {
          const push = ((minDist - d) / d) * 0.45;
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
        }
      }
      a.x += (a.hx - a.x) * 0.06;
      a.y += (a.hy - a.y) * 0.06;
      a.x = Math.max(88, Math.min(1176, a.x));
      a.y = Math.max(76, Math.min(568, a.y));
    }
  }

  for (const ln of layoutNodes) {
    ln.x = Math.round(ln.x * 10) / 10;
    ln.y = Math.round(ln.y * 10) / 10;
  }

  const clusterCloudsSvg = SKILL_CLUSTERS.map((cluster) => {
    const members = layoutNodes.filter((ln) => ln.s.cluster === cluster.id);
    const fallback = CLUSTER_CENTERS[cluster.id];
    const cx =
      members.length > 0
        ? Math.round((members.reduce((acc, m) => acc + m.x, 0) / members.length) * 10) / 10
        : fallback.cx;
    const cy =
      members.length > 0
        ? Math.round((members.reduce((acc, m) => acc + m.y, 0) / members.length) * 10) / 10
        : fallback.cy;
    return (
      `<g class="sm-cluster-hdr sm-cl-${escapeXml(cluster.id)}" data-sm-cluster-hdr="${escapeXml(cluster.id)}" transform="translate(${cx} ${cy})">` +
      `<circle class="sm-cluster-halo" cx="0" cy="0" r="138" />` +
      `<text class="sm-cluster-lbl" x="0" y="-118" text-anchor="middle">${escapeXml(cluster.shortTitle)}</text>` +
      `</g>`
    );
  }).join('');

  const edgesSvg: string[] = [];
  for (const to of layoutNodes) {
    for (const prereqId of to.s.prereqs) {
      const from = nodeById.get(prereqId);
      if (!from) continue;

      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) continue;

      const ux = dx / dist;
      const uy = dy / dist;
      const x1 = Math.round((from.x + ux * (from.r + 3)) * 10) / 10;
      const y1 = Math.round((from.y + uy * (from.r + 3)) * 10) / 10;
      const x2 = Math.round((to.x - ux * (to.r + 7)) * 10) / 10;
      const y2 = Math.round((to.y - uy * (to.r + 7)) * 10) / 10;

      const fromPct = from.s.weightedPct;
      const toPct = to.s.weightedPct;
      const edgeClsBase =
        fromPct >= 75 && toPct >= 50
          ? 'sm-edge is-done'
          : fromPct >= 25
            ? 'sm-edge is-active'
            : 'sm-edge';
      const isConnectedSel = from.s.id === selectedId || to.s.id === selectedId;
      const edgeCls = `${edgeClsBase}${isConnectedSel ? ' is-edge-hi' : ''}`;
      const markerBase =
        edgeClsBase === 'sm-edge is-done'
          ? 'done'
          : edgeClsBase === 'sm-edge is-active'
            ? 'active'
            : 'muted';
      const marker = isConnectedSel
        ? 'url(#sm-mg-arrow-hi)'
        : markerBase === 'done'
          ? 'url(#sm-mg-arrow-done)'
          : markerBase === 'active'
            ? 'url(#sm-mg-arrow-active)'
            : 'url(#sm-mg-arrow)';

      edgesSvg.push(
        `<line class="${edgeCls}" data-edge-from="${escapeXml(from.s.id)}" data-edge-to="${escapeXml(to.s.id)}" data-marker-base="${markerBase}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="${marker}" />`,
      );
    }
  }

  const nodesSvg = layoutNodes.map(({ s, x, y, r }) => {
    const isSelected = s.id === selectedId;
    const aria = `${s.title}: ${s.weightedPct}%, решено ${s.solved} из ${s.total} (${TIER_LABEL[s.skillTier]})`;
    const circ = Math.round(2 * Math.PI * (r - 1) * 10) / 10;
    const dashOffset = Math.round(circ * (1 - s.weightedPct / 100) * 10) / 10;
    const coreR = Math.max(4, Math.round(r * 0.42));
    const cls = `sm-node sm-mnode sm-cl-${escapeXml(s.cluster)} sm-tier-${s.skillTier}${isSelected ? ' is-selected' : ''}`;

    return (
      `<g class="${cls}" data-sm-node="${escapeXml(s.id)}" data-sm-cluster="${escapeXml(s.cluster)}" data-sm-prereqs="${escapeXml(s.prereqs.join(','))}" data-sm-unlocks="${escapeXml(s.unlocks.join(','))}" data-x="${x}" data-y="${y}" data-r="${r}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-pressed="${isSelected ? 'true' : 'false'}" aria-label="${escapeXml(aria)}">` +
        `<title>${escapeXml(aria)}</title>` +
        `<circle class="sm-hit" cx="0" cy="0" r="${r + 12}" fill="transparent" />` +
        `<circle class="sm-orb-halo" cx="0" cy="0" r="${r + 7}" />` +
        `<circle class="sm-orb-bg" cx="0" cy="0" r="${r}" />` +
        `<circle class="sm-orb-prog" cx="0" cy="0" r="${r - 1}" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)" />` +
        `<circle class="sm-orb-core" cx="0" cy="0" r="${coreR}" />` +
        `<text class="sm-mnode-title" x="0" y="${r + 18}" text-anchor="middle">${escapeXml(s.shortTitle)}</text>` +
        `<text class="sm-mnode-meta" x="0" y="${r + 33}" text-anchor="middle">${s.weightedPct}% · ${s.solved}/${s.total}</text>` +
      `</g>`
    );
  });

  return (
    `<svg class="sm-svg sm-svg-micro" viewBox="0 0 ${width} ${height}" role="img" aria-label="Карта из ${stats.length} микронавыков по ${SKILL_CLUSTERS.length} кластерам">` +
    `<defs>` +
    `<marker id="sm-mg-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-muted" /></marker>` +
    `<marker id="sm-mg-arrow-active" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-accent" /></marker>` +
    `<marker id="sm-mg-arrow-done" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-done" /></marker>` +
    `<marker id="sm-mg-arrow-hi" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="sm-arrow-hi" /></marker>` +
    `</defs>` +
    `<g class="sm-world" data-sm-world transform="translate(0 0) scale(1)">` +
    `<g class="sm-cluster-clouds">${clusterCloudsSvg}</g>` +
    `<g class="sm-edges">${edgesSvg.join('')}</g>` +
    `<g class="sm-nodes">${nodesSvg.join('')}</g>` +
    `</g>` +
    `</svg>`
  );
}
