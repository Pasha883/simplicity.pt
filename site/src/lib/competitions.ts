import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { CONTENT_DIR } from './content';
import { renderMarkdown, type TocItem } from './markdown';
import { listAllSiteUsers, resolveUserAvatarUrl, type UserRecord } from './user-auth';

export type CompetitionStatus = 'active' | 'upcoming' | 'finished';
export type MetricDirection = 'max' | 'min';
export type CompetitionPlatform = 'kaggle' | 'sml';

export interface CompetitionPlatformInfo {
  label: string;
  url: string;
  apiSlug?: string;
  leaderboardApi?: string;
  note?: string;
}

export interface CompetitionMeta {
  slug: string;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  status: CompetitionStatus;
  startsAt: string;
  endsAt: string;
  taskType: string;
  difficulty: 'base' | 'mid' | 'olymp';
  difficultyLabel: string;
  metric: {
    name: string;
    direction: MetricDirection;
    formulaLatex?: string;
    publicSplitPct: number;
    decimals: number;
    description: string;
  };
  platforms: {
    kaggle?: CompetitionPlatformInfo;
    sml?: CompetitionPlatformInfo;
  };
  dataset: {
    rowsTrain: string;
    rowsTest: string;
    featuresCount: string;
    targetName: string;
    files: Array<{ name: string; size: string; note: string }>;
    features: Array<{ name: string; type: string; desc: string }>;
  };
  rewards: string[];
  rules: string[];
  baseline: {
    score: number;
    title: string;
    summary: string;
    code: string;
  };
  breakdown?: {
    summary: string;
    keyTricks: string[];
    winnerNotes?: string;
  };
}

export interface CompetitionView extends CompetitionMeta {
  effectiveStatus: CompetitionStatus;
  progressPct: number;
  remainingText: string;
}

export interface RawLeaderboardEntry {
  id: string;
  displayName: string;
  platform: CompetitionPlatform;
  kaggleUsername?: string;
  smlUsername?: string;
  smlPlatformUserId?: string;
  dedupKey?: string;
  score: number;
  submissions: number;
  updatedAt: string;
  isBaseline?: boolean;
}

export interface LeaderboardSnapshot {
  date: string;
  topScore: number;
  participants: number;
}

export interface CompetitionLeaderboardFile {
  slug: string;
  updatedAt: string;
  history: LeaderboardSnapshot[];
  entries: RawLeaderboardEntry[];
}

export interface UnifiedLeaderboardRow {
  key: string;
  rank: number | null;
  isBaseline: boolean;
  displayName: string;
  siteUsername?: string;
  sitePublic?: boolean;
  avatarUrl?: string;
  isCurrentUser: boolean;
  sources: CompetitionPlatform[];
  bestScore: number;
  bestPlatform: CompetitionPlatform;
  kaggleScore?: number;
  kaggleUsername?: string;
  smlScore?: number;
  smlUsername?: string;
  submissions: number;
  updatedAt: string;
  beatsBaseline: boolean;
}

export interface HistogramBin {
  from: number;
  to: number;
  count: number;
  hasBaseline: boolean;
}

export interface CompetitionAnalytics {
  totalUnique: number;
  totalSubmissions: number;
  kaggleOnlyCount: number;
  smlOnlyCount: number;
  bothPlatformsCount: number;
  topScore: number | null;
  beatsBaselineCount: number;
  histogram: HistogramBin[];
  history: LeaderboardSnapshot[];
}

export interface VsoshGymEvent {
  id: string;
  shortLabel: string;
  date: string;
  dateLabel: string;
  title: string;
  author: string;
  metric?: string;
  participants: number;
  submissions?: number;
  summary: string;
  url: string;
}

export interface VsoshGymData {
  title: string;
  subtitle: string;
  philosophy: string;
  collectionUrl?: string;
  partnerUrl?: string;
  currentRound: {
    id: string;
    slug: string;
    title: string;
    author: string;
    metric?: string;
    startsAt: string;
    endsAt: string;
    participants: number;
    summary: string;
    actionLabel: string;
    actionUrl: string;
  } | null;
  pastEvents: VsoshGymEvent[];
}

export const COMPETITIONS_CONTENT_DIR = path.join(CONTENT_DIR, 'competitions');
const COMPETITIONS_FALLBACK_DIR = path.resolve('src/data/competitions');

const jsonCache = new Map<string, { mtimeMs: number; data: unknown }>();

function resolveDataFile(relPath: string): string | null {
  const inContent = path.join(COMPETITIONS_CONTENT_DIR, relPath);
  if (fs.existsSync(inContent)) return inContent;
  const inFallback = path.join(COMPETITIONS_FALLBACK_DIR, relPath);
  if (fs.existsSync(inFallback)) return inFallback;
  return null;
}

function readCachedJson<T>(relPath: string, fallback: T): T {
  const filePath = resolveDataFile(relPath);
  if (!filePath) return fallback;
  try {
    const stat = fs.statSync(filePath);
    const cached = jsonCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return cached.data as T;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
    jsonCache.set(filePath, { mtimeMs: stat.mtimeMs, data: parsed });
    return parsed;
  } catch {
    return fallback;
  }
}

export function formatTimeRemaining(startsAt: string, endsAt: string, nowMs = Date.now()): {
  state: CompetitionStatus;
  pct: number;
  text: string;
} {
  const s = Date.parse(startsAt);
  const e = Date.parse(endsAt);
  if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) {
    return { state: 'active', pct: 0, text: 'по расписанию' };
  }
  if (nowMs < s) {
    const diffH = Math.max(1, Math.ceil((s - nowMs) / 3600_000));
    const d = Math.floor(diffH / 24);
    const h = diffH % 24;
    return {
      state: 'upcoming',
      pct: 0,
      text: d > 0 ? `старт через ${d} дн. ${h} ч.` : `старт через ${h} ч.`,
    };
  }
  if (nowMs >= e) {
    return { state: 'finished', pct: 100, text: 'завершено' };
  }
  const pct = Math.max(1, Math.min(99, Math.round(((nowMs - s) / (e - s)) * 100)));
  const remH = Math.max(1, Math.floor((e - nowMs) / 3600_000));
  const d = Math.floor(remH / 24);
  const h = remH % 24;
  return {
    state: 'active',
    pct,
    text: d > 0 ? `осталось ${d} дн. ${h} ч.` : `осталось ${Math.max(1, h)} ч.`,
  };
}

export function getCompetitions(): CompetitionView[] {
  const raw = readCachedJson<CompetitionMeta[]>('competitions.json', []);
  const now = Date.now();
  return raw
    .map((c) => {
      const tr = formatTimeRemaining(c.startsAt, c.endsAt, now);
      const effectiveStatus: CompetitionStatus = c.status === 'finished' ? 'finished' : tr.state;
      return {
        ...c,
        effectiveStatus,
        progressPct: effectiveStatus === 'finished' ? 100 : tr.pct,
        remainingText: effectiveStatus === 'finished' ? 'завершено' : tr.text,
      };
    })
    .sort((a, b) => {
      const order: Record<CompetitionStatus, number> = { active: 0, upcoming: 1, finished: 2 };
      if (order[a.effectiveStatus] !== order[b.effectiveStatus]) {
        return order[a.effectiveStatus] - order[b.effectiveStatus];
      }
      return b.startsAt.localeCompare(a.startsAt);
    });
}

export function getCompetitionBySlug(slug: string): CompetitionView | null {
  return getCompetitions().find((c) => c.slug === slug) ?? null;
}

export function getVsoshGymData(): VsoshGymData {
  return readCachedJson<VsoshGymData>('vsosh-gym.json', {
    title: 'ВсОШ AI Gym',
    subtitle: 'Тренировочная серия без лидерборда.',
    philosophy: '',
    currentRound: null,
    pastEvents: [],
  });
}

export function isBetterScore(a: number, b: number, direction: MetricDirection): boolean {
  return direction === 'max' ? a > b : a < b;
}

export function formatMetricScore(val: number | null | undefined, decimals = 4): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return val.toFixed(decimals);
}

export function getCompetitionLeaderboard(
  comp: CompetitionMeta,
  currentUserId?: string | null,
): {
  updatedAt: string;
  rows: UnifiedLeaderboardRow[];
  analytics: CompetitionAnalytics;
} {
  const safeSlug = comp.slug.replace(/[^a-z0-9_-]/gi, '');
  const file = readCachedJson<CompetitionLeaderboardFile>(`leaderboards/${safeSlug}.json`, {
    slug: safeSlug,
    updatedAt: comp.startsAt,
    history: [],
    entries: [],
  });

  const users = listAllSiteUsers();
  const bySmlId = new Map<string, UserRecord>();
  const bySmlHandle = new Map<string, UserRecord>();
  const byKaggleHandle = new Map<string, UserRecord>();
  for (const u of users) {
    if (u.sml?.platformUserId) bySmlId.set(u.sml.platformUserId, u);
    if (u.sml?.username) bySmlHandle.set(u.sml.username.trim().toLowerCase(), u);
    if (u.kaggle?.username) byKaggleHandle.set(u.kaggle.username.trim().toLowerCase(), u);
  }

  const direction = comp.metric.direction;
  const baselineScore = comp.baseline?.score;
  const merged = new Map<string, UnifiedLeaderboardRow>();

  for (const entry of file.entries) {
    if (!Number.isFinite(entry.score)) continue;
    let matchedUser: UserRecord | undefined;
    if (!entry.isBaseline) {
      if (entry.platform === 'sml') {
        if (entry.smlPlatformUserId) matchedUser = bySmlId.get(entry.smlPlatformUserId);
        if (!matchedUser && entry.smlUsername) matchedUser = bySmlHandle.get(entry.smlUsername.trim().toLowerCase());
      } else if (entry.platform === 'kaggle' && entry.kaggleUsername) {
        matchedUser = byKaggleHandle.get(entry.kaggleUsername.trim().toLowerCase());
      }
    }

    const rowKey = entry.isBaseline
      ? `baseline:${entry.id}`
      : matchedUser
        ? `user:${matchedUser.id}`
        : entry.dedupKey
          ? `dedup:${entry.dedupKey}`
          : entry.platform === 'kaggle' && entry.kaggleUsername
            ? `kgl:${entry.kaggleUsername.trim().toLowerCase()}`
            : entry.platform === 'sml' && entry.smlUsername
              ? `sml:${entry.smlUsername.trim().toLowerCase()}`
              : `raw:${entry.id}`;

    const beatsBase =
      typeof baselineScore === 'number' && !entry.isBaseline
        ? isBetterScore(entry.score, baselineScore, direction)
        : false;

    const prev = merged.get(rowKey);
    if (!prev) {
      merged.set(rowKey, {
        key: rowKey,
        rank: null,
        isBaseline: Boolean(entry.isBaseline),
        displayName: matchedUser ? matchedUser.displayName : entry.displayName,
        siteUsername: matchedUser?.username,
        sitePublic: Boolean(matchedUser?.publicProfile),
        avatarUrl: resolveUserAvatarUrl(matchedUser),
        isCurrentUser: Boolean(currentUserId && matchedUser?.id === currentUserId),
        sources: [entry.platform],
        bestScore: entry.score,
        bestPlatform: entry.platform,
        ...(entry.platform === 'kaggle'
          ? { kaggleScore: entry.score, kaggleUsername: entry.kaggleUsername }
          : { smlScore: entry.score, smlUsername: entry.smlUsername }),
        submissions: Math.max(0, entry.submissions || 0),
        updatedAt: entry.updatedAt || file.updatedAt,
        beatsBaseline: beatsBase,
      });
      continue;
    }

    if (!prev.sources.includes(entry.platform)) {
      prev.sources.push(entry.platform);
    }
    if (entry.platform === 'kaggle') {
      if (prev.kaggleScore === undefined || isBetterScore(entry.score, prev.kaggleScore, direction)) {
        prev.kaggleScore = entry.score;
      }
      prev.kaggleUsername = prev.kaggleUsername ?? entry.kaggleUsername;
    } else {
      if (prev.smlScore === undefined || isBetterScore(entry.score, prev.smlScore, direction)) {
        prev.smlScore = entry.score;
      }
      prev.smlUsername = prev.smlUsername ?? entry.smlUsername;
    }

    if (isBetterScore(entry.score, prev.bestScore, direction)) {
      prev.bestScore = entry.score;
      prev.bestPlatform = entry.platform;
    }
    prev.submissions += Math.max(0, entry.submissions || 0);
    if (entry.updatedAt && entry.updatedAt > prev.updatedAt) {
      prev.updatedAt = entry.updatedAt;
    }
    prev.beatsBaseline =
      typeof baselineScore === 'number' && !prev.isBaseline
        ? isBetterScore(prev.bestScore, baselineScore, direction)
        : false;
  }

  const rows = [...merged.values()].sort((a, b) => {
    if (a.bestScore !== b.bestScore) {
      return direction === 'max' ? b.bestScore - a.bestScore : a.bestScore - b.bestScore;
    }
    if (a.isBaseline !== b.isBaseline) return a.isBaseline ? 1 : -1;
    if (a.updatedAt !== b.updatedAt) return a.updatedAt.localeCompare(b.updatedAt);
    return a.submissions - b.submissions;
  });

  let rank = 0;
  let kaggleOnlyCount = 0;
  let smlOnlyCount = 0;
  let bothPlatformsCount = 0;
  let totalSubmissions = 0;
  let beatsBaselineCount = 0;
  const humanScores: number[] = [];

  for (const r of rows) {
    if (r.isBaseline) {
      r.rank = null;
      continue;
    }
    rank += 1;
    r.rank = rank;
    humanScores.push(r.bestScore);
    totalSubmissions += r.submissions;
    if (r.beatsBaseline) beatsBaselineCount += 1;
    const hasK = r.sources.includes('kaggle');
    const hasS = r.sources.includes('sml');
    if (hasK && hasS) bothPlatformsCount += 1;
    else if (hasK) kaggleOnlyCount += 1;
    else if (hasS) smlOnlyCount += 1;
  }

  const topScore = humanScores.length > 0
    ? (direction === 'max' ? Math.max(...humanScores) : Math.min(...humanScores))
    : null;

  const histogram: HistogramBin[] = [];
  if (humanScores.length > 0) {
    const minVal = Math.min(...humanScores);
    const maxVal = Math.max(...humanScores);
    const span = Math.max(maxVal - minVal, 1e-6);
    const binsCount = Math.min(8, Math.max(4, humanScores.length));
    const step = span / binsCount;
    for (let i = 0; i < binsCount; i++) {
      const from = minVal + i * step;
      const to = i === binsCount - 1 ? maxVal : minVal + (i + 1) * step;
      const hasBaseline =
        typeof baselineScore === 'number' &&
        baselineScore >= from - 1e-9 &&
        (i === binsCount - 1 ? baselineScore <= to + 1e-9 : baselineScore < to);
      histogram.push({ from, to, count: 0, hasBaseline });
    }
    for (const sc of humanScores) {
      const idx = Math.min(binsCount - 1, Math.max(0, Math.floor(((sc - minVal) / span) * binsCount)));
      histogram[idx].count += 1;
    }
  }

  return {
    updatedAt: file.updatedAt,
    rows,
    analytics: {
      totalUnique: rank,
      totalSubmissions,
      kaggleOnlyCount,
      smlOnlyCount,
      bothPlatformsCount,
      topScore,
      beatsBaselineCount,
      histogram,
      history: file.history ?? [],
    },
  };
}

export function renderCompetitionFormula(latex?: string): string {
  if (!latex) return '';
  try {
    return katex.renderToString(latex, { displayMode: true, throwOnError: false });
  } catch {
    return '';
  }
}

export function buildProgressChartSvg(
  slug: string,
  history: LeaderboardSnapshot[],
  baselineScore: number | undefined,
  direction: MetricDirection,
  decimals: number,
): string {
  if (history.length < 2) {
    return '';
  }
  const uid = slug.replace(/[^a-z0-9]/gi, '');
  const W = 560;
  const H = 220;
  const padL = 56;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const vals = history.map((h) => h.topScore);
  if (typeof baselineScore === 'number') vals.push(baselineScore);
  let yMin = Math.min(...vals);
  let yMax = Math.max(...vals);
  const yPad = Math.max((yMax - yMin) * 0.14, 1e-4);
  yMin -= yPad;
  yMax += yPad;

  const toX = (i: number) => padL + (i / (history.length - 1)) * plotW;
  const toY = (v: number) => padT + ((yMax - v) / (yMax - yMin)) * plotH;

  const pts = history.map((h, i) => ({ x: toX(i), y: toY(h.topScore), h }));
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const gridLines: string[] = [];
  for (let g = 0; g <= 3; g++) {
    const val = yMin + ((yMax - yMin) * g) / 3;
    const yy = toY(val).toFixed(1);
    gridLines.push(
      `<line x1="${padL}" y1="${yy}" x2="${W - padR}" y2="${yy}" stroke="var(--line)" stroke-opacity="0.16" stroke-dasharray="4 4"/>` +
        `<text x="${padL - 8}" y="${yy}" text-anchor="end" dominant-baseline="middle" fill="var(--muted)" font-family="var(--font-mono)" font-size="10">${val.toFixed(decimals)}</text>`,
    );
  }

  let baseSvg = '';
  if (typeof baselineScore === 'number') {
    const by = toY(baselineScore).toFixed(1);
    baseSvg =
      `<line x1="${padL}" y1="${by}" x2="${W - padR}" y2="${by}" stroke="var(--accent-2)" stroke-width="1.5" stroke-dasharray="6 4"/>` +
      `<text x="${W - padR - 4}" y="${Number(by) - 5}" text-anchor="end" fill="var(--accent-2)" font-family="var(--font-mono)" font-size="10" font-weight="700">бейзлайн ${baselineScore.toFixed(decimals)}</text>`;
  }

  const xLabels = history
    .map((h, i) => {
      if (history.length > 6 && i % 2 !== 0 && i !== history.length - 1) return '';
      const shortDate = h.date.slice(5).replace('-', '.');
      return `<text x="${toX(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)" font-size="10">${shortDate}</text>`;
    })
    .join('');

  const dots = pts
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--accent)" stroke="var(--panel)" stroke-width="1.5"><title>${p.h.date}: ${p.h.topScore.toFixed(decimals)} (${p.h.participants} уч.)</title></circle>`,
    )
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Динамика лучшего результата по дням (${direction === 'max' ? 'больше — лучше' : 'меньше — лучше'})">
    <defs>
      <linearGradient id="comp-prog-grad-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    ${gridLines.join('')}
    ${baseSvg}
    <path d="${areaPath}" fill="url(#comp-prog-grad-${uid})"/>
    <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
    ${xLabels}
  </svg>`;
}

export function buildHistogramSvg(bins: HistogramBin[], decimals: number): string {
  if (bins.length === 0) return '';
  const W = 560;
  const H = 200;
  const padL = 32;
  const padR = 16;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxC = Math.max(1, ...bins.map((b) => b.count));
  const barGap = 6;
  const barW = Math.max(18, (plotW - barGap * (bins.length - 1)) / bins.length);

  const bars = bins
    .map((b, i) => {
      const x = padL + i * (barW + barGap);
      const bh = (b.count / maxC) * plotH;
      const y = padT + plotH - bh;
      const fill = b.hasBaseline ? 'var(--accent-2)' : 'var(--accent)';
      const lbl = `${b.from.toFixed(decimals)}`;
      return (
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" fill="${fill}" fill-opacity="0.82" stroke="var(--line)" stroke-width="1.2"><title>${b.from.toFixed(decimals)}–${b.to.toFixed(decimals)}: ${b.count} уч.</title></rect>` +
        (b.count > 0
          ? `<text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(12, y - 5).toFixed(1)}" text-anchor="middle" fill="var(--fg)" font-family="var(--font-mono)" font-size="10" font-weight="700">${b.count}</text>`
          : '') +
        `<text x="${(x + barW / 2).toFixed(1)}" y="${H - 10}" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)" font-size="9">${lbl}</text>`
      );
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Распределение скоров участников">
    <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1.5"/>
    ${bars}
  </svg>`;
}

export function buildGymTimelineSvg(events: VsoshGymEvent[]): string {
  if (events.length === 0) return '';
  const W = 680;
  const H = 205;
  const padL = 24;
  const padR = 20;
  const padT = 28;
  const padB = 40;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxPart = Math.max(1, ...events.map((e) => e.participants));
  const step = plotW / events.length;
  const barW = Math.min(44, step * 0.56);

  const items = events
    .map((ev, i) => {
      const cx = padL + step * i + step / 2;
      const x = cx - barW / 2;
      const bh = Math.max(6, (ev.participants / maxPart) * plotH);
      const y = padT + plotH - bh;
      return (
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" fill="var(--accent-2)" fill-opacity="0.86" stroke="var(--line)" stroke-width="1.5"><title>${ev.shortLabel} · ${ev.title} (${ev.dateLabel}, ${ev.participants} уч., автор: ${ev.author})</title></rect>` +
        `<text x="${cx.toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="var(--fg)" font-family="var(--font-mono)" font-size="10" font-weight="700">${ev.participants} уч.</text>` +
        `<text x="${cx.toFixed(1)}" y="${H - 20}" text-anchor="middle" fill="var(--fg)" font-family="var(--font-mono)" font-size="10" font-weight="700">${ev.shortLabel}</text>` +
        `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--muted)" font-family="var(--font-mono)" font-size="9">${ev.dateLabel}</text>`
      );
    })
    .join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="График прошедших тренировок ВсОШ AI Gym по числу участников">
    <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1.5"/>
    ${items}
  </svg>`;
}

export interface CompetitionBreakdownDoc {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  metric?: string;
  taskUrl: string;
  taskLabel: string;
  minutes: number;
  html: string;
  toc: TocItem[];
}

const VALID_BREAKDOWN_ID = /^[a-z0-9][a-z0-9_-]*$/i;
const breakdownCache = new Map<string, { mtimeMs: number; doc: CompetitionBreakdownDoc }>();

export function resolveBreakdownFile(rawId: string): string | null {
  const id = String(rawId ?? '').trim();
  if (!id || !VALID_BREAKDOWN_ID.test(id)) return null;
  return resolveDataFile(`breakdowns/${id}.md`);
}

export function hasCompetitionBreakdown(rawId: string): boolean {
  return resolveBreakdownFile(rawId) !== null;
}

export async function getCompetitionBreakdown(rawId: string): Promise<CompetitionBreakdownDoc | null> {
  const id = String(rawId ?? '').trim();
  const filePath = resolveBreakdownFile(id);
  if (!filePath) return null;

  try {
    const stat = fs.statSync(filePath);
    const cached = breakdownCache.get(filePath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return cached.doc;
    }

    const md = fs.readFileSync(filePath, 'utf8');
    const { html, toc } = await renderMarkdown(md);
    const words = md.replace(/```[\s\S]*?```/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 170));

    let title = id;
    let subtitle = 'Разбор решения';
    let author = 'simplicity.pt';
    let metric: string | undefined;
    let taskUrl = '/competitions';
    let taskLabel = 'К соревнованиям';

    const comp = getCompetitionBySlug(id);
    if (comp) {
      title = comp.title;
      subtitle = comp.taskType;
      author = 'simplicity.pt';
      metric = comp.metric.name;
      taskUrl = `/competitions/${comp.slug}`;
      taskLabel = 'Страница соревнования';
    } else {
      const gym = getVsoshGymData();
      const ev = gym.pastEvents.find((e) => e.id === id);
      if (ev) {
        title = `${ev.shortLabel} · ${ev.title}`;
        subtitle = `ВсОШ AI Gym · ${ev.dateLabel}`;
        author = ev.author;
        metric = ev.metric;
        taskUrl = ev.url;
        taskLabel = 'Задача на SML';
      } else if (gym.currentRound && (gym.currentRound.id === id || gym.currentRound.slug === id)) {
        title = gym.currentRound.title;
        subtitle = 'ВсОШ AI Gym';
        author = gym.currentRound.author;
        metric = gym.currentRound.metric;
        taskUrl = gym.currentRound.actionUrl;
        taskLabel = 'Задача на SML';
      }
    }

    const doc: CompetitionBreakdownDoc = {
      id,
      title,
      subtitle,
      author,
      metric,
      taskUrl,
      taskLabel,
      minutes,
      html,
      toc,
    };
    breakdownCache.set(filePath, { mtimeMs: stat.mtimeMs, doc });
    return doc;
  } catch {
    return null;
  }
}
