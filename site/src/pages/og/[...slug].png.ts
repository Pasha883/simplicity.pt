import type { APIRoute } from 'astro';
import fs from 'node:fs';
import { getCourse, getCourses, getLesson, formatDate } from '../../lib/content';
import {
  getCompetitionBySlug,
  getCompetitionBreakdown,
  getCompetitionLeaderboard,
  getCompetitions,
  getVsoshGymData,
  hasCompetitionBreakdown,
} from '../../lib/competitions';
import { ALL_DRILL_TASKS, getDrillTrack } from '../../lib/drills';
import { getIaioLeaderboard, fmtScore } from '../../lib/iaio';
import { renderOgCardPng, renderProfileOgCardPng, type OgCardSpec } from '../../lib/og';
import { TITLE_MAP } from '../../lib/profile-cosmetics';
import { TASK_BANK, TASK_TOPICS, USER_LEVEL_RANKS } from '../../lib/task-bank';
import { MICRO_SKILLS } from '../../lib/micro-skills';
import {
  avatarFilePath,
  getSocialGraphForUser,
  isUserPublic,
  listAllSiteUsers,
  readPublicUserByUsername,
} from '../../lib/user-auth';
import { computeUserFullStats } from '../../lib/user-stats';

function extractFirstMediaFile(html: string): string | undefined {
  const m = html.match(/<img[^>]+src="\/media\/([^"?]+)/);
  if (!m) return undefined;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return undefined;
  }
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function pluralRu(n: number, one: string, few: string, many: string): string {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
  return many;
}

export const GET: APIRoute = async ({ params }) => {
  const rawSlug = (params.slug ?? '').replace(/^\/+|\/+$/g, '');
  const parts = rawSlug.split('/').filter(Boolean);

  if (parts[0] === 'u' && parts.length === 2) {
    const cleanUser = safeDecode(parts[1]).trim().replace(/^@+/, '').toLowerCase();
    const profile = cleanUser ? readPublicUserByUsername(cleanUser) : null;
    if (!profile) {
      return new Response('Not found', { status: 404 });
    }
    const courses = await getCourses({ drafts: false });
    const allUsers = listAllSiteUsers();
    const socialGraph = getSocialGraphForUser(profile.id, allUsers);
    const stats = computeUserFullStats(profile, courses, { mutualFriends: socialGraph.mutualIds.size });
    const rankDef =
      USER_LEVEL_RANKS[Math.min(USER_LEVEL_RANKS.length - 1, Math.max(0, stats.xpSummary.level - 1))];
    const titleDef =
      stats.activeCosmetics.title !== 'none' ? TITLE_MAP[stats.activeCosmetics.title] : undefined;

    let localAvatarPath: string | undefined;
    if (profile.customAvatar?.file) {
      try {
        const candidate = avatarFilePath(profile.id);
        if (fs.existsSync(candidate)) localAvatarPath = candidate;
      } catch {}
    }

    const png = await renderProfileOgCardPng({
      username: profile.username,
      displayName: profile.displayName || profile.username,
      bio: profile.bio,
      level: stats.xpSummary.level,
      rank: stats.xpSummary.rank,
      rankImgPath: rankDef?.img,
      xp: stats.xpSummary.xp,
      streakCurrent: stats.streak.current,
      streakBest: stats.streak.best,
      solvedBank: stats.solvedTasks,
      totalBank: stats.totalTasks,
      solvedNumpy100: stats.solvedNumpy100,
      solvedPandas100: stats.solvedPandas100,
      doneLessons: stats.doneLessons,
      publishedLessons: stats.publishedTotal,
      friendsCount: socialGraph.mutualIds.size,
      followersCount: socialGraph.followerIds.size,
      kaggleUsername: profile.kaggle?.verified ? profile.kaggle.username : undefined,
      frameId: stats.activeCosmetics.frame,
      titleId: stats.activeCosmetics.title,
      titleName: titleDef?.name,
      bannerId: stats.activeCosmetics.banner,
      localAvatarPath,
      localAvatarUpdatedAt: profile.customAvatar?.updatedAt,
      remoteAvatarUrl: !localAvatarPath ? profile.telegram?.photoUrl : undefined,
    });

    return new Response(new Uint8Array(png), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  let spec: OgCardSpec | null = null;

  if (rawSlug === 'home' || rawSlug === '') {
    const courses = await getCourses({ drafts: false });
    const lessonsTotal = courses.reduce((s, c) => s + c.lessons.length, 0);
    const totalTasksAll = TASK_BANK.length + ALL_DRILL_TASKS.length;
    spec = {
      site: 'school',
      winTitle: 'simplicity.exe — курсы по ML',
      chipPrimary: 'Бесплатно навсегда',
      chipSecondary: 'Курсы · Задачи · Соревнования',
      title: 'simplicity.pt',
      subtitle: 'Курсы по машинному обучению простым языком, интерактивные тренажёры Python, NumPy и Pandas и разборы олимпиад по ИИ.',
      footerMeta: `${courses.length} ${pluralRu(courses.length, 'курс', 'курса', 'курсов')} · ${lessonsTotal} ${pluralRu(lessonsTotal, 'урок', 'урока', 'уроков')} · ${totalTasksAll} ${pluralRu(totalTasksAll, 'задача', 'задачи', 'задач')}`,
      statsBox: [
        { val: `${lessonsTotal}`, lbl: pluralRu(lessonsTotal, 'урок в открытом доступе', 'урока в открытом доступе', 'уроков в открытом доступе') },
        { val: `${totalTasksAll}`, lbl: 'задач и тренажёров Python' },
      ],
    };
  } else if (rawSlug === 'tasks') {
    const totalTasksAll = TASK_BANK.length + ALL_DRILL_TASKS.length;
    spec = {
      site: 'school',
      winTitle: 'task_bank.exe — задачи и тренажёры',
      chipPrimary: 'Банк задач · NumPy 100 · Pandas 100',
      chipSecondary: `${TASK_TOPICS.length} тем · Python в браузере`,
      title: 'Задачи и тренажёры по ML',
      subtitle: 'Практика по машинному обучению, линейной алгебре и олимпиадным задачам плюс тренажёры NumPy 100 и Pandas 100.',
      footerMeta: `${totalTasksAll} задач · с автотестами и зачётом в профиль`,
      statsBox: [
        { val: `${totalTasksAll}`, lbl: pluralRu(totalTasksAll, 'задача всего', 'задачи всего', 'задач всего') },
        { val: `${MICRO_SKILLS.length}`, lbl: 'микронавыков в карте' },
      ],
    };
  } else if (parts[0] === 'tasks' && parts.length === 2) {
    const track = getDrillTrack(parts[1].toLowerCase());
    if (track) {
      const isPandas = track.id === 'pandas-100';
      spec = {
        site: 'school',
        winTitle: `${track.id}.exe — тренажёр Python`,
        chipPrimary: track.badge,
        chipSecondary: `${track.chapters.length} глав · автотесты в браузере`,
        title: track.title,
        subtitle: track.subtitle,
        footerMeta: `simplicity.pt/tasks/${track.id}`,
        accentColor: isPandas ? '#38bdf8' : '#ff4d9a',
        titlebarGradient: isPandas
          ? 'linear-gradient(90deg, #0284c7 0%, #14b8a6 55%, #38bdf8 100%)'
          : 'linear-gradient(90deg, #db2777 0%, #8a4dff 55%, #3157ff 100%)',
        statsBox: [
          { val: `${track.tasks.length}`, lbl: 'задач с проверкой кода' },
          { val: `${track.chapters.length}`, lbl: 'глав по возрастанию' },
        ],
      };
    }
  } else if (rawSlug === 'competitions') {
    const comps = getCompetitions();
    const gym = getVsoshGymData();
    const activeCount = comps.filter((c) => c.effectiveStatus !== 'finished').length;
    const breakdownsCount = gym.pastEvents.filter((ev) => hasCompetitionBreakdown(ev.id)).length;
    spec = {
      site: 'school',
      winTitle: 'competitions.exe — соревнования и AI Gym',
      chipPrimary: 'Соревнования и ВсОШ AI Gym',
      chipSecondary: 'Kaggle · StackMoreLayers',
      title: 'Соревнования и AI Gym',
      subtitle: 'Общие таблицы результатов с Kaggle и StackMoreLayers, актуальные этапы и разборы серии тренировок ВсОШ AI Gym.',
      footerMeta: `${gym.pastEvents.length} ${pluralRu(gym.pastEvents.length, 'этап', 'этапа', 'этапов')} AI Gym · simplicity.pt`,
      accentColor: '#8a4dff',
      statsBox: activeCount > 0
        ? [
            { val: `${activeCount}`, lbl: pluralRu(activeCount, 'активный турнир', 'активных турнира', 'активных турниров') },
            { val: `${breakdownsCount}`, lbl: pluralRu(breakdownsCount, 'разбор этапов', 'разбора этапов', 'разборов этапов') },
          ]
        : [
            { val: `${gym.pastEvents.length}`, lbl: pluralRu(gym.pastEvents.length, 'этап AI Gym', 'этапа AI Gym', 'этапов AI Gym') },
            { val: `${breakdownsCount}`, lbl: pluralRu(breakdownsCount, 'подробный разбор', 'подробных разбора', 'подробных разборов') },
          ],
    };
  } else if (parts[0] === 'competitions' && parts.length === 2) {
    const comp = getCompetitionBySlug(safeDecode(parts[1]));
    if (comp) {
      const lb = getCompetitionLeaderboard(comp);
      const statusText =
        comp.effectiveStatus === 'finished'
          ? 'Завершено'
          : comp.effectiveStatus === 'upcoming'
            ? 'Скоро старт'
            : 'Идёт сейчас';
      spec = {
        site: 'school',
        winTitle: `${comp.slug}.exe — соревнование`,
        chipPrimary: statusText,
        chipSecondary: `${comp.taskType} · ${comp.metric.name}`,
        title: comp.shortTitle || comp.title,
        subtitle: comp.tagline || comp.description,
        footerMeta: `simplicity.pt/competitions/${comp.slug}`,
        accentColor: comp.effectiveStatus === 'active' ? '#34d399' : '#8a4dff',
        statsBox: [
          { val: `${lb.analytics.totalUnique}`, lbl: pluralRu(lb.analytics.totalUnique, 'участник', 'участника', 'участников') },
          { val: comp.metric.name, lbl: `метрика (${comp.metric.direction === 'max' ? 'больше — лучше' : 'меньше — лучше'})` },
        ],
      };
    }
  } else if (parts[0] === 'competitions' && parts[1] === 'breakdowns' && parts.length === 3) {
    const doc = await getCompetitionBreakdown(safeDecode(parts[2]));
    if (doc) {
      const gym = getVsoshGymData();
      const isGym =
        gym.pastEvents.some((ev) => ev.id === doc.id) ||
        Boolean(gym.currentRound && (gym.currentRound.id === doc.id || gym.currentRound.slug === doc.id));
      spec = {
        site: 'school',
        winTitle: `breakdown/${doc.id}.md`,
        chipPrimary: isGym ? 'ВсОШ AI Gym · Разбор' : 'Разбор соревнования',
        chipSecondary: doc.metric || doc.difficulty || undefined,
        title: doc.title,
        subtitle: doc.subtitle,
        footerMeta: `${doc.author}${doc.dateLabel ? ` · ${doc.dateLabel}` : ''} · simplicity.pt`,
        accentColor: '#34d399',
        titlebarGradient: 'linear-gradient(90deg, #059669 0%, #0ea5e9 55%, #8a4dff 100%)',
      };
    }
  } else if (rawSlug === 'u') {
    const publicCount = listAllSiteUsers().filter(isUserPublic).length;
    spec = {
      site: 'school',
      winTitle: 'community.exe — участники simplicity.pt',
      chipPrimary: 'Участники и профили',
      chipSecondary: 'Друзья · Титулы · Kaggle',
      title: 'Участники simplicity.pt',
      subtitle: 'Открытые профили, заработанные рамки и титулы, серии активности и прогресс по курсам и тренажёрам.',
      footerMeta: `${publicCount} ${pluralRu(publicCount, 'профиль', 'профиля', 'профилей')} · simplicity.pt/u`,
      statsBox: [
        { val: `${publicCount}`, lbl: pluralRu(publicCount, 'открытый профиль', 'открытых профиля', 'открытых профилей') },
        { val: `${ALL_DRILL_TASKS.length + TASK_BANK.length}`, lbl: 'задач для прокачки' },
      ],
    };
  } else if (rawSlug === 'cabinet') {
    spec = {
      site: 'school',
      winTitle: 'cabinet.exe — личный кабинет',
      chipPrimary: 'Прогресс и кастомизация',
      chipSecondary: 'Telegram · StackMoreLayers · Kaggle',
      title: 'Личный кабинет',
      subtitle: `Прогресс по курсам и тренажёрам, карта из ${MICRO_SKILLS.length} микронавыков, уровни, рамки, титулы и друзья.`,
      footerMeta: 'simplicity.pt · личный кабинет',
    };
  } else if (rawSlug === 'courses') {
    const courses = await getCourses({ drafts: false });
    const lessonsTotal = courses.reduce((s, c) => s + c.lessons.length, 0);
    spec = {
      site: 'school',
      winTitle: 'courses.exe — каталог курсов',
      chipPrimary: 'Каталог курсов',
      chipSecondary: `${courses.length} ${pluralRu(courses.length, 'курс', 'курса', 'курсов')}`,
      title: 'Курсы и разборы по ML',
      subtitle: 'Теория и интуиция машинного обучения без занудства + разборы реальных отборов и олимпиад по ИИ.',
      footerMeta: `${lessonsTotal} ${pluralRu(lessonsTotal, 'материал', 'материала', 'материалов')} · simplicity.pt`,
    };
  } else if (rawSlug === 'iaio-quals') {
    const lb = getIaioLeaderboard();
    spec = {
      site: 'school',
      winTitle: 'iaio_demo.exe — рейтинг',
      chipPrimary: 'Демоверсия',
      chipSecondary: 'Итоговые баллы · ML + Математика',
      title: 'Рейтинг IAIO.',
      subtitle: 'Четыре дня, семь задач по ML и математике. Все участники и результаты вымышлены.',
      footerMeta: `7/7 задач проведено · обновлено ${formatDate(lb.updatedAt)}`,
      statsBox: [
        { val: fmtScore(lb.top4Cutoff), lbl: 'порог Топ-4' },
        { val: `${lb.activeCount}`, lbl: 'участников в зачёте' },
      ],
    };
  } else if (rawSlug === 'privacy') {
    spec = {
      site: 'school',
      winTitle: 'privacy.txt — политика данных',
      chipPrimary: 'Без трекеров и рекламы',
      title: 'Конфиденциальность и cookies',
      subtitle: 'Как работают cookies, локальный прогресс и учётные записи в демоверсии.',
      footerMeta: 'simplicity.pt',
    };
  } else if (parts[0] === 'courses' && parts.length === 2) {
    const course = await getCourse(parts[1], { drafts: false });
    if (course) {
      const totalMins = course.lessons.reduce((s, l) => s + l.minutes, 0);
      spec = {
        site: 'school',
        winTitle: `${course.slug}.course — simplicity.pt`,
        chipPrimary: 'Курс',
        chipSecondary: `${course.lessons.length} ${pluralRu(course.lessons.length, 'урок', 'урока', 'уроков')}`,
        title: course.title,
        subtitle: course.description,
        footerMeta: `~${totalMins} мин чтения · simplicity.pt`,
      };
    }
  } else if (parts[0] === 'courses' && parts.length === 3) {
    const course = await getCourse(parts[1], { drafts: false });
    const lesson = course ? await getLesson(parts[1], parts[2], { drafts: false }) : undefined;
    if (course && lesson) {
      spec = {
        site: 'school',
        winTitle: `${course.slug}/${lesson.slug}.md`,
        chipPrimary: lesson.label || 'Урок',
        chipSecondary: course.title,
        title: lesson.plain,
        subtitle: lesson.description,
        footerMeta: `${lesson.minutes} мин чтения${lesson.date ? ` · ${formatDate(lesson.date)}` : ''} · simplicity.pt`,
        mediaFile: extractFirstMediaFile(lesson.html),
      };
    }
  }

  if (!spec) {
    return new Response('Not found', { status: 404 });
  }

  const png = await renderOgCardPng(spec);
  return new Response(new Uint8Array(png), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
