import { NUMPY_100_A } from './numpy-100-a';
import { NUMPY_100_B } from './numpy-100-b';
import { PANDAS_100_A } from './pandas-100-a';
import { PANDAS_100_B } from './pandas-100-b';
import type { DrillTask, DrillTrackId, DrillTrackMeta } from './types';

export type {
  DrillChapter,
  DrillDifficulty,
  DrillSampleCase,
  DrillTask,
  DrillTrackId,
  DrillTrackMeta,
} from './types';

export const NUMPY_100_TRACK: DrillTrackMeta = {
  id: 'numpy-100',
  title: 'NumPy 100',
  shortTitle: 'NumPy 100',
  badge: '100 задач · массивы',
  subtitle: 'Сто задач на создание массивов, срезы, маски, broadcasting и матричные приёмы.',
  packages: ['numpy'],
  chapters: [
    { id: 'np-ch1', num: 1, title: 'Создание массивов', range: [1, 10] },
    { id: 'np-ch2', num: 2, title: 'Индексация, срезы и типы', range: [11, 20] },
    { id: 'np-ch3', num: 3, title: 'Маски и нормировка', range: [21, 30] },
    { id: 'np-ch4', num: 4, title: 'Формы и склейка', range: [31, 40] },
    { id: 'np-ch5', num: 5, title: 'Оси и broadcasting', range: [41, 50] },
    { id: 'np-ch6', num: 6, title: 'Сортировка, поиск и уникальные', range: [51, 60] },
    { id: 'np-ch7', num: 7, title: 'Пропуски, NaN и inf', range: [61, 70] },
    { id: 'np-ch8', num: 8, title: 'Скользящие окна и пулинг', range: [71, 80] },
    { id: 'np-ch9', num: 9, title: 'Линейная алгебра и einsum', range: [81, 90] },
    { id: 'np-ch10', num: 10, title: 'Численная устойчивость и ML', range: [91, 100] },
  ],
  tasks: [...NUMPY_100_A, ...NUMPY_100_B],
};

export const PANDAS_100_TRACK: DrillTrackMeta = {
  id: 'pandas-100',
  title: 'Pandas 100',
  shortTitle: 'Pandas 100',
  badge: '100 задач · таблицы',
  subtitle: 'Сто задач на DataFrame и Series: фильтрация, пропуски, groupby, merge, окна и даты.',
  packages: ['numpy', 'pandas'],
  chapters: [
    { id: 'pd-ch1', num: 1, title: 'Series и DataFrame: основы', range: [1, 10] },
    { id: 'pd-ch2', num: 2, title: 'Отбор строк и столбцов', range: [11, 20] },
    { id: 'pd-ch3', num: 3, title: 'Пропуски и типы данных', range: [21, 30] },
    { id: 'pd-ch4', num: 4, title: 'Новые столбцы и строки', range: [31, 40] },
    { id: 'pd-ch5', num: 5, title: 'Группировки и агрегации', range: [41, 50] },
    { id: 'pd-ch6', num: 6, title: 'Трансформации и ранги', range: [51, 60] },
    { id: 'pd-ch7', num: 7, title: 'Merge, concat и сводные', range: [61, 70] },
    { id: 'pd-ch8', num: 8, title: 'Даты, resample и окна', range: [71, 80] },
    { id: 'pd-ch9', num: 9, title: 'Чистка, когорты и сессии', range: [81, 90] },
    { id: 'pd-ch10', num: 10, title: 'ML-пайплайны без утечек', range: [91, 100] },
  ],
  tasks: [...PANDAS_100_A, ...PANDAS_100_B],
};

export const DRILL_TRACKS: DrillTrackMeta[] = [NUMPY_100_TRACK, PANDAS_100_TRACK];

export const DRILL_TRACK_MAP: Record<DrillTrackId, DrillTrackMeta> = {
  'numpy-100': NUMPY_100_TRACK,
  'pandas-100': PANDAS_100_TRACK,
};

export const ALL_DRILL_TASKS: DrillTask[] = [...NUMPY_100_TRACK.tasks, ...PANDAS_100_TRACK.tasks];

export function getDrillTrack(id: string | undefined): DrillTrackMeta | undefined {
  if (id === 'numpy-100' || id === 'pandas-100') {
    return DRILL_TRACK_MAP[id];
  }
  return undefined;
}

export function countDrillSolved(
  tasksProgress: Record<string, { solved?: boolean } | undefined> | undefined,
  trackId: DrillTrackId,
): { solved: number; total: number; nextNum: number } {
  const track = DRILL_TRACK_MAP[trackId];
  const total = track.tasks.length;
  let solved = 0;
  let nextNum = total;
  let foundFirstUnsolved = false;

  for (const task of track.tasks) {
    if (tasksProgress?.[task.id]?.solved) {
      solved += 1;
    } else if (!foundFirstUnsolved) {
      nextNum = task.num;
      foundFirstUnsolved = true;
    }
  }

  return { solved, total, nextNum: solved >= total ? total : nextNum };
}
