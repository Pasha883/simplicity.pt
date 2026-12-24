export type ThemeId = 'light' | 'dark' | 'total-black' | 'paper' | 'slate' | 'sepia' | 'night-sepia' | 'terminal';
export type ThemePreference = 'system' | ThemeId;
export type ThemeScheme = 'light' | 'dark';

export interface ThemeMeta {
  id: ThemeId;
  scheme: ThemeScheme;
  label: string;
  tagline: string;
  themeColor: string;
  swatches: {
    bg: string;
    panel: string;
    titleBar: string;
    titleFg: string;
    fg: string;
    accent: string;
    line: string;
  };
}

export const THEMES: readonly ThemeMeta[] = [
  {
    id: 'light',
    scheme: 'light',
    label: 'Светлая классика',
    tagline: 'Фирменный webcore на тёплой бумаге',
    themeColor: '#f3f0e8',
    swatches: {
      bg: '#f3f0e8',
      panel: '#fffdf7',
      titleBar: '#3157ff',
      titleFg: '#ffffff',
      fg: '#1b1724',
      accent: '#ff2e88',
      line: '#1b1724',
    },
  },
  {
    id: 'dark',
    scheme: 'dark',
    label: 'Тёмная классика',
    tagline: 'Фирменная тёмная с неоновым акцентом',
    themeColor: '#0e0c16',
    swatches: {
      bg: '#0e0c16',
      panel: '#161322',
      titleBar: '#6d8bff',
      titleFg: '#ffffff',
      fg: '#ece8f6',
      accent: '#ff4d9a',
      line: '#ece8f6',
    },
  },
  {
    id: 'total-black',
    scheme: 'dark',
    label: 'Total Black',
    tagline: 'Чистый OLED #000 без лишнего шума',
    themeColor: '#000000',
    swatches: {
      bg: '#000000',
      panel: '#0b0b0d',
      titleBar: '#141418',
      titleFg: '#e8e8ed',
      fg: '#e8e8ed',
      accent: '#38bdf8',
      line: '#666674',
    },
  },
  {
    id: 'paper',
    scheme: 'light',
    label: 'Чистая бумага',
    tagline: 'Спокойный светлый минимализм',
    themeColor: '#f5f6f8',
    swatches: {
      bg: '#f5f6f8',
      panel: '#ffffff',
      titleBar: '#27272a',
      titleFg: '#fafafa',
      fg: '#18181b',
      accent: '#2563eb',
      line: '#52525b',
    },
  },
  {
    id: 'slate',
    scheme: 'dark',
    label: 'Гранит',
    tagline: 'Мягкий сине-серый для долгой учёбы',
    themeColor: '#111622',
    swatches: {
      bg: '#111622',
      panel: '#182030',
      titleBar: '#233047',
      titleFg: '#e2e8f0',
      fg: '#e2e8f0',
      accent: '#60a5fa',
      line: '#6b7d96',
    },
  },
  {
    id: 'sepia',
    scheme: 'light',
    label: 'Сепия',
    tagline: 'Тёплый книжный режим для конспектов',
    themeColor: '#f3ebd9',
    swatches: {
      bg: '#f3ebd9',
      panel: '#fbf6ea',
      titleBar: '#3d2e20',
      titleFg: '#fbf6ea',
      fg: '#2b2118',
      accent: '#a64516',
      line: '#5c4a38',
    },
  },
  {
    id: 'night-sepia',
    scheme: 'dark',
    label: 'Ночная сепия',
    tagline: 'Тёплые тона Gruvbox для чтения ночью',
    themeColor: '#211e1a',
    swatches: {
      bg: '#211e1a',
      panel: '#2b2721',
      titleBar: '#493b2c',
      titleFg: '#ead9b5',
      fg: '#e2d3b3',
      accent: '#e9a162',
      line: '#86775f',
    },
  },
  {
    id: 'terminal',
    scheme: 'dark',
    label: 'Терминал',
    tagline: 'Спокойный тёмно-изумрудный стиль',
    themeColor: '#0b120f',
    swatches: {
      bg: '#0b120f',
      panel: '#111c17',
      titleBar: '#172b22',
      titleFg: '#ddece4',
      fg: '#ddece4',
      accent: '#34d399',
      line: '#5d8270',
    },
  },
] as const;

const THEME_BY_ID = new Map<ThemeId, ThemeMeta>(THEMES.map((t) => [t.id, t]));

export function isValidThemeId(v: unknown): v is ThemeId {
  return typeof v === 'string' && THEME_BY_ID.has(v as ThemeId);
}

export function isValidThemePreference(v: unknown): v is ThemePreference {
  return v === 'system' || isValidThemeId(v);
}

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEME_BY_ID.get(id) ?? THEMES[0];
}

export function resolveThemeScheme(id: ThemeId): ThemeScheme {
  return getThemeMeta(id).scheme;
}

export const CLIENT_THEME_MAP: Record<ThemeId, { scheme: ThemeScheme; themeColor: string }> = Object.fromEntries(
  THEMES.map((t) => [t.id, { scheme: t.scheme, themeColor: t.themeColor }]),
) as Record<ThemeId, { scheme: ThemeScheme; themeColor: string }>;
