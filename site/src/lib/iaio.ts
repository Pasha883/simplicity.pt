// Демонстрационные данные входят в сборку. Внешние файлы участников не читаются.
import participants from '../data/iaio-quals/participants.json';
import results from '../data/iaio-quals/results.json';

export type TourId = 'ml1' | 'ml2_1' | 'ml2_2' | 'math1_1' | 'math1_2' | 'math2_1' | 'math2_2';
export type TourStatus = 'upcoming' | 'preliminary' | 'final';

export interface ParticipantRecord {
  id: string;
  name: string;
}

export interface TourMeta {
  id: TourId;
  day: 1 | 2 | 3 | 4;
  category: 'ml' | 'math';
  label: string;
  title: string;
  status: TourStatus;
  maxScore?: number;
  baselineRaw?: number;
  bestRaw?: number;
  previousBestRaw?: number;
  url?: string;
}

export interface TourScore {
  submitted: boolean;
  status?: 'ok' | 'not_submitted' | 'absent' | 'zeroed';
  zeroed?: boolean;
  prevRaw?: number | null;
  prevNrm?: number | null;
  raw: number | null;
  nrm: number | null;
  /** Точное значение без округления для сортировки внутри колонки тура */
  exact?: number;
}

type RawTourValue = TourScore | number | null | undefined;

interface ParticipantsFileData {
  competition: string;
  note?: string;
  participants: ParticipantRecord[];
}

interface ResultsFileData {
  updatedAt: string;
  interviewMaxScore?: number;
  previousUpdatedAt?: string;
  stageStatus: TourStatus;
  tours: TourMeta[];
  entries: Array<
    {
      id: string;
      pdfOrder?: number;
      officialMlTotal?: number;
      officialMathDay1?: number;
      officialMathDay2?: number;
      officialBeforeInterview?: number;
      interviewScore?: number;
      officialTotal?: number;
      previousTotal?: number;
    } & Partial<Record<TourId, RawTourValue>>
  >;
}

export interface LeaderboardRow {
  rank: number | null;
  id: string;
  pdfOrder?: number;
  name: string | null;
  hasAnySubmission: boolean;
  hasZeroedMl?: boolean;
  zeroedTours?: TourId[];
  scores: Record<TourId, TourScore | null>;
  dayTotals: {
    day1: number | null;
    day2: number | null;
    day3: number | null;
    day4: number | null;
  };
  mlTotal: number;
  mathTotal: number;
  beforeInterview?: number;
  interviewScore?: number;
  total: number;
  previousTotal?: number;
  mlRawTiebreak: number;
}

export interface IaioLeaderboardData {
  competition: string;
  previousUpdatedAt?: string;
  updatedAt: string;
  stageStatus: TourStatus;
  tours: TourMeta[];
  rows: LeaderboardRow[];
  activeCount: number;
  unsubmittedCount: number;
  completedToursCount: number;
  maxPossibleNow: number;
  leaderScore: number;
  top4Cutoff: number;
  top10Cutoff: number;
}

const TOUR_IDS: TourId[] = ['ml1', 'ml2_1', 'ml2_2', 'math1_1', 'math1_2', 'math2_1', 'math2_2'];

function normalizeScore(val: RawTourValue): TourScore | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    return { submitted: true, status: 'ok', raw: null, nrm: val };
  }
  const zeroed = Boolean(val.zeroed || val.status === 'zeroed');
  return {
    submitted: Boolean(val.submitted || zeroed),
    status: zeroed ? 'zeroed' : (val.status ?? (val.submitted ? 'ok' : 'not_submitted')),
    ...(zeroed ? { zeroed: true } : {}),
    ...(val.prevRaw !== undefined ? { prevRaw: val.prevRaw } : {}),
    ...(val.prevNrm !== undefined ? { prevNrm: val.prevNrm } : {}),
    raw: val.raw ?? null,
    nrm: val.nrm ?? null,
  };
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

function sumDay(scores: Array<TourScore | null>, activeTourIds: Set<TourId>, ids: TourId[]): number | null {
  const anyActive = ids.some((id) => activeTourIds.has(id));
  if (!anyActive) return null;
  let sum = 0;
  let hasSub = false;
  for (const s of scores) {
    if (s && s.submitted && s.nrm !== null) {
      sum += s.nrm;
      hasSub = true;
    }
  }
  return hasSub ? round2(sum) : 0;
}

function ruSortKey(name: string | null, id: string): string {
  if (!name) return `яяя_${id}`;
  const parts = name.trim().split(/\s+/);
  const swapped = parts.length === 2 ? `${parts[1]} ${parts[0]}` : name;
  return swapped.toLowerCase().replace(/ё/g, 'е');
}

/**
 * Линейная нормировка ML-тура: бейзлайн = 0, лучший скор = 100, хуже бейзлайна = 0.
 * Автоматически учитывает направление метрики (выше лучше, как AUC/F1, или ниже лучше, как RMSE/LogLoss).
 */
export function computeMlNormalized(raw: number, baseline: number, best: number, maxScore = 100): number {
  if (best === baseline) return 0;
  const ratio = (raw - baseline) / (best - baseline);
  if (ratio <= 0) return 0;
  return round2(Math.min(maxScore, ratio * maxScore));
}

export function getIaioLeaderboard(): IaioLeaderboardData {
  const pData: ParticipantsFileData = participants;
  const rData = results as ResultsFileData;
  const pMap = new Map<string, ParticipantRecord>();
  for (const p of pData.participants) pMap.set(p.id, p);

  const tourMap = new Map<TourId, TourMeta>();
  for (const t of rData.tours) tourMap.set(t.id, t);

  // Если для ML-тура не указан bestRaw явно, находим лучший RAW среди посылок с учётом направления относительно baselineRaw
  const inferredBest = new Map<TourId, number>();
  for (const t of rData.tours) {
    if (t.category !== 'ml') continue;
    if (t.bestRaw !== undefined) {
      inferredBest.set(t.id, t.bestRaw);
      continue;
    }
    const raws = rData.entries
      .map((e) => normalizeScore(e[t.id])?.raw)
      .filter((v): v is number => v !== null && v !== undefined);
    if (raws.length > 0) {
      inferredBest.set(t.id, Math.max(...raws));
    }
  }

  const activeTours = new Set<TourId>(
    rData.tours.filter((t) => t.status !== 'upcoming').map((t) => t.id),
  );

  const rows: LeaderboardRow[] = rData.entries.map((entry) => {
    const p = pMap.get(entry.id) ?? {
      id: entry.id,
      name: null,
    };

    const scores = {} as Record<TourId, TourScore | null>;
    const zeroedTours: TourId[] = [];
    let mlTotal = 0;
    let mathTotal = 0;
    let hasAnySubmission = false;
    let mlRawTiebreak = -1;

    for (const tid of TOUR_IDS) {
      const sc = normalizeScore(entry[tid]);
      const tMeta = tourMap.get(tid);
      if (
        sc?.submitted &&
        !sc.zeroed &&
        sc.nrm === null &&
        sc.raw !== null &&
        tMeta?.category === 'ml' &&
        tMeta.baselineRaw !== undefined
      ) {
        const best = inferredBest.get(tid);
        if (best !== undefined) {
          sc.nrm = computeMlNormalized(sc.raw, tMeta.baselineRaw, best, tMeta.maxScore ?? 100);
        }
      }
      if (sc?.zeroed && tid.startsWith('ml')) {
        zeroedTours.push(tid);
      }
      scores[tid] = sc;
      if (sc?.submitted) {
        hasAnySubmission = true;
        const pts = sc.zeroed ? 0 : (sc.nrm ?? 0);
        sc.exact = sc.zeroed ? -500 : pts;
        if (tid.startsWith('ml')) {
          mlTotal += pts;
          if (!sc.zeroed && sc.raw !== null) {
            const base = tMeta?.baselineRaw;
            const best = inferredBest.get(tid);
            const signedRatio =
              base !== undefined && best !== undefined && best !== base
                ? (sc.raw - base) / (best - base)
                : sc.raw;
            mlRawTiebreak = (mlRawTiebreak === -1 ? 0 : mlRawTiebreak) + signedRatio;
            if (base !== undefined && best !== undefined && best !== base) {
              sc.exact = signedRatio * (tMeta?.maxScore ?? 100);
            }
          }
        } else {
          mathTotal += pts;
        }
      }
    }

    mlTotal = entry.officialMlTotal !== undefined ? round2(entry.officialMlTotal) : round2(mlTotal);
    const d3Official = entry.officialMathDay1 !== undefined ? round2(entry.officialMathDay1) : null;
    const d4Official = entry.officialMathDay2 !== undefined ? round2(entry.officialMathDay2) : null;
    mathTotal =
      d3Official !== null && d4Official !== null
        // Суммируем как в протоколе, округляем только для показа.
        ? round2(entry.officialMathDay1! + entry.officialMathDay2!)
        : round2(mathTotal);
    // В протоколе суммы округлены независимо от баллов за отдельные задания.
    const beforeInterview = entry.officialBeforeInterview ?? round2(mlTotal + mathTotal);
    const total = round2(entry.officialTotal ?? (beforeInterview + (entry.interviewScore ?? 0)));
    const hasZeroedMl = zeroedTours.length > 0;
    if (hasZeroedMl || total > 0) hasAnySubmission = true;

    return {
      rank: null,
      id: p.id,
      ...(entry.pdfOrder !== undefined ? { pdfOrder: entry.pdfOrder } : {}),
      name: p.name,
      hasAnySubmission,
      ...(hasZeroedMl ? { hasZeroedMl: true, zeroedTours } : {}),
      scores,
      dayTotals: {
        day1: sumDay([scores.ml1], activeTours, ['ml1']),
        day2: sumDay([scores.ml2_1, scores.ml2_2], activeTours, ['ml2_1', 'ml2_2']),
        day3:
          d3Official !== null
            ? d3Official
            : sumDay([scores.math1_1, scores.math1_2], activeTours, ['math1_1', 'math1_2']),
        day4:
          d4Official !== null
            ? d4Official
            : sumDay([scores.math2_1, scores.math2_2], activeTours, ['math2_1', 'math2_2']),
      },
      mlTotal,
      mathTotal,
      beforeInterview,
      interviewScore: entry.interviewScore,
      total,
      previousTotal: entry.previousTotal,
      mlRawTiebreak,
    };
  });

  // Сортировка: сперва сдавшие хотя бы 1 задачу, по убыванию Итого, далее порядок из PDF / RAW привата / алфавит
  rows.sort((a, b) => {
    if (rData.stageStatus === 'final' && a.pdfOrder !== undefined && b.pdfOrder !== undefined) {
      return a.pdfOrder - b.pdfOrder;
    }
    if (a.hasAnySubmission !== b.hasAnySubmission) return a.hasAnySubmission ? -1 : 1;
    if (b.total !== a.total) return b.total - a.total;
    if (a.pdfOrder !== undefined && b.pdfOrder !== undefined && a.pdfOrder !== b.pdfOrder) {
      return a.pdfOrder - b.pdfOrder;
    }
    if (b.mlRawTiebreak !== a.mlRawTiebreak) return b.mlRawTiebreak - a.mlRawTiebreak;
    return ruSortKey(a.name, a.id).localeCompare(ruSortKey(b.name, b.id), 'ru');
  });

  let activeCount = 0;
  rows.forEach((row) => {
    if (row.hasAnySubmission) {
      activeCount += 1;
      row.rank = activeCount;
    } else {
      row.rank = null;
    }
  });

  const activeRows = rows.filter((r) => r.hasAnySubmission);
  const completedTours = rData.tours.filter((t) => t.status !== 'upcoming');
  const maxPossibleNow = completedTours.reduce((acc, t) => acc + (t.maxScore ?? 100), rData.interviewMaxScore ?? 0);

  return {
    competition: pData.competition,
    updatedAt: rData.updatedAt,
    previousUpdatedAt: rData.previousUpdatedAt,
    stageStatus: rData.stageStatus,
    tours: rData.tours,
    rows,
    activeCount,
    unsubmittedCount: rows.length - activeCount,
    completedToursCount: completedTours.length,
    maxPossibleNow: maxPossibleNow || 100,
    leaderScore: activeRows[0]?.total ?? 0,
    top4Cutoff: activeRows[3]?.total ?? 0,
    top10Cutoff: activeRows[9]?.total ?? 0,
  };
}

export function fmtScore(n: number | null | undefined, digits = 2): string {
  if (n === null || n === undefined) return '—';
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(digits).replace('.', ',');
}

export function fmtRaw(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  return n.toFixed(4).replace('.', ',');
}
