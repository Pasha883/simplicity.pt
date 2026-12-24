import type { Course, LessonMeta } from './content';
import { formatPublishAt } from './content';
import type { LessonProgressEntry } from './user-auth';

export type KnowledgeNodeState = 'done' | 'active' | 'available' | 'scheduled';

interface GraphSpecNode {
  slug: string;
  col: number;
  row: number;
  prereqs: string[];
}

const ML_LAPKI_SPEC: GraphSpecNode[] = [
  { slug: '1', col: 0, row: 0, prereqs: [] },
  { slug: '2', col: 1, row: 0, prereqs: ['1'] },
  { slug: '3a', col: 2, row: 0, prereqs: ['2'] },
  { slug: '3v', col: 2, row: 1, prereqs: ['2'] },
  { slug: '3b', col: 3, row: 0, prereqs: ['3a'] },
  { slug: '4', col: 4, row: 0, prereqs: ['3b'] },
  { slug: '5', col: 5, row: 0, prereqs: ['4'] },
  { slug: 'bonus-1', col: 4, row: 1, prereqs: ['4'] },
  { slug: 'bonus-2-proizvodnaya', col: 5, row: 1, prereqs: ['bonus-1'] },
  { slug: 'bonus-3-pravila-differencirovaniya', col: 6, row: 1, prereqs: ['bonus-2-proizvodnaya'] },
  { slug: 'bonus-4-chastnye-proizvodnye', col: 7, row: 1, prereqs: ['bonus-3-pravila-differencirovaniya'] },
  { slug: '6-funkciya-poter-i-gradientnyj-spusk', col: 8, row: 0, prereqs: ['5', 'bonus-4-chastnye-proizvodnye'] },
  { slug: '7-pereobuchenie-i-regulyarizaciya', col: 9, row: 0, prereqs: ['6-funkciya-poter-i-gradientnyj-spusk'] },
  { slug: '8-logisticheskaya-regressiya', col: 10, row: 0, prereqs: ['7-pereobuchenie-i-regulyarizaciya'] },
  { slug: '9-metriki-klassifikacii', col: 11, row: 0, prereqs: ['8-logisticheskaya-regressiya'] },
  { slug: '10-derevya-reshenij', col: 10, row: 1, prereqs: ['7-pereobuchenie-i-regulyarizaciya'] },
  { slug: '11-sluchajnyj-les-i-busting', col: 11, row: 1, prereqs: ['10-derevya-reshenij'] },
  { slug: '12-nejroseti-s-nulya', col: 12, row: 0, prereqs: ['9-metriki-klassifikacii', '11-sluchajnyj-les-i-busting'] },
];

const escapeXml = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function buildLayoutNodes(course: Course): Array<{ meta: LessonMeta; col: number; row: number; prereqs: string[] }> {
  const bySlug = new Map(course.lessons.map((l) => [l.slug, l]));
  const result: Array<{ meta: LessonMeta; col: number; row: number; prereqs: string[] }> = [];
  const placed = new Set<string>();

  if (course.slug === 'ml-lapki') {
    for (const spec of ML_LAPKI_SPEC) {
      const meta = bySlug.get(spec.slug);
      if (!meta) continue;
      result.push({
        meta,
        col: spec.col,
        row: spec.row,
        prereqs: spec.prereqs.filter((p) => bySlug.has(p)),
      });
      placed.add(meta.slug);
    }
    // Любые новые/запланированные уроки цепляем дальше по основной ветке.
    const spine = result.filter(node => node.row === 0).sort((a, b) => a.col - b.col);
    let extraCol = (spine.at(-1)?.col ?? -1) + 1;
    let prevSpine = spine.at(-1)?.meta.slug;
    for (const l of course.lessons) {
      if (placed.has(l.slug)) continue;
      result.push({
        meta: l,
        col: extraCol,
        row: 0,
        prereqs: prevSpine ? [prevSpine] : [],
      });
      prevSpine = l.slug;
      extraCol += 1;
      placed.add(l.slug);
    }
    return result;
  }

  // Линейный граф для остальных курсов с переносом по 4 узла в ряд.
  const cols = 4;
  course.lessons.forEach((l, i) => {
    result.push({
      meta: l,
      col: i % cols,
      row: Math.floor(i / cols),
      prereqs: i > 0 ? [course.lessons[i - 1].slug] : [],
    });
  });
  return result;
}

export function buildKnowledgeGraphSvg(
  course: Course,
  lessonsProgress: Record<string, LessonProgressEntry>,
  opts: { isAdmin?: boolean } = {},
): string {
  const nodes = buildLayoutNodes(course);
  if (!nodes.length) return '';

  const nw = 188;
  const nh = 122;
  const gx = 30;
  const gy = 34;
  const padX = 18;
  const padY = 18;
  const stepX = nw + gx;
  const stepY = nh + gy;

  const maxCol = Math.max(...nodes.map((n) => n.col));
  const maxRow = Math.max(...nodes.map((n) => n.row));
  const width = padX * 2 + maxCol * stepX + nw;
  const height = padY * 2 + maxRow * stepY + nh;

  const posMap = new Map<
    string,
    {
      meta: LessonMeta;
      x: number;
      y: number;
      col: number;
      row: number;
      prereqs: string[];
      state: KnowledgeNodeState;
      pct: number;
    }
  >();

  // Сначала вычисляем базовый прогресс.
  for (const n of nodes) {
    const key = `${course.slug}/${n.meta.slug}`;
    const st = lessonsProgress[key];
    const pct = Math.max(0, Math.min(100, Math.round(st?.progress ?? 0)));
    const isDone = Boolean(st?.read);
    const isLocked = Boolean(n.meta.scheduled && !opts.isAdmin);
    posMap.set(n.meta.slug, {
      meta: n.meta,
      x: padX + n.col * stepX,
      y: padY + n.row * stepY,
      col: n.col,
      row: n.row,
      prereqs: n.prereqs,
      state: isLocked ? 'scheduled' : isDone ? 'done' : 'available',
      pct: isDone ? 100 : pct,
    });
  }

  // Выделяем текущие/рекомендованные узлы (в процессе или все пререквизиты пройдены).
  for (const item of posMap.values()) {
    if (item.state !== 'available') continue;
    const prereqsDone = item.prereqs.length === 0 || item.prereqs.every((p) => posMap.get(p)?.state === 'done');
    if (item.pct >= 5 || prereqsDone) {
      item.state = 'active';
    }
  }

  const edgesSvg: string[] = [];
  for (const to of posMap.values()) {
    for (const fromSlug of to.prereqs) {
      const from = posMap.get(fromSlug);
      if (!from) continue;

      let d = '';
      if (from.col === to.col && to.row > from.row) {
        // Вертикальная связь вниз (например, 4 -> bonus-1)
        const x1 = from.x + nw / 2;
        const y1 = from.y + nh;
        const x2 = to.x + nw / 2;
        const y2 = to.y - 3;
        d = `M ${x1} ${y1} L ${x2} ${y2}`;
      } else if (to.col < from.col) {
        // Переход на следующую строку (при переносе рядов)
        const x1 = from.x + nw / 2;
        const y1 = from.y + nh;
        const x2 = to.x + nw / 2;
        const y2 = to.y - 3;
        const midY = (y1 + y2) / 2;
        d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
      } else if (from.row === to.row) {
        const x1 = from.x + nw;
        const y1 = from.y + nh / 2;
        const x2 = to.x - 3;
        const y2 = to.y + nh / 2;
        d = `M ${x1} ${y1} L ${x2} ${y2}`;
      } else {
        // Диагональное ветвление (например, 2 -> 3v)
        const x1 = from.x + nw;
        const y1 = from.y + nh * 0.65;
        const x2 = to.x - 3;
        const y2 = to.y + nh / 2;
        const cx = x1 + (x2 - x1) * 0.5;
        d = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
      }

      const edgeCls =
        from.state === 'done' && to.state === 'done'
          ? 'kg-edge is-done'
          : from.state === 'done' || to.state === 'active'
            ? 'kg-edge is-ready'
            : to.state === 'scheduled'
              ? 'kg-edge is-sched'
              : 'kg-edge';
      const marker =
        edgeCls === 'kg-edge is-done'
          ? 'url(#kg-arrow-done)'
          : edgeCls === 'kg-edge is-ready'
            ? 'url(#kg-arrow-ready)'
            : 'url(#kg-arrow)';

      edgesSvg.push(`<path class="${edgeCls}" d="${d}" fill="none" marker-end="${marker}" />`);
    }
  }

  const nodesSvg: string[] = [];
  for (const item of posMap.values()) {
    const href = `/courses/${encodeURIComponent(course.slug)}/${encodeURIComponent(item.meta.slug)}`;
    const scheduled = item.state === 'scheduled';
    const shortSched = item.meta.publishAt ? formatPublishAt(item.meta.publishAt, { short: true }) : '';
    const statusText =
      item.state === 'done'
        ? '✓'
        : item.state === 'scheduled'
          ? shortSched || 'скоро'
          : item.pct >= 5
            ? `${item.pct}%`
            : item.state === 'active'
              ? 'дальше'
              : '';

    const title = item.meta.plain.startsWith(item.meta.label + '. ')
      ? item.meta.plain.slice(item.meta.label.length + 2)
      : item.meta.plain;
    const fullTip = `${item.meta.label}: ${title}` + (scheduled
      ? shortSched ? ` (выйдет ${formatPublishAt(item.meta.publishAt)})` : ' (скоро)'
      : item.pct ? ` — ${item.pct}%` : '');
    const badgeX = scheduled ? item.x + 10 : item.x + nw - 10;
    const badgeY = item.y + (scheduled ? nh - 10 : 20);

    nodesSvg.push(
      `<a href="${escapeXml(href)}" class="kg-node kg-is-${item.state}" aria-label="${escapeXml(fullTip)}">` +
        `<title>${escapeXml(fullTip)}</title>` +
        `<rect class="kg-shadow" x="${item.x + 3}" y="${item.y + 3}" width="${nw}" height="${nh}" rx="0" />` +
        `<rect class="kg-box" x="${item.x}" y="${item.y}" width="${nw}" height="${nh}" rx="0" />` +
        `<text class="kg-kicker" x="${item.x + 10}" y="${item.y + 20}">${escapeXml(item.meta.label)}</text>` +
        (statusText
          ? `<text class="kg-badge" x="${badgeX}" y="${badgeY}" text-anchor="${scheduled ? 'start' : 'end'}">${escapeXml(statusText)}</text>`
          : '') +
        `<foreignObject x="${item.x + 10}" y="${item.y + 26}" width="${nw - 20}" height="68" pointer-events="none">` +
        `<div xmlns="http://www.w3.org/1999/xhtml" class="kg-title">${escapeXml(title)}</div></foreignObject>` +
        `</a>`,
    );
  }

  return (
    `<svg class="kg-svg" width="${width}" height="${height}" data-base-w="${width}" data-base-h="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${escapeXml(`Карта уроков: ${course.title}`)}">` +
    `<defs>` +
    `<marker id="kg-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="kg-arrow-muted" /></marker>` +
    `<marker id="kg-arrow-ready" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="kg-arrow-accent" /></marker>` +
    `<marker id="kg-arrow-done" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 7 4 L 0 7 z" class="kg-arrow-done" /></marker>` +
    `</defs>` +
    edgesSvg.join('') +
    nodesSvg.join('') +
    `</svg>`
  );
}
