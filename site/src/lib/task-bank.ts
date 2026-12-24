import type { TaskProgressEntry, UserProgressData, UserRecord } from './user-auth';
import { mskDayStr } from './user-auth';
import type {
  BankTask,
  TaskDifficulty,
  TaskKind,
  TaskSourceGroup,
  TopicId,
  TopicMeta,
} from './task-bank-types';
import { TASKS_ML_BASICS } from './tasks/ml-basics';
import { TASKS_FEATURES } from './tasks/features-tasks';
import { TASKS_LINREG } from './tasks/linreg';
import { TASKS_LINALG } from './tasks/linalg';
import { TASKS_CALCULUS } from './tasks/calculus';
import { TASKS_PROB_STATS } from './tasks/prob-stats';
import { TASKS_TREES_DL } from './tasks/trees-dl';
import { TASKS_OLYMP } from './tasks/olymp';
import { TASKS_PYTHON_DA } from './tasks/python-da';

export type {
  BankTask,
  TaskDifficulty,
  TaskKind,
  TaskSourceGroup,
  TopicId,
  TopicMeta,
} from './task-bank-types';

export interface DifficultyBucket {
  solved: number;
  total: number;
}

export interface DifficultyBreakdown {
  base: DifficultyBucket;
  mid: DifficultyBucket;
  olymp: DifficultyBucket;
}

export type SkillTier = 'empty' | 'start' | 'mid' | 'strong' | 'master';

export interface DifficultySummary {
  byDiff: DifficultyBreakdown;
  weightedPoints: number;
  weightedMax: number;
  weightedPct: number;
  totalSolved: number;
  totalTasks: number;
}

export interface TopicMastery {
  topic: TopicMeta;
  lessonsDone: number;
  lessonsTotal: number;
  tasksSolved: number;
  tasksTotal: number;
  tasksAttempted: number;
  mistakesCount: number;
  byDiff: DifficultyBreakdown;
  weightedPoints: number;
  weightedMax: number;
  weightedPct: number;
  skillTier: SkillTier;
  recommendedDiff: TaskDifficulty;
  masteryPct: number;
  needsFocus: boolean;
}

export interface UserXpSummary {
  xp: number;
  level: number;
  levelProgress: number;
  nextLevelXp: number;
  levelPct: number;
  rank: string;
}

export type AchievementIcon =
  | 'flag'
  | 'bolt'
  | 'crown'
  | 'star'
  | 'sigmabox'
  | 'heart'
  | 'sigma'
  | 'link'
  | 'flame'
  | 'calendar'
  | 'tasks'
  | 'shield'
  | 'target'
  | 'trophy'
  | 'medal'
  | 'graph'
  | 'book'
  | 'chart'
  | 'code'
  | 'table'
  | 'numpy'
  | 'pandas';

export function isNumpy100TaskId(id: string): boolean {
  return /^np100-/i.test(id);
}

export function isPandas100TaskId(id: string): boolean {
  return /^pd100-/i.test(id);
}

export function isDrillTaskId(id: string): boolean {
  return /^(?:np|pd)100-/i.test(id);
}

export interface AchievementItem {
  id: string;
  title: string;
  desc: string;
  icon: AchievementIcon;
  unlocked: boolean;
  current: number;
  target: number;
}

export interface SmartTaskPick {
  task: BankTask;
  reason: 'bookmark' | 'retry' | 'weak-topic' | 'next';
  reasonLabel: string;
  topicTitle: string;
}

export interface HeatmapCell {
  iso: string;
  label: string;
  title: string;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface HeatmapWeek {
  monthLabel?: string;
  days: HeatmapCell[];
}

export const DIFFICULTY_LABEL: Record<TaskDifficulty, string> = {
  base: 'база',
  mid: 'средний',
  olymp: 'олимпиадный',
};

export const DIFFICULTY_WEIGHT: Record<TaskDifficulty, number> = {
  base: 1,
  mid: 2,
  olymp: 3,
};

export const TASK_TOPICS: TopicMeta[] = [
  {
    id: 'ml-basics',
    title: 'Основы ML и метрики',
    shortTitle: 'Основы ML',
    description: 'Зачем учить модели, переобучение, типы обучения, Precision, Recall, F1 и ROC-AUC.',
    lessonKeys: ['ml-lapki/1', 'ml-lapki/2', 'ml-lapki/7-pereobuchenie-i-regulyarizaciya', 'ml-lapki/9-metriki-klassifikacii'],
  },
  {
    id: 'features-tasks',
    title: 'Признаки и данные',
    shortTitle: 'Признаки',
    description: 'Категории, One-Hot, масштабирование, выбросы, k-NN и утечка данных.',
    lessonKeys: ['ml-lapki/3a', 'ml-lapki/3b', 'ml-lapki/3v'],
  },
  {
    id: 'linreg',
    title: 'Линейная и логистическая регрессия',
    shortTitle: 'Регрессия',
    description: 'Прямая ŷ = w·x + b, MSE/MAE/RMSE/R², L1/L2, сигмоида и LogLoss.',
    lessonKeys: ['ml-lapki/4', 'ml-lapki/6-funkciya-poter-i-gradientnyj-spusk', 'ml-lapki/7-pereobuchenie-i-regulyarizaciya', 'ml-lapki/8-logisticheskaya-regressiya'],
  },
  {
    id: 'linalg',
    title: 'Линал и матрицы',
    shortTitle: 'Линал',
    description: 'Размерности матриц, скалярное произведение, нормы, косинус и определитель.',
    lessonKeys: ['ml-lapki/5'],
  },
  {
    id: 'calculus',
    title: 'Матан и оптимизация',
    shortTitle: 'Матан',
    description: 'Пределы, производные, частные производные, chain rule и градиентный спуск.',
    lessonKeys: ['ml-lapki/bonus-1', 'ml-lapki/bonus-2-proizvodnaya', 'ml-lapki/bonus-3-pravila-differencirovaniya', 'ml-lapki/bonus-4-chastnye-proizvodnye', 'ml-lapki/6-funkciya-poter-i-gradientnyj-spusk'],
  },
  {
    id: 'prob-stats',
    title: 'Теория вероятностей и статистика',
    shortTitle: 'Вероятность',
    description: 'Комбинаторика, формула Байеса, Наивный Байес, матожидание, дисперсия и энтропия.',
    lessonKeys: [],
  },
  {
    id: 'trees-dl',
    title: 'Деревья, бустинг и нейросети',
    shortTitle: 'Деревья и DL',
    description: 'Джини, случайный лес, бустинг, ReLU/Softmax, параметры слоёв, Conv2d и Attention.',
    lessonKeys: ['ml-lapki/10-derevya-reshenij', 'ml-lapki/11-sluchajnyj-les-i-busting', 'ml-lapki/12-nejroseti-s-nulya'],
  },
  {
    id: 'olymp',
    title: 'Олимпиадные алгоритмы и логика',
    shortTitle: 'Олимпиады',
    description: 'Два указателя, префиксные суммы, бинарный поиск, ДП на сетке и задачи с отборов.',
    lessonKeys: ['razbory/kruzhok-2026-1', 'razbory/kruzhok-2026-2'],
  },
  {
    id: 'python-da',
    title: 'Анализ данных на Python, NumPy и Pandas',
    shortTitle: 'Python / АД',
    description: 'Задачи на код: списки, массивы NumPy, таблицы Pandas и подготовка данных без утечек.',
    lessonKeys: [
      'python-da/1-python-dlya-dannyh',
      'python-da/2-numpy-baza',
      'python-da/3-numpy-osy-i-matrizy',
      'python-da/4-pandas-tablicy',
      'python-da/5-pandas-chistka',
      'python-da/6-groupby-merge-pivot',
      'python-da/7-time-series-i-fe',
      'python-da/8-eda-i-ml-pipeline',
    ],
  },
];

export const TOPIC_MAP: Record<TopicId, TopicMeta> = Object.fromEntries(
  TASK_TOPICS.map((t) => [t.id, t]),
) as Record<TopicId, TopicMeta>;

export const TASK_BANK: BankTask[] = [
  ...TASKS_ML_BASICS,
  ...TASKS_FEATURES,
  ...TASKS_LINREG,
  ...TASKS_LINALG,
  ...TASKS_CALCULUS,
  ...TASKS_PROB_STATS,
  ...TASKS_TREES_DL,
  ...TASKS_OLYMP,
  ...TASKS_PYTHON_DA,
];

export const TASK_MAP: Record<string, BankTask> = Object.fromEntries(
  TASK_BANK.map((t) => [t.id, t]),
);

function dayStrToIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function emptyDifficultyBreakdown(): DifficultyBreakdown {
  return {
    base: { solved: 0, total: 0 },
    mid: { solved: 0, total: 0 },
    olymp: { solved: 0, total: 0 },
  };
}

function resolveSkillTier(weightedPct: number, weightedPoints: number): SkillTier {
  if (weightedPoints <= 0) return 'empty';
  if (weightedPct < 30) return 'start';
  if (weightedPct < 65) return 'mid';
  if (weightedPct < 90) return 'strong';
  return 'master';
}

export function computeTopicMastery(
  progress: UserProgressData | undefined,
  publishedKeys: Set<string>,
): TopicMastery[] {
  const lessons = progress?.lessons ?? {};
  const tasks = progress?.tasks ?? {};

  return TASK_TOPICS.map((topic) => {
    const openLessons = topic.lessonKeys.filter((k) => publishedKeys.has(k));
    const lessonsTotal = openLessons.length;
    const lessonsDone = openLessons.filter((k) => lessons[k]?.read).length;

    const topicTasks = TASK_BANK.filter((t) => t.topic === topic.id);
    const tasksTotal = topicTasks.length;
    const byDiff = emptyDifficultyBreakdown();
    let tasksSolved = 0;
    let tasksAttempted = 0;
    let mistakesCount = 0;
    let weightedPoints = 0;
    let weightedMax = 0;

    for (const task of topicTasks) {
      const weight = DIFFICULTY_WEIGHT[task.difficulty];
      byDiff[task.difficulty].total += 1;
      weightedMax += weight;

      const st = tasks[task.id];
      if (!st) continue;
      if (st.attempts > 0) tasksAttempted += 1;
      if (st.solved) {
        tasksSolved += 1;
        byDiff[task.difficulty].solved += 1;
        weightedPoints += weight;
      } else if (st.attempts > 0 && st.lastOk === false) {
        mistakesCount += 1;
      }
    }

    const weightedPct = weightedMax > 0 ? Math.round((weightedPoints / weightedMax) * 100) : 0;
    const skillTier = resolveSkillTier(weightedPct, weightedPoints);
    const recommendedDiff: TaskDifficulty =
      byDiff.base.solved < byDiff.base.total
        ? 'base'
        : byDiff.mid.solved < byDiff.mid.total
          ? 'mid'
          : 'olymp';

    const lRatio = lessonsTotal > 0 ? lessonsDone / lessonsTotal : 1;
    const wRatio = weightedMax > 0 ? weightedPoints / weightedMax : 1;
    let masteryPct = 0;
    if (lessonsTotal > 0 && weightedMax > 0) {
      masteryPct = Math.round((lRatio * 0.35 + wRatio * 0.65) * 100);
    } else if (weightedMax > 0) {
      masteryPct = weightedPct;
    } else if (lessonsTotal > 0) {
      masteryPct = Math.round(lRatio * 100);
    }

    const needsFocus =
      mistakesCount > 0 || (lessonsDone > 0 && tasksSolved === 0 && tasksTotal > 0) || masteryPct < 60;

    return {
      topic,
      lessonsDone,
      lessonsTotal,
      tasksSolved,
      tasksTotal,
      tasksAttempted,
      mistakesCount,
      byDiff,
      weightedPoints,
      weightedMax,
      weightedPct,
      skillTier,
      recommendedDiff,
      masteryPct,
      needsFocus,
    };
  });
}

export function computeDifficultySummary(progress: UserProgressData | undefined): DifficultySummary {
  const tasks = progress?.tasks ?? {};
  const byDiff = emptyDifficultyBreakdown();
  let weightedPoints = 0;
  let weightedMax = 0;
  let totalSolved = 0;

  for (const task of TASK_BANK) {
    const weight = DIFFICULTY_WEIGHT[task.difficulty];
    byDiff[task.difficulty].total += 1;
    weightedMax += weight;

    if (tasks[task.id]?.solved) {
      byDiff[task.difficulty].solved += 1;
      weightedPoints += weight;
      totalSolved += 1;
    }
  }

  return {
    byDiff,
    weightedPoints,
    weightedMax,
    weightedPct: weightedMax > 0 ? Math.round((weightedPoints / weightedMax) * 100) : 0,
    totalSolved,
    totalTasks: TASK_BANK.length,
  };
}

export interface UserRankMeta {
  level: number;
  minXp: number;
  rank: string;
  tagline: string;
  img: string;
}

export const XP_PER_PRESTIGE_LEVEL = 500;

export const USER_LEVEL_RANKS: UserRankMeta[] = [
  {
    level: 1,
    minXp: 0,
    rank: 'Стажёр',
    tagline: 'Первые шаги в ML: открывайте уроки и задачи',
    img: '/ranks/lvl-1.png',
  },
  {
    level: 2,
    minXp: 150,
    rank: 'Исследователь',
    tagline: 'Интуиция уже работает: квизы и базовые задачи',
    img: '/ranks/lvl-2.png',
  },
  {
    level: 3,
    minXp: 450,
    rank: 'Практик',
    tagline: 'Формулы превращаются в уверенную практику',
    img: '/ranks/lvl-3.png',
  },
  {
    level: 4,
    minXp: 1000,
    rank: 'Инженер ML',
    tagline: 'Уверенный уровень: метрики, матрицы и модели без каши',
    img: '/ranks/lvl-4.png',
  },
  {
    level: 5,
    minXp: 1800,
    rank: 'Архитектор',
    tagline: 'Глубокое понимание градиентов, нейросетей и подвохов',
    img: '/ranks/lvl-5.png',
  },
  {
    level: 6,
    minXp: 2600,
    rank: 'Магистр лапок',
    tagline: 'Высшая лига simplicity.pt — дальше только рекорды по XP',
    img: '/ranks/lvl-6.png',
  },
];

export function computeUserXp(
  doneLessons: number,
  solvedTasks: number,
  quizRight: number,
  solvedDrills = 0,
): UserXpSummary {
  const xp = Math.max(0, doneLessons * 20 + solvedTasks * 15 + quizRight * 5 + solvedDrills * 5);
  const maxRank = USER_LEVEL_RANKS[USER_LEVEL_RANKS.length - 1];

  let level = 1;
  let levelProgress = xp;
  let nextLevelXp = XP_PER_PRESTIGE_LEVEL;
  let rank = USER_LEVEL_RANKS[0].rank;

  if (xp >= maxRank.minXp) {
    const extra = xp - maxRank.minXp;
    level = USER_LEVEL_RANKS.length + Math.floor(extra / XP_PER_PRESTIGE_LEVEL);
    levelProgress = extra % XP_PER_PRESTIGE_LEVEL;
    nextLevelXp = XP_PER_PRESTIGE_LEVEL;
    rank = maxRank.rank;
  } else {
    let idx = 0;
    for (let i = USER_LEVEL_RANKS.length - 1; i >= 0; i -= 1) {
      if (xp >= USER_LEVEL_RANKS[i].minXp) {
        idx = i;
        break;
      }
    }
    const cur = USER_LEVEL_RANKS[idx];
    const next = USER_LEVEL_RANKS[idx + 1];
    level = idx + 1;
    levelProgress = xp - cur.minXp;
    nextLevelXp = Math.max(1, next.minXp - cur.minXp);
    rank = cur.rank;
  }

  const levelPct = Math.max(0, Math.min(100, Math.round((levelProgress / Math.max(1, nextLevelXp)) * 100)));
  return { xp, level, levelProgress, nextLevelXp, levelPct, rank };
}

export function computeWeeklyCount(
  progress: UserProgressData | undefined,
  now = new Date(),
): { done: number; lessonsThisWeek: number; tasksThisWeek: number } {
  const todayIdx = dayStrToIndex(mskDayStr(now));
  const sinceIdx = todayIdx - 6;

  const isInWeek = (iso?: string): boolean => {
    if (!iso) return false;
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return false;
    const idx = dayStrToIndex(mskDayStr(dt));
    return idx >= sinceIdx && idx <= todayIdx;
  };

  let lessonsThisWeek = 0;
  for (const entry of Object.values(progress?.lessons ?? {})) {
    if (entry?.read && isInWeek(entry.updatedAt)) lessonsThisWeek += 1;
  }

  let tasksThisWeek = 0;
  for (const entry of Object.values(progress?.tasks ?? {})) {
    if (entry?.solved && isInWeek(entry.solvedAt ?? entry.updatedAt)) tasksThisWeek += 1;
  }

  return {
    done: lessonsThisWeek + tasksThisWeek,
    lessonsThisWeek,
    tasksThisWeek,
  };
}

export function computeAchievements(input: {
  user: UserRecord;
  doneLessons: number;
  publishedLessons?: number;
  solvedTasks: number;
  quizAnswered: number;
  quizRight: number;
  bestStreak: number;
  mastery: TopicMastery[];
}): AchievementItem[] {
  const { user, doneLessons, publishedLessons = 12, solvedTasks, quizAnswered, quizRight, bestStreak, mastery } = input;
  const quizPct = quizAnswered > 0 ? Math.round((quizRight / quizAnswered) * 100) : 0;
  const mathTopics = mastery.filter((m) => m.topic.id === 'linalg' || m.topic.id === 'calculus');
  const mathSolvedTotal = mathTopics.reduce((acc, m) => acc + m.tasksSolved, 0);
  const mathTarget = mathTopics.reduce((acc, m) => acc + m.tasksTotal, 0);
  const hasDualAuth = Boolean(user.sml && user.telegram);
  const olympSolved = TASK_BANK.filter(
    (t) => t.difficulty === 'olymp' && Boolean(user.progress.tasks?.[t.id]?.solved),
  ).length;
  const maxTopicSolved = mastery.reduce((m, item) => Math.max(m, item.tasksSolved), 0);
  const topicMastered = mastery.some((m) => m.tasksTotal > 0 && m.tasksSolved >= m.tasksTotal);
  const lessonsGoal = Math.max(1, publishedLessons);

  return [
    {
      id: 'first-step',
      title: 'Первый шаг',
      desc: 'Пройти хотя бы один урок или решить первую задачу',
      icon: 'flag',
      unlocked: doneLessons + solvedTasks >= 1,
      current: Math.min(1, doneLessons + solvedTasks),
      target: 1,
    },
    {
      id: 'streak-3',
      title: 'Три дня подряд',
      desc: 'Заниматься 3 календарных дня подряд по Москве',
      icon: 'flame',
      unlocked: bestStreak >= 3,
      current: Math.min(3, bestStreak),
      target: 3,
    },
    {
      id: 'streak-7',
      title: 'Недельный ритм',
      desc: 'Довести лучшую серию до 7 дней подряд',
      icon: 'calendar',
      unlocked: bestStreak >= 7,
      current: Math.min(7, bestStreak),
      target: 7,
    },
    {
      id: 'tasks-5',
      title: 'Набил руку',
      desc: 'Решить 5 задач из банка по темам',
      icon: 'tasks',
      unlocked: solvedTasks >= 5,
      current: Math.min(5, solvedTasks),
      target: 5,
    },
    {
      id: 'tasks-15',
      title: 'Крепкая база',
      desc: 'Решить 15 задач из банка по темам',
      icon: 'chart',
      unlocked: solvedTasks >= 15,
      current: Math.min(15, solvedTasks),
      target: 15,
    },
    {
      id: 'quiz-ace',
      title: 'Снайпер квизов',
      desc: 'Ответить минимум на 5 вопросов в уроках с точностью от 80%',
      icon: 'target',
      unlocked: quizAnswered >= 5 && quizPct >= 80,
      current: quizAnswered >= 5 ? Math.min(100, quizPct) : Math.min(5, quizAnswered),
      target: quizAnswered >= 5 ? 80 : 5,
    },
    {
      id: 'math-core',
      title: 'Матан и линал',
      desc: 'Закрыть половину задач по матрицам и производным',
      icon: 'sigma',
      unlocked: mathSolvedTotal >= Math.max(1, Math.ceil(mathTarget / 2)),
      current: mathSolvedTotal,
      target: Math.max(1, Math.ceil(mathTarget / 2)),
    },
    {
      id: 'dual-auth',
      title: 'Двойная защита',
      desc: 'Привязать к кабинету и StackMoreLayers, и Telegram',
      icon: 'shield',
      unlocked: hasDualAuth,
      current: (user.sml ? 1 : 0) + (user.telegram ? 1 : 0),
      target: 2,
    },
    {
      id: 'tasks-50',
      title: 'Полсотни',
      desc: 'Решить 50 задач из банка по темам',
      icon: 'star',
      unlocked: solvedTasks >= 50,
      current: Math.min(50, solvedTasks),
      target: 50,
    },
    {
      id: 'tasks-100',
      title: 'Сотня в копилке',
      desc: 'Решить 100 задач из банка по темам',
      icon: 'trophy',
      unlocked: solvedTasks >= 100,
      current: Math.min(100, solvedTasks),
      target: 100,
    },
    {
      id: 'tasks-all',
      title: 'Покоритель банка',
      desc: `Решить все ${TASK_BANK.length} задач банка`,
      icon: 'crown',
      unlocked: solvedTasks >= TASK_BANK.length,
      current: Math.min(TASK_BANK.length, solvedTasks),
      target: TASK_BANK.length,
    },
    {
      id: 'olymp-5',
      title: 'Олимпиадник',
      desc: 'Решить 5 олимпиадных задач',
      icon: 'medal',
      unlocked: olympSolved >= 5,
      current: Math.min(5, olympSolved),
      target: 5,
    },
    {
      id: 'topic-master',
      title: 'Мастер темы',
      desc: `Закрыть все задачи в любой из ${TASK_TOPICS.length} тем`,
      icon: 'graph',
      unlocked: topicMastered,
      current: Math.min(20, maxTopicSolved),
      target: 20,
    },
    {
      id: 'lessons-all',
      title: 'Весь курс пройден',
      desc: 'Дочитать все открытые уроки на сайте',
      icon: 'book',
      unlocked: doneLessons >= lessonsGoal,
      current: Math.min(lessonsGoal, doneLessons),
      target: lessonsGoal,
    },
    ...(() => {
      let drillTotal = 0;
      let npDrill = 0;
      let pdDrill = 0;
      for (const [id, entry] of Object.entries(user.progress.tasks ?? {})) {
        if (!entry?.solved) continue;
        if (isNumpy100TaskId(id)) {
          npDrill += 1;
          drillTotal += 1;
        } else if (isPandas100TaskId(id)) {
          pdDrill += 1;
          drillTotal += 1;
        }
      }
      const items: AchievementItem[] = [
        {
          id: 'drill-25',
          title: 'Серия на разогрев',
          desc: 'Решить 25 задач в тренажёрах NumPy 100 и Pandas 100',
          icon: 'bolt',
          unlocked: drillTotal >= 25,
          current: Math.min(25, drillTotal),
          target: 25,
        },
        {
          id: 'numpy-100',
          title: 'Сотня в NumPy',
          desc: 'Закрыть все 100 задач в тренажёре NumPy 100',
          icon: 'numpy',
          unlocked: npDrill >= 100,
          current: Math.min(100, npDrill),
          target: 100,
        },
        {
          id: 'pandas-100',
          title: 'Сотня в Pandas',
          desc: 'Закрыть все 100 задач в тренажёре Pandas 100',
          icon: 'pandas',
          unlocked: pdDrill >= 100,
          current: Math.min(100, pdDrill),
          target: 100,
        },
      ];
      return items;
    })(),
  ];
}

const DIFF_ORDER: Record<TaskDifficulty, number> = { base: 0, mid: 1, olymp: 2 };

export function pickSmartNextTask(
  progress: UserProgressData | undefined,
  mastery: TopicMastery[],
): SmartTaskPick | null {
  const tasks = progress?.tasks ?? {};

  const bookmarkedUnsolved = TASK_BANK.find((t) => tasks[t.id]?.bookmarked && !tasks[t.id]?.solved);
  if (bookmarkedUnsolved) {
    return {
      task: bookmarkedUnsolved,
      reason: 'bookmark',
      reasonLabel: 'из избранного',
      topicTitle: TOPIC_MAP[bookmarkedUnsolved.topic].shortTitle,
    };
  }

  const retryTask = TASK_BANK.find((t) => {
    const st = tasks[t.id];
    return Boolean(st && !st.solved && st.attempts > 0);
  });
  if (retryTask) {
    return {
      task: retryTask,
      reason: 'retry',
      reasonLabel: 'исправить ошибку',
      topicTitle: TOPIC_MAP[retryTask.topic].shortTitle,
    };
  }

  const orderedTopics = [...mastery].sort((a, b) => a.masteryPct - b.masteryPct);
  for (const m of orderedTopics) {
    const candidates = TASK_BANK.filter((t) => t.topic === m.topic.id && !tasks[t.id]?.solved).sort(
      (a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty],
    );
    if (candidates[0]) {
      return {
        task: candidates[0],
        reason: m.masteryPct < 70 ? 'weak-topic' : 'next',
        reasonLabel: m.masteryPct < 70 ? `подтянуть: ${m.topic.shortTitle}` : 'следующая задача',
        topicTitle: m.topic.shortTitle,
      };
    }
  }

  const firstUnsolved = TASK_BANK.find((t) => !tasks[t.id]?.solved);
  if (!firstUnsolved) return null;
  return {
    task: firstUnsolved,
    reason: 'next',
    reasonLabel: 'следующая задача',
    topicTitle: TOPIC_MAP[firstUnsolved.topic].shortTitle,
  };
}

export function buildHeatmapWeeks(
  activityDays: string[],
  weeks = 12,
  now = new Date(),
): HeatmapWeek[] {
  const activeSet = new Set(activityDays);
  const todayIso = mskDayStr(now);
  const [ty, tm, td] = todayIso.split('-').map(Number);
  const todayUtc = new Date(Date.UTC(ty, tm - 1, td));
  const todayDow = (todayUtc.getUTCDay() + 6) % 7; // 0 = Пн .. 6 = Вс
  const startUtcMs = todayUtc.getTime() - (todayDow + (weeks - 1) * 7) * 86_400_000;

  const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const monthFmt = new Intl.DateTimeFormat('ru-RU', { month: 'short', timeZone: 'UTC' });

  const result: HeatmapWeek[] = [];
  let prevMonth = -1;

  for (let w = 0; w < weeks; w++) {
    const weekStartMs = startUtcMs + w * 7 * 86_400_000;
    const weekStartDt = new Date(weekStartMs);
    const m = weekStartDt.getUTCMonth();
    const monthLabel = m !== prevMonth ? monthFmt.format(weekStartDt).replace('.', '') : undefined;
    prevMonth = m;

    const days: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(weekStartMs + d * 86_400_000);
      const iso = dt.toISOString().slice(0, 10);
      const active = activeSet.has(iso);
      const isToday = iso === todayIso;
      const isFuture = iso > todayIso;
      const human = dateFmt.format(dt);
      const title = isFuture
        ? `${human} (MSK)`
        : `${human} (MSK)${isToday ? ' · сегодня' : ''}${active ? ' — была активность' : ''}`;

      days.push({
        iso,
        label: human,
        title,
        active,
        isToday,
        isFuture,
      });
    }
    result.push({ monthLabel, days });
  }

  return result;
}

export function pickDailyTask(dateIso?: string): { task: TaskItem; dateIso: string } {
  const iso = dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? dateIso : mskDayStr(new Date());
  const seed = `sp-daily:${iso}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = (hash >>> 0) % TASK_BANK.length;
  return { task: TASK_BANK[idx], dateIso: iso };
}
