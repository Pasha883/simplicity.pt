import type { CourseMeta, LessonMeta } from './content';
import { computeMicroSkillStats } from './micro-skills';
import {
  computeCosmeticUnlocks,
  hasNightOwlSolve,
  resolveActiveCosmetics,
  type ActiveCosmetics,
  type CosmeticUnlocks,
} from './profile-cosmetics';
import {
  TASK_BANK,
  computeAchievements,
  computeDifficultySummary,
  computeTopicMastery,
  computeUserXp,
  computeWeeklyCount,
  isNumpy100TaskId,
  isPandas100TaskId,
  type AchievementItem,
  type UserXpSummary,
} from './task-bank';
import { TASKS_PYTHON_DA } from './tasks/python-da';
import { computeStreak, type StreakSummary, type UserRecord } from './user-auth';

export interface UserFullStats {
  publishedTotal: number;
  doneLessons: number;
  overallPct: number;
  publishedMap: Map<string, LessonMeta>;
  publishedKeys: Set<string>;
  nextUpcoming?: { key: string; meta: LessonMeta };
  quizAnswered: number;
  quizRight: number;
  quizAccuracy: number;
  quizStatsByLesson: Map<string, { answered: number; right: number }>;
  totalTasks: number;
  solvedTasks: number;
  solvedNumpy100: number;
  solvedPandas100: number;
  solvedDrills: number;
  solvedPythonDaAll: boolean;
  mathAllSolved: boolean;
  tasksPct: number;
  bookmarkedTasksCount: number;
  xpSummary: UserXpSummary;
  streak: StreakSummary;
  weeklyStats: ReturnType<typeof computeWeeklyCount>;
  mastery: ReturnType<typeof computeTopicMastery>;
  microSkills: ReturnType<typeof computeMicroSkillStats>;
  difficultySummary: ReturnType<typeof computeDifficultySummary>;
  achievements: AchievementItem[];
  unlockedAchievements: number;
  unlocks: CosmeticUnlocks;
  activeCosmetics: ActiveCosmetics;
  isCreator: boolean;
}

export function computeUserFullStats(
  user: UserRecord,
  courses: CourseMeta[],
  opts?: { mutualFriends?: number },
): UserFullStats {
  const lessonsProgress = user.progress.lessons ?? {};
  const quizzesProgress = user.progress.quizzes ?? {};
  const tasksProgress = user.progress.tasks ?? {};

  let publishedTotal = 0;
  let doneLessons = 0;
  const publishedMap = new Map<string, LessonMeta>();
  const publishedKeys = new Set<string>();
  let nextUpcoming: { key: string; meta: LessonMeta } | undefined;

  for (const c of courses) {
    for (const l of c.lessons) {
      const k = `${c.slug}/${l.slug}`;
      if (!l.scheduled) {
        publishedTotal += 1;
        publishedMap.set(k, l);
        publishedKeys.add(k);
        if (lessonsProgress[k]?.read) doneLessons += 1;
      } else if (
        !nextUpcoming ||
        (l.publishAt && (!nextUpcoming.meta.publishAt || l.publishAt < nextUpcoming.meta.publishAt))
      ) {
        nextUpcoming = { key: k, meta: l };
      }
    }
  }

  const overallPct = publishedTotal > 0 ? Math.round((doneLessons / publishedTotal) * 100) : 0;

  let quizAnswered = 0;
  let quizRight = 0;
  const quizStatsByLesson = new Map<string, { answered: number; right: number }>();

  for (const [qKey, qEntry] of Object.entries(quizzesProgress)) {
    const parts = qKey.split('/');
    const lessonKey = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : '';
    let lAns = 0;
    let lRight = 0;
    for (const ans of Object.values(qEntry.answers ?? {})) {
      if (!ans?.done) continue;
      quizAnswered += 1;
      lAns += 1;
      if (ans.ok) {
        quizRight += 1;
        lRight += 1;
      }
    }
    if (lessonKey && lAns > 0) {
      const prev = quizStatsByLesson.get(lessonKey) ?? { answered: 0, right: 0 };
      quizStatsByLesson.set(lessonKey, {
        answered: prev.answered + lAns,
        right: prev.right + lRight,
      });
    }
  }

  const quizAccuracy = quizAnswered > 0 ? Math.round((quizRight / quizAnswered) * 100) : 0;
  const totalTasks = TASK_BANK.length;
  const solvedTasks = TASK_BANK.filter((t) => tasksProgress[t.id]?.solved).length;
  const bookmarkedTasksCount = TASK_BANK.filter((t) => tasksProgress[t.id]?.bookmarked).length;
  const tasksPct = totalTasks > 0 ? Math.round((solvedTasks / totalTasks) * 100) : 0;

  let solvedNumpy100 = 0;
  let solvedPandas100 = 0;
  for (const [tid, entry] of Object.entries(tasksProgress)) {
    if (!entry?.solved) continue;
    if (isNumpy100TaskId(tid)) solvedNumpy100 += 1;
    else if (isPandas100TaskId(tid)) solvedPandas100 += 1;
  }
  const solvedDrills = solvedNumpy100 + solvedPandas100;

  const solvedPythonDaAll =
    TASKS_PYTHON_DA.length > 0 && TASKS_PYTHON_DA.every((t) => Boolean(tasksProgress[t.id]?.solved));

  const mastery = computeTopicMastery(user.progress, publishedKeys);
  const topicSolved = (topicId: string) => {
    const m = mastery.find((item) => item.topic.id === topicId);
    return Boolean(m && m.tasksTotal > 0 && m.tasksSolved >= m.tasksTotal);
  };
  const mathTopics = mastery.filter((m) => m.topic.id === 'linalg' || m.topic.id === 'calculus');
  const mathSolvedTotal = mathTopics.reduce((acc, m) => acc + m.tasksSolved, 0);
  const mathTarget = mathTopics.reduce((acc, m) => acc + m.tasksTotal, 0);
  const mathAllSolved = mathTarget > 0 && mathSolvedTotal >= mathTarget;
  const treesDlAllSolved = topicSolved('trees-dl');
  const olympAllSolved = topicSolved('olymp');
  const nightOwlSolved = hasNightOwlSolve(tasksProgress);
  let perfectQuizzes = 0;
  for (const qs of quizStatsByLesson.values()) {
    if (qs.answered > 0 && qs.right === qs.answered) perfectQuizzes += 1;
  }

  const xpSummary = computeUserXp(doneLessons, solvedTasks, quizRight, solvedDrills);
  const streak = computeStreak(user.progress.activityDays ?? []);
  const weeklyStats = computeWeeklyCount(user.progress);
  const microSkills = computeMicroSkillStats(user.progress);
  const difficultySummary = computeDifficultySummary(user.progress);

  const achievements = computeAchievements({
    user,
    doneLessons,
    publishedLessons: publishedTotal,
    solvedTasks,
    quizAnswered,
    quizRight,
    bestStreak: streak.best,
    mastery,
  });
  const unlockedAchievements = achievements.filter((a) => a.unlocked).length;
  const isCreator = false;

  const unlocks = computeCosmeticUnlocks({
    isCreator,
    level: xpSummary.level,
    doneLessons,
    publishedLessons: publishedTotal,
    solvedBank: solvedTasks,
    solvedDrills,
    solvedNumpy100,
    solvedPandas100,
    solvedPythonDaAll,
    mathAllSolved,
    treesDlAllSolved,
    olympAllSolved,
    mutualFriends: opts?.mutualFriends ?? 0,
    nightOwlSolved,
    perfectQuizzes,
    bestStreak: streak.best,
    kaggleVerified: Boolean(user.kaggle?.verified),
    grantedFrames: user.cosmetics?.grantedFrames,
    grantedTitles: user.cosmetics?.grantedTitles,
    grantedBanners: user.cosmetics?.grantedBanners,
  });

  const activeCosmetics = resolveActiveCosmetics(user.username, user.cosmetics, unlocks);

  return {
    publishedTotal,
    doneLessons,
    overallPct,
    publishedMap,
    publishedKeys,
    nextUpcoming,
    quizAnswered,
    quizRight,
    quizAccuracy,
    quizStatsByLesson,
    totalTasks,
    solvedTasks,
    solvedNumpy100,
    solvedPandas100,
    solvedDrills,
    solvedPythonDaAll,
    mathAllSolved,
    tasksPct,
    bookmarkedTasksCount,
    xpSummary,
    streak,
    weeklyStats,
    mastery,
    microSkills,
    difficultySummary,
    achievements,
    unlockedAchievements,
    unlocks,
    activeCosmetics,
    isCreator,
  };
}
