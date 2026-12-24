import type { PixelIconName } from './pixel-icons';

export type AvatarFrameId =
  | 'none'
  | 'neon-spark'
  | 'crt-glitch'
  | 'flame-streak'
  | 'tensor-cube'
  | 'panda-ears'
  | 'pixel-crown'
  | 'hype-holo'
  | 'paw-neon'
  | 'quantum-orb'
  | 'catboost-frost'
  | 'zero-leak'
  | 'olymp-laurel'
  | 'friend-pulse'
  | 'sigma-ears'
  | 'overfit-glitch';

export type ProfileTitleId =
  | 'none'
  | 'kaggler'
  | 'grad-demon'
  | 'no-leaks'
  | 'math-god'
  | 'paw-master'
  | 'mogged-numpy'
  | 'mogged-pandas'
  | 'ceo-simplicity'
  | 'creator-hype'
  | 'sub-kaggle'
  | 'domain-tycoon'
  | 'night-trainer'
  | 'paw-ambassador'
  | 'solo-ensemble'
  | 'tensor-berserk'
  | 'val-winner'
  | 'loss-top'
  | 'bug-hunter'
  | 'vibecoder-80'
  | 'catboost-witness'
  | 'fit-predict'
  | 'no-split'
  | 'meme-chief'
  | 'early-elephant';

export type ProfileBannerId =
  | 'none'
  | 'matrix-grid'
  | 'starfield'
  | 'panda-lattice'
  | 'synth-wave'
  | 'neural-mesh'
  | 'corr-heatmap'
  | 'crt-terminal'
  | 'loss-landscape'
  | 'aurora-wave'
  | 'pixel-sunset';

export type CosmeticRarity = 'base' | 'common' | 'rare' | 'epic' | 'legendary';

export interface AvatarFrameDef {
  id: AvatarFrameId;
  name: string;
  hint: string;
  rarity: CosmeticRarity;
  secret?: boolean;
}

export interface ProfileTitleDef {
  id: ProfileTitleId;
  name: string;
  icon: PixelIconName;
  hint: string;
  rarity: CosmeticRarity;
  secret?: boolean;
}

export interface ProfileBannerDef {
  id: ProfileBannerId;
  name: string;
  hint: string;
  rarity: CosmeticRarity;
  secret?: boolean;
}

export interface UserCosmetics {
  frame?: AvatarFrameId;
  title?: ProfileTitleId;
  banner?: ProfileBannerId;
  pinnedAchievements?: string[];
  grantedFrames?: AvatarFrameId[];
  grantedTitles?: ProfileTitleId[];
  grantedBanners?: ProfileBannerId[];
}

export interface CosmeticUnlockContext {
  isCreator: boolean;
  level: number;
  doneLessons: number;
  publishedLessons: number;
  solvedBank: number;
  solvedDrills: number;
  solvedNumpy100: number;
  solvedPandas100: number;
  solvedPythonDaAll: boolean;
  mathAllSolved: boolean;
  treesDlAllSolved?: boolean;
  olympAllSolved?: boolean;
  mutualFriends?: number;
  nightOwlSolved?: boolean;
  perfectQuizzes?: number;
  bestStreak: number;
  kaggleVerified: boolean;
  grantedFrames?: AvatarFrameId[];
  grantedTitles?: ProfileTitleId[];
  grantedBanners?: ProfileBannerId[];
}

export function hasNightOwlSolve(
  tasks: Record<string, { solved?: boolean; solvedAt?: string } | undefined> | undefined,
): boolean {
  if (!tasks) return false;
  for (const t of Object.values(tasks)) {
    if (!t?.solved || !t.solvedAt) continue;
    const ms = Date.parse(t.solvedAt);
    if (!Number.isFinite(ms)) continue;
    const mskHour = new Date(ms + 3 * 3600_000).getUTCHours();
    if (mskHour >= 1 && mskHour < 5) return true;
  }
  return false;
}

export const AVATAR_FRAMES: AvatarFrameDef[] = [
  { id: 'none', name: 'Без рамки', hint: 'Классический вид', rarity: 'base' },
  {
    id: 'neon-spark',
    name: 'Неоновая искра',
    hint: 'Решить 1 задачу или дочитать 1 урок',
    rarity: 'common',
  },
  {
    id: 'crt-glitch',
    name: 'CRT-глитч',
    hint: 'Решить 25 задач в тренажёрах 100 или 50 в банке',
    rarity: 'rare',
  },
  {
    id: 'flame-streak',
    name: 'Огненная серия',
    hint: 'Серия активности 7+ дней (MSK)',
    rarity: 'rare',
  },
  {
    id: 'tensor-cube',
    name: 'Тензор-куб',
    hint: 'Закрыть все 100 задач NumPy 100',
    rarity: 'epic',
  },
  {
    id: 'panda-ears',
    name: 'Панда-рамка',
    hint: 'Закрыть все 100 задач Pandas 100',
    rarity: 'epic',
  },
  {
    id: 'pixel-crown',
    name: 'Пиксельная корона',
    hint: 'Достичь 5 уровня или пройти все уроки',
    rarity: 'epic',
  },
  {
    id: 'hype-holo',
    name: 'Голографик',
    hint: 'Эксклюзив создателя или награда от админа',
    rarity: 'legendary',
  },
  {
    id: 'paw-neon',
    name: 'Кошачьи лапки',
    hint: 'Дочитать 5 уроков «ML на лапках»',
    rarity: 'common',
  },
  {
    id: 'quantum-orb',
    name: 'Квантовый контур',
    hint: 'Решить все задачи по линалу и матану',
    rarity: 'epic',
  },
  {
    id: 'catboost-frost',
    name: 'Ледяной бустинг',
    hint: 'Закрыть раздел «Деревья, бустинг и нейросети»',
    rarity: 'epic',
  },
  {
    id: 'zero-leak',
    name: 'Чистый пайплайн',
    hint: 'Закрыть все задачи по анализу данных на Python',
    rarity: 'rare',
  },
  {
    id: 'olymp-laurel',
    name: 'Олимпийский лавр',
    hint: 'Закрыть олимпиадные алгоритмы или получить в турнирах',
    rarity: 'epic',
  },
  {
    id: 'friend-pulse',
    name: 'Социальная связь',
    hint: 'Набрать 3+ взаимных друзей на сайте',
    rarity: 'rare',
  },
  {
    id: 'sigma-ears',
    name: 'Ушки Сигма-чан',
    hint: 'Секретная рамка от админа',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'overfit-glitch',
    name: 'Переобучение',
    hint: 'Секретная рамка от админа',
    rarity: 'legendary',
    secret: true,
  },
];

export const PROFILE_TITLES: ProfileTitleDef[] = [
  { id: 'none', name: 'Без титула', icon: 'star', hint: 'Титул скрыт', rarity: 'base' },
  {
    id: 'kaggler',
    name: 'Кагглер',
    icon: 'kaggle',
    hint: 'Привязать и подтвердить аккаунт Kaggle',
    rarity: 'common',
  },
  {
    id: 'grad-demon',
    name: 'Градиентный демон',
    icon: 'flame',
    hint: 'Держать серию активности 7+ дней',
    rarity: 'rare',
  },
  {
    id: 'no-leaks',
    name: 'Без утечек',
    icon: 'shield',
    hint: 'Решить все задачи по анализу данных на Python',
    rarity: 'rare',
  },
  {
    id: 'math-god',
    name: 'Бог матана',
    icon: 'integral',
    hint: 'Решить все задачи по линалу и матану',
    rarity: 'epic',
  },
  {
    id: 'paw-master',
    name: 'Магистр лапок',
    icon: 'paw',
    hint: 'Дочитать все открытые уроки курса',
    rarity: 'epic',
  },
  {
    id: 'mogged-numpy',
    name: 'Моггнул NumPy',
    icon: 'numpy',
    hint: 'Закрыть все 100 задач NumPy 100',
    rarity: 'epic',
  },
  {
    id: 'mogged-pandas',
    name: 'Моггнул Pandas',
    icon: 'pandas',
    hint: 'Закрыть все 100 задач Pandas 100',
    rarity: 'epic',
  },
  {
    id: 'ceo-simplicity',
    name: 'CEO of simplicity',
    icon: 'crown',
    hint: 'Эксклюзив создателя simplicity.pt',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'creator-hype',
    name: 'Создатель хайпа',
    icon: 'sparkles',
    hint: 'Для тех, кто создаёт хайп',
    rarity: 'legendary',
  },
  {
    id: 'sub-kaggle',
    name: 'Подпишитесь на его Kaggle',
    icon: 'kagglePlus',
    hint: 'Секретный титул от админа',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'domain-tycoon',
    name: 'Доменный магнат',
    icon: 'gem',
    hint: 'Подарил домен simplicity.pt',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'night-trainer',
    name: 'Ночной дообучатель',
    icon: 'moon',
    hint: 'Решить задачу с 01:00 до 05:00 по МСК',
    rarity: 'rare',
  },
  {
    id: 'paw-ambassador',
    name: 'Амбассадор лапок',
    icon: 'heart',
    hint: '5+ взаимных друзей на сайте',
    rarity: 'rare',
  },
  {
    id: 'solo-ensemble',
    name: 'Ансамбль из одного',
    icon: 'graph',
    hint: 'Решить 100+ задач в общем банке',
    rarity: 'epic',
  },
  {
    id: 'tensor-berserk',
    name: 'Тензорный берсерк',
    icon: 'bolt',
    hint: 'Закрыть NumPy 100 и Pandas 100 (200/200)',
    rarity: 'legendary',
  },
  {
    id: 'val-winner',
    name: 'Победитель валидации',
    icon: 'medal',
    hint: 'Пройти 10 квизов в уроках без ошибок',
    rarity: 'rare',
  },
  {
    id: 'loss-top',
    name: 'Топ по лоссу',
    icon: 'trophy',
    hint: 'Держать серию активности 30+ дней',
    rarity: 'legendary',
  },
  {
    id: 'bug-hunter',
    name: 'Охотник за багами',
    icon: 'bug',
    hint: 'За найденные баги и опечатки (выдаётся админом)',
    rarity: 'epic',
  },
  {
    id: 'vibecoder-80',
    name: 'Вайбкодер 80 lvl',
    icon: 'code',
    hint: 'Секретный титул от админа',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'catboost-witness',
    name: 'Свидетель CatBoost',
    icon: 'cat',
    hint: 'Секретный титул от админа',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'fit-predict',
    name: 'На фит-предикте',
    icon: 'play',
    hint: 'Секретный титул от админа',
    rarity: 'epic',
    secret: true,
  },
  {
    id: 'no-split',
    name: 'Забыл train_test_split',
    icon: 'warn',
    hint: 'Секретный титул от админа',
    rarity: 'epic',
    secret: true,
  },
  {
    id: 'meme-chief',
    name: 'Главный по мемчикам',
    icon: 'face',
    hint: 'Секретный титул от админа',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'early-elephant',
    name: 'Олд simplicity',
    icon: 'elephant',
    hint: 'Секретный титул от админа',
    rarity: 'legendary',
    secret: true,
  },
];

export const PROFILE_BANNERS: ProfileBannerDef[] = [
  { id: 'none', name: 'Обычный фон', hint: 'Стандартная карточка', rarity: 'base' },
  {
    id: 'matrix-grid',
    name: 'Пиксельная матрица',
    hint: 'Достичь 2 уровня',
    rarity: 'common',
  },
  {
    id: 'starfield',
    name: 'Звёздный космос',
    hint: 'Достичь 3 уровня',
    rarity: 'rare',
  },
  {
    id: 'panda-lattice',
    name: 'Панда-решётка',
    hint: 'Решить 50 задач Pandas 100',
    rarity: 'rare',
  },
  {
    id: 'synth-wave',
    name: 'Синтвейв-горизонт',
    hint: 'Достичь 4 уровня или закрыть NumPy 100',
    rarity: 'epic',
  },
  {
    id: 'neural-mesh',
    name: 'Нейросеть',
    hint: 'Дочитать 5 уроков или достичь 3 уровня',
    rarity: 'rare',
  },
  {
    id: 'corr-heatmap',
    name: 'Тепловая карта',
    hint: 'Решить 25 задач в тренажёрах 100 или закрыть Python DA',
    rarity: 'rare',
  },
  {
    id: 'crt-terminal',
    name: 'Ночной терминал',
    hint: 'Достичь 2 уровня или решить задачу ночью',
    rarity: 'rare',
  },
  {
    id: 'loss-landscape',
    name: 'Лавовый градиент',
    hint: 'Серия 7+ дней или 4 уровень',
    rarity: 'epic',
  },
  {
    id: 'aurora-wave',
    name: 'Северное сияние',
    hint: 'Достичь 5 уровня или решить 50 задач в банке',
    rarity: 'epic',
  },
  {
    id: 'pixel-sunset',
    name: 'Пиксельный закат',
    hint: 'Дочитать 10 уроков или решить 50 задач в тренажёрах 100',
    rarity: 'epic',
  },
];

export const VALID_FRAME_IDS = new Set<string>(AVATAR_FRAMES.map((f) => f.id));
export const VALID_TITLE_IDS = new Set<string>(PROFILE_TITLES.map((t) => t.id));
export const VALID_BANNER_IDS = new Set<string>(PROFILE_BANNERS.map((b) => b.id));

export const FRAME_MAP = Object.fromEntries(AVATAR_FRAMES.map((f) => [f.id, f])) as Record<
  AvatarFrameId,
  AvatarFrameDef
>;
export const TITLE_MAP = Object.fromEntries(PROFILE_TITLES.map((t) => [t.id, t])) as Record<
  ProfileTitleId,
  ProfileTitleDef
>;
export const BANNER_MAP = Object.fromEntries(PROFILE_BANNERS.map((b) => [b.id, b])) as Record<
  ProfileBannerId,
  ProfileBannerDef
>;

export const RARITY_LABEL: Record<CosmeticRarity, string> = {
  base: 'база',
  common: 'обычный',
  rare: 'редкий',
  epic: 'эпик',
  legendary: 'легенда',
};

export interface CosmeticUnlocks {
  frames: Set<AvatarFrameId>;
  titles: Set<ProfileTitleId>;
  banners: Set<ProfileBannerId>;
}

export function computeCosmeticUnlocks(ctx: CosmeticUnlockContext): CosmeticUnlocks {
  const frames = new Set<AvatarFrameId>(['none']);
  const titles = new Set<ProfileTitleId>(['none']);
  const banners = new Set<ProfileBannerId>(['none']);

  if (ctx.doneLessons >= 1 || ctx.solvedBank >= 1 || ctx.solvedDrills >= 1) {
    frames.add('neon-spark');
  }
  if (ctx.solvedDrills >= 25 || ctx.solvedBank >= 50) {
    frames.add('crt-glitch');
  }
  if (ctx.bestStreak >= 7) {
    frames.add('flame-streak');
    titles.add('grad-demon');
  }
  if (ctx.solvedNumpy100 >= 100) {
    frames.add('tensor-cube');
    titles.add('mogged-numpy');
    banners.add('synth-wave');
  }
  if (ctx.solvedPandas100 >= 100) {
    frames.add('panda-ears');
    titles.add('mogged-pandas');
  }
  if (ctx.solvedPandas100 >= 50) {
    banners.add('panda-lattice');
  }
  if (ctx.publishedLessons > 0 && ctx.doneLessons >= ctx.publishedLessons) {
    frames.add('pixel-crown');
    titles.add('paw-master');
  }
  if (ctx.level >= 5) frames.add('pixel-crown');
  if (ctx.level >= 2) banners.add('matrix-grid');
  if (ctx.level >= 3) banners.add('starfield');
  if (ctx.level >= 4) banners.add('synth-wave');

  if (ctx.kaggleVerified) titles.add('kaggler');
  if (ctx.solvedPythonDaAll) {
    titles.add('no-leaks');
    frames.add('zero-leak');
    banners.add('corr-heatmap');
  }
  if (ctx.mathAllSolved) {
    titles.add('math-god');
    frames.add('quantum-orb');
  }
  if (ctx.treesDlAllSolved) frames.add('catboost-frost');
  if (ctx.olympAllSolved) frames.add('olymp-laurel');
  if (ctx.doneLessons >= 5) frames.add('paw-neon');
  if ((ctx.mutualFriends ?? 0) >= 3) frames.add('friend-pulse');
  if ((ctx.mutualFriends ?? 0) >= 5) titles.add('paw-ambassador');
  if (ctx.nightOwlSolved) {
    titles.add('night-trainer');
    banners.add('crt-terminal');
  }
  if (ctx.solvedBank >= 100) titles.add('solo-ensemble');
  if (ctx.solvedNumpy100 >= 100 && ctx.solvedPandas100 >= 100) titles.add('tensor-berserk');
  if ((ctx.perfectQuizzes ?? 0) >= 10) titles.add('val-winner');
  if (ctx.bestStreak >= 30) titles.add('loss-top');

  if (ctx.doneLessons >= 5 || ctx.level >= 3) banners.add('neural-mesh');
  if (ctx.solvedDrills >= 25) banners.add('corr-heatmap');
  if (ctx.level >= 2) banners.add('crt-terminal');
  if (ctx.bestStreak >= 7 || ctx.level >= 4) banners.add('loss-landscape');
  if (ctx.level >= 5 || ctx.solvedBank >= 50) banners.add('aurora-wave');
  if (ctx.doneLessons >= 10 || ctx.solvedDrills >= 50) banners.add('pixel-sunset');

  if (ctx.isCreator) {
    frames.add('hype-holo');
    titles.add('ceo-simplicity');
    titles.add('creator-hype');
  }

  for (const fid of ctx.grantedFrames ?? []) {
    if (VALID_FRAME_IDS.has(fid)) frames.add(fid);
  }
  for (const tid of ctx.grantedTitles ?? []) {
    if (VALID_TITLE_IDS.has(tid)) titles.add(tid);
  }
  for (const bid of ctx.grantedBanners ?? []) {
    if (VALID_BANNER_IDS.has(bid)) banners.add(bid);
  }

  return { frames, titles, banners };
}

export interface ActiveCosmetics {
  frame: AvatarFrameId;
  title: ProfileTitleId;
  banner: ProfileBannerId;
  pinnedAchievements: string[];
}

export function resolveActiveCosmetics(
  _username: string,
  cosmetics: UserCosmetics | undefined,
  unlocks: CosmeticUnlocks,
): ActiveCosmetics {

  let frame: AvatarFrameId = cosmetics?.frame && VALID_FRAME_IDS.has(cosmetics.frame) ? cosmetics.frame : 'none';
  if (!unlocks.frames.has(frame)) frame = 'none';

  let title: ProfileTitleId;
  if (cosmetics?.title && VALID_TITLE_IDS.has(cosmetics.title)) {
    title = unlocks.titles.has(cosmetics.title) ? cosmetics.title : 'none';
  } else {
    title =
      unlocks.titles.has('ceo-simplicity')
        ? 'ceo-simplicity'
        : unlocks.titles.has('creator-hype')
          ? 'creator-hype'
          : 'none';
  }

  let banner: ProfileBannerId =
    cosmetics?.banner && VALID_BANNER_IDS.has(cosmetics.banner) ? cosmetics.banner : 'none';
  if (!unlocks.banners.has(banner)) banner = 'none';

  const pinnedAchievements = Array.isArray(cosmetics?.pinnedAchievements)
    ? cosmetics!.pinnedAchievements.filter((id) => typeof id === 'string' && id.length > 0).slice(0, 3)
    : [];

  return { frame, title, banner, pinnedAchievements };
}
