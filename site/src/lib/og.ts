// (satori -> чистый векторный SVG из контуров наших шрифтов -> sharp -> PNG с дисковым кешем).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import satori, { type Font } from 'satori';
import sharp from 'sharp';
import { CONTENT_DIR, MEDIA_DIR } from './content';
import { proxyFetch } from './proxy-fetch';
import { pixelIcons, type PixelIconName } from './pixel-icons';
import { iconSize } from './pixel-grid';
import { TITLE_MAP, VALID_FRAME_IDS, type AvatarFrameId, type ProfileBannerId, type ProfileTitleId } from './profile-cosmetics';

const require = createRequire(import.meta.url);
const OG_CACHE_DIR = path.join(CONTENT_DIR, '.cache', 'og');
const LAYOUT_VERSION = 'v5';

const F_GOLOS = 'GolosLat, GolosCyr, GolosLatExt, GolosCyrExt';
const F_HANDJET = 'HandjetLat, HandjetCyr, GolosLat, GolosCyr, GolosLatExt, GolosCyrExt';
const F_MONO = 'MonoLat, MonoCyr, MonoLatExt, MonoCyrExt, GolosLat, GolosCyr, GolosCyrExt';

const DEFAULT_ACCENT = '#ff4d9a';
const DEFAULT_TITLEBAR_GRAD = 'linear-gradient(90deg, #3157ff 0%, #8a4dff 55%, #ff2e88 100%)';

export interface OgCardSpec {
  site: 'school';
  winTitle: string;
  chipPrimary: string;
  chipSecondary?: string;
  title: string;
  subtitle?: string;
  footerMeta: string;
  /** Акцентный цвет карточки (тень окна, чип, курсор) */
  accentColor?: string;
  /** Градиент шапки окна */
  titlebarGradient?: string;
  /** Имя файла иллюстрации из MEDIA_DIR */
  mediaFile?: string;
  /** Справа мини-плашка KPI (для лидерборда IAIO, тренажёров и разделов) */
  statsBox?: Array<{ val: string; lbl: string }>;
}

export interface ProfileOgCardSpec {
  username: string;
  displayName: string;
  bio?: string;
  level: number;
  rank: string;
  rankImgPath?: string;
  xp: number;
  streakCurrent: number;
  streakBest: number;
  solvedBank: number;
  totalBank: number;
  solvedNumpy100: number;
  solvedPandas100: number;
  doneLessons: number;
  publishedLessons: number;
  friendsCount: number;
  followersCount: number;
  kaggleUsername?: string;
  frameId: AvatarFrameId;
  titleId: ProfileTitleId;
  titleName?: string;
  bannerId: ProfileBannerId;
  localAvatarPath?: string;
  localAvatarUpdatedAt?: number;
  remoteAvatarUrl?: string;
}

type VNode = {
  type: string;
  props: Record<string, unknown>;
};

const h = (type: string, style: Record<string, unknown>, children?: unknown, extra?: Record<string, unknown>): VNode => ({
  type,
  props: {
    style: { display: 'flex', ...style },
    ...(extra ?? {}),
    ...(children !== undefined ? { children } : {}),
  },
});

let fontsCache: Font[] | null = null;
function loadFonts(): Font[] {
  if (fontsCache) return fontsCache;
  const readFont = (pkgPath: string) => fs.readFileSync(require.resolve(pkgPath));

  fontsCache = [
    { name: 'GolosLat', data: readFont('@fontsource/golos-text/files/golos-text-latin-400-normal.woff'), weight: 400, style: 'normal' },
    { name: 'GolosCyr', data: readFont('@fontsource/golos-text/files/golos-text-cyrillic-400-normal.woff'), weight: 400, style: 'normal' },
    { name: 'GolosLatExt', data: readFont('@fontsource/golos-text/files/golos-text-latin-ext-400-normal.woff'), weight: 400, style: 'normal' },
    { name: 'GolosCyrExt', data: readFont('@fontsource/golos-text/files/golos-text-cyrillic-ext-400-normal.woff'), weight: 400, style: 'normal' },

    { name: 'GolosLat', data: readFont('@fontsource/golos-text/files/golos-text-latin-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'GolosCyr', data: readFont('@fontsource/golos-text/files/golos-text-cyrillic-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'GolosLatExt', data: readFont('@fontsource/golos-text/files/golos-text-latin-ext-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'GolosCyrExt', data: readFont('@fontsource/golos-text/files/golos-text-cyrillic-ext-700-normal.woff'), weight: 700, style: 'normal' },

    { name: 'HandjetLat', data: readFont('@fontsource/handjet/files/handjet-latin-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'HandjetCyr', data: readFont('@fontsource/handjet/files/handjet-cyrillic-700-normal.woff'), weight: 700, style: 'normal' },

    { name: 'MonoLat', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff'), weight: 500, style: 'normal' },
    { name: 'MonoCyr', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-cyrillic-500-normal.woff'), weight: 500, style: 'normal' },
    { name: 'MonoLatExt', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-500-normal.woff'), weight: 500, style: 'normal' },
    { name: 'MonoCyrExt', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-cyrillic-ext-500-normal.woff'), weight: 500, style: 'normal' },

    { name: 'MonoLat', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'MonoCyr', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-cyrillic-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'MonoLatExt', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-700-normal.woff'), weight: 700, style: 'normal' },
    { name: 'MonoCyrExt', data: readFont('@fontsource/jetbrains-mono/files/jetbrains-mono-cyrillic-ext-700-normal.woff'), weight: 700, style: 'normal' },
  ];
  return fontsCache;
}

let avatarDataUriCache: string | null = null;
async function getAvatarDataUri(): Promise<string | null> {
  if (avatarDataUriCache) return avatarDataUriCache;
  const candidates = [
    path.resolve('public/bot-avatar.png'),
    path.resolve('dist/client/bot-avatar.png'),
    path.resolve(CONTENT_DIR, '../public/bot-avatar.png'),
    path.resolve(CONTENT_DIR, '../dist/client/bot-avatar.png'),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) return null;
  const buf = await sharp(found).resize(220, 220, { fit: 'cover' }).png().toBuffer();
  avatarDataUriCache = `data:image/png;base64,${buf.toString('base64')}`;
  return avatarDataUriCache;
}

async function getMediaThumbDataUri(mediaFile: string): Promise<{ uri: string; mtime: number } | null> {
  const full = path.resolve(MEDIA_DIR, mediaFile);
  if (!full.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(full)) return null;
  const ext = path.extname(full).toLowerCase();
  if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return null;
  const stat = fs.statSync(full);
  const buf = await sharp(full)
    .resize(300, 220, { fit: 'cover', position: 'attention' })
    .png()
    .toBuffer();
  return { uri: `data:image/png;base64,${buf.toString('base64')}`, mtime: stat.mtimeMs };
}

function pixelStarDataUri(hex = '#ff4d9a', scale = 3): string {
  const rows = [
    '....##....',
    '....##....',
    '...####...',
    '##########',
    '.########.',
    '..######..',
    '..######..',
    '.###..###.',
    '.##....##.',
    '..........',
  ];
  const rects: string[] = [];
  rows.forEach((r, y) => {
    for (const m of r.matchAll(/#+/g)) {
      rects.push(`<rect x="${m.index! * scale}" y="${y * scale}" width="${m[0].length * scale}" height="${scale}" fill="${hex}"/>`);
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${10 * scale}" height="${10 * scale}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function pixelSparklesDataUri(): string {
  const N = 26;
  const star15 = [7, 5, 3, 2, 1, 1, 0, 0];
  const star11 = [5, 3, 2, 1, 0, 0];
  const star7 = [3, 1, 0, 0];
  const inStar = (x: number, y: number, cx: number, cy: number, p: number[]) => {
    const dx = Math.abs(x - cx);
    const dy = Math.abs(y - cy);
    return dy < p.length && dx <= p[dy];
  };
  const inHalo = (x: number, y: number) => {
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) if (inStar(x + ox, y + oy, 15, 12, star15)) return true;
    return false;
  };
  const colors: Record<string, string> = { C: '#24d8b8', L: '#4cb3ff', B: '#6d8bff', S: '#5c85ff' };
  const rects: string[] = [];
  const sc = 2;
  for (let y = 0; y < N; y++) {
    let row = '';
    for (let x = 0; x < N; x++) {
      if (inStar(x, y, 15, 12, star15)) row += 'B';
      else if (inStar(x, y, 6, 4, star7)) row += 'C';
      else if (inStar(x, y, 21, 21, star7)) row += 'S';
      else if (inStar(x, y, 6, 16, star11) && !inHalo(x, y)) row += 'L';
      else row += '.';
    }
    for (const m of row.matchAll(/C+|L+|B+|S+/g)) {
      const ch = m[0][0];
      rects.push(`<rect x="${m.index! * sc}" y="${y * sc}" width="${m[0].length * sc}" height="${sc}" fill="${colors[ch]}"/>`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N * sc}" height="${N * sc}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function winButtonsVNode(): VNode {
  const btnBox = (inner: VNode) =>
    h(
      'div',
      {
        width: '28px',
        height: '26px',
        backgroundColor: '#161322',
        border: '2px solid #ece8f6',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: '6px',
      },
      [inner],
    );

  return h('div', { alignItems: 'center', flexShrink: 0 }, [
    btnBox(h('div', { width: '12px', height: '3px', backgroundColor: '#ece8f6', marginTop: '8px' })),
    btnBox(h('div', { width: '13px', height: '12px', border: '2px solid #ece8f6' })),
    btnBox(
      h('div', { fontFamily: F_MONO, fontSize: '16px', fontWeight: 700, color: '#ff4d9a', lineHeight: 1 }, '×'),
    ),
  ]);
}

function truncateText(s: string, maxChars: number): string {
  const clean = s.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars - 1).trimEnd() + '…';
}

function sanitizeOgText(s: string | undefined): string {
  if (!s) return '';
  // Убираем суррогатные пары (эмодзи) и нестандартные глифы, которых нет в наших WOFF-шрифтах,
  // чтобы Satori не рисовал пустые квадраты и не ходил во внешние CDN за emoji SVG.
  return s
    .replace(/[\uD800-\uDFFF]/g, '')
    .replace(/[^\u0020-\u007E\u00A0-\u024F\u0400-\u04FF\u2000-\u206F\u2190-\u21FF≈≠≤≥±×÷·•]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return `rgba(255, 77, 154, ${alpha})`;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const profileArtCache = new Map<string, string | null>();
async function getProfileArtDataUri(assetPath?: string): Promise<string | null> {
  if (!assetPath) return null;
  const rel = assetPath.replace(/^\/+/, '');
  if (profileArtCache.has(rel)) return profileArtCache.get(rel) ?? null;
  const candidates = [
    path.resolve('public', rel),
    path.resolve('dist/client', rel),
    path.resolve(CONTENT_DIR, '../public', rel),
    path.resolve(CONTENT_DIR, '../dist/client', rel),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    profileArtCache.set(rel, null);
    return null;
  }
  try {
    const isFrame = rel.startsWith('frames/');
    const image = sharp(found);
    if (isFrame) {
      // Берём первый кадр. В статичной карточке у фасок собственный цвет без CSS-подсветки.
      image.extract({ left: 0, top: 0, width: 52, height: 52 }).linear([1, 1, 1, 255], [0, 0, 0, 0]);
    }
    const size = isFrame ? 208 : 38;
    const buf = await image.resize(size, size, { fit: 'contain', kernel: 'nearest' }).png().toBuffer();
    const uri = `data:image/png;base64,${buf.toString('base64')}`;
    profileArtCache.set(rel, uri);
    return uri;
  } catch {
    profileArtCache.set(rel, null);
    return null;
  }
}

async function resolveProfileAvatarDataUri(localPath?: string, remoteUrl?: string): Promise<string | null> {
  if (localPath && fs.existsSync(localPath)) {
    try {
      const buf = await sharp(localPath).resize(168, 168, { fit: 'cover' }).png().toBuffer();
      return `data:image/png;base64,${buf.toString('base64')}`;
    } catch {}
  }
  if (remoteUrl && /^https:\/\//i.test(remoteUrl)) {
    try {
      const resp = await proxyFetch(remoteUrl, { signal: AbortSignal.timeout(4000) });
      if (resp.ok) {
        const len = Number(resp.headers.get('content-length') || 0);
        if (!len || len <= 2 * 1024 * 1024) {
          const arr = Buffer.from(await resp.arrayBuffer());
          if (arr.length > 0 && arr.length <= 2 * 1024 * 1024) {
            const buf = await sharp(arr).resize(168, 168, { fit: 'cover' }).png().toBuffer();
            return `data:image/png;base64,${buf.toString('base64')}`;
          }
        }
      }
    } catch {}
  }
  return null;
}

function pixelIconDataUri(name: PixelIconName, color: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" shape-rendering="crispEdges"><path fill="${color}" d="${pixelIcons[name]}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

interface OgTitleStyle {
  grad: string;
  border: string;
  text: string;
  iconColor: string;
}

const TITLE_STYLES: Record<ProfileTitleId, OgTitleStyle> = {
  none: {
    grad: 'linear-gradient(115deg, #1c1830, #1c1830)',
    border: '#9f94bd',
    text: '#ece8f6',
    iconColor: '#ece8f6',
  },
  'ceo-simplicity': {
    grad: 'linear-gradient(115deg, #09080f 0%, #78350f 34%, #d97706 48%, #facc15 54%, #14101d 76%, #09080f 100%)',
    border: '#f59e0b',
    text: '#fffbeb',
    iconColor: '#fde047',
  },
  'creator-hype': {
    grad: 'linear-gradient(115deg, #ff2e93, #9333ea, #0ea5e9, #10b981, #f59e0b)',
    border: '#ece8f6',
    text: '#ffffff',
    iconColor: '#fde047',
  },
  'sub-kaggle': {
    grad: 'linear-gradient(115deg, #0369a1, #20beff, #06b6d4, #d97706)',
    border: '#ece8f6',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'domain-tycoon': {
    grad: 'linear-gradient(115deg, #064e3b, #059669, #d97706, #b45309)',
    border: '#fde047',
    text: '#ffffff',
    iconColor: '#fde047',
  },
  'mogged-pandas': {
    grad: 'linear-gradient(120deg, #0f172a, #0284c7, #14b8a6, #4f46e5)',
    border: '#5eead4',
    text: '#ffffff',
    iconColor: '#a7f3d0',
  },
  'mogged-numpy': {
    grad: 'linear-gradient(120deg, #be185d, #ec4899, #6366f1, #0ea5e9)',
    border: '#f472b6',
    text: '#ffffff',
    iconColor: '#fbcfe8',
  },
  'no-leaks': {
    grad: 'linear-gradient(115deg, #065f46, #10b981, #65a30d, #059669)',
    border: '#a3e635',
    text: '#ffffff',
    iconColor: '#ecfccb',
  },
  'grad-demon': {
    grad: 'linear-gradient(120deg, #7f1d1d, #ef4444, #f97316, #b45309)',
    border: '#fb923c',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'math-god': {
    grad: 'linear-gradient(115deg, #1e3a8a, #4338ca, #ca8a04, #b45309)',
    border: '#facc15',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  kaggler: {
    grad: 'linear-gradient(115deg, #0c4a6e, #0284c7, #0ea5e9, #0369a1)',
    border: '#38bdf8',
    text: '#ffffff',
    iconColor: '#e0f2fe',
  },
  'paw-master': {
    grad: 'linear-gradient(120deg, #4c1d95, #7e22ce, #db2777, #a855f7)',
    border: '#e879f9',
    text: '#ffffff',
    iconColor: '#fbcfe8',
  },
  'night-trainer': {
    grad: 'linear-gradient(120deg, #0f172a, #1e1b4b, #2563eb, #312e81)',
    border: '#60a5fa',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'paw-ambassador': {
    grad: 'linear-gradient(120deg, #9d174d, #ec4899, #9333ea, #db2777)',
    border: '#f472b6',
    text: '#ffffff',
    iconColor: '#fbcfe8',
  },
  'solo-ensemble': {
    grad: 'linear-gradient(115deg, #7c2d12, #ea580c, #d97706, #b45309)',
    border: '#fb923c',
    text: '#ffffff',
    iconColor: '#fef3c7',
  },
  'tensor-berserk': {
    grad: 'linear-gradient(120deg, #9f1239, #e11d48, #4f46e5, #0284c7)',
    border: '#fb7185',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'val-winner': {
    grad: 'linear-gradient(115deg, #064e3b, #0d9488, #16a34a, #0f766e)',
    border: '#34d399',
    text: '#ffffff',
    iconColor: '#dcfce7',
  },
  'loss-top': {
    grad: 'linear-gradient(120deg, #7f1d1d, #991b1b, #b45309, #ca8a04)',
    border: '#facc15',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'bug-hunter': {
    grad: 'linear-gradient(120deg, #111827, #14532d, #65a30d, #15803d)',
    border: '#a3e635',
    text: '#ffffff',
    iconColor: '#ecfccb',
  },
  'vibecoder-80': {
    grad: 'linear-gradient(115deg, #0891b2, #3b82f6, #a855f7, #ec4899)',
    border: '#c084fc',
    text: '#ffffff',
    iconColor: '#f5d0fe',
  },
  'catboost-witness': {
    grad: 'linear-gradient(115deg, #78350f, #b45309, #ca8a04, #0369a1)',
    border: '#fbbf24',
    text: '#ffffff',
    iconColor: '#fef3c7',
  },
  'fit-predict': {
    grad: 'linear-gradient(115deg, #0f172a, #1d4ed8, #0284c7, #1e40af)',
    border: '#38bdf8',
    text: '#ffffff',
    iconColor: '#e0f2fe',
  },
  'no-split': {
    grad: 'linear-gradient(115deg, #7f1d1d, #dc2626, #ea580c, #b91c1c)',
    border: '#f87171',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'meme-chief': {
    grad: 'linear-gradient(115deg, #be185d, #7e22ce, #0369a1, #047857, #b45309)',
    border: '#f472b6',
    text: '#ffffff',
    iconColor: '#fef08a',
  },
  'early-elephant': {
    grad: 'linear-gradient(120deg, #451a03, #92400e, #b45309, #78350f)',
    border: '#d97706',
    text: '#fffbeb',
    iconColor: '#fde68a',
  },
};

const bannerBackdropCache = new Map<ProfileBannerId, string | null>();
async function getBannerBackdropUri(bannerId: ProfileBannerId): Promise<{
  uri: string | null;
  accent: string;
  titlebarGrad: string;
}> {
  const accentMap: Record<ProfileBannerId, { accent: string; titlebar: string }> = {
    none: { accent: '#ff4d9a', titlebar: DEFAULT_TITLEBAR_GRAD },
    'matrix-grid': { accent: '#38bdf8', titlebar: 'linear-gradient(90deg, #1d4ed8 0%, #0ea5e9 55%, #10b981 100%)' },
    starfield: { accent: '#a855f7', titlebar: 'linear-gradient(90deg, #312e81 0%, #7e22ce 55%, #ff2e88 100%)' },
    'panda-lattice': { accent: '#2dd4bf', titlebar: 'linear-gradient(90deg, #0284c7 0%, #0d9488 55%, #2dd4bf 100%)' },
    'synth-wave': { accent: '#ff2e93', titlebar: 'linear-gradient(90deg, #7e22ce 0%, #ff2e88 55%, #f59e0b 100%)' },
    'neural-mesh': { accent: '#818cf8', titlebar: 'linear-gradient(90deg, #312e81 0%, #6d28d9 55%, #0284c7 100%)' },
    'corr-heatmap': { accent: '#ec4899', titlebar: 'linear-gradient(90deg, #2563eb 0%, #9333ea 52%, #ec4899 100%)' },
    'crt-terminal': { accent: '#34d399', titlebar: 'linear-gradient(90deg, #064e3b 0%, #047857 55%, #65a30d 100%)' },
    'loss-landscape': { accent: '#f97316', titlebar: 'linear-gradient(90deg, #7f1d1d 0%, #ea580c 55%, #eab308 100%)' },
    'aurora-wave': { accent: '#2dd4bf', titlebar: 'linear-gradient(90deg, #059669 0%, #0891b2 50%, #7c3aed 100%)' },
    'pixel-sunset': { accent: '#fb923c', titlebar: 'linear-gradient(90deg, #4c1d95 0%, #be185d 55%, #ea580c 100%)' },
  };
  const meta = accentMap[bannerId] ?? accentMap.none;
  if (bannerId === 'none') return { uri: null, accent: meta.accent, titlebarGrad: meta.titlebar };

  if (bannerBackdropCache.has(bannerId)) {
    return { uri: bannerBackdropCache.get(bannerId) ?? null, accent: meta.accent, titlebarGrad: meta.titlebar };
  }

  let extraSvg = '';
  const w = 1106;
  const ht = 486;
  if (bannerId === 'matrix-grid') {
    const lines: string[] = [];
    for (let x = 0; x <= w; x += 44) lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${ht}" stroke="#38bdf8" stroke-opacity="0.14"/>`);
    for (let y = 0; y <= ht; y += 44) lines.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#10b981" stroke-opacity="0.14"/>`);
    extraSvg = `${lines.join('')}<circle cx="930" cy="110" r="220" fill="#38bdf8" fill-opacity="0.12"/><circle cx="160" cy="400" r="190" fill="#10b981" fill-opacity="0.10"/>`;
  } else if (bannerId === 'starfield') {
    const stars = [
      [840, 44, 2, '#fff'], [915, 36, 3, '#fde047'], [980, 62, 2, '#38bdf8'],
      [1045, 48, 3, '#fff'], [875, 112, 2, '#a78bfa'], [1025, 138, 2, '#f472b6'],
      [945, 175, 2, '#38bdf8'], [1060, 210, 2, '#fde047'], [895, 232, 2, '#fff'],
      [740, 46, 2, '#a78bfa'], [46, 398, 2, '#a78bfa'], [1040, 412, 2, '#38bdf8'],
    ].map(([cx, cy, r, c]) => `<rect x="${cx}" y="${cy}" width="${Number(r) * 2}" height="${Number(r) * 2}" fill="${c}" fill-opacity="0.82"/>`);
    extraSvg = `<circle cx="910" cy="115" r="250" fill="#ff4d9a" fill-opacity="0.13"/><circle cx="190" cy="390" r="240" fill="#6d8bff" fill-opacity="0.12"/>${stars.join('')}`;
  } else if (bannerId === 'panda-lattice') {
    const diag: string[] = [];
    for (let i = -ht; i < w + ht; i += 48) {
      diag.push(`<line x1="${i}" y1="0" x2="${i + ht}" y2="${ht}" stroke="#2dd4bf" stroke-opacity="0.14" stroke-width="6"/>`);
      diag.push(`<line x1="${i + ht}" y1="0" x2="${i}" y2="${ht}" stroke="#38bdf8" stroke-opacity="0.10" stroke-width="6"/>`);
    }
    extraSvg = `${diag.join('')}<circle cx="910" cy="110" r="230" fill="#2dd4bf" fill-opacity="0.12"/>`;
  } else if (bannerId === 'synth-wave') {
    const grid: string[] = [];
    for (let y = 260; y <= ht; y += 22) grid.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#ff2e93" stroke-opacity="0.22" stroke-width="2"/>`);
    for (let x = 0; x <= w; x += 68) grid.push(`<line x1="${x}" y1="260" x2="${x + (x - w / 2) * 0.4}" y2="${ht}" stroke="#22d3ee" stroke-opacity="0.16" stroke-width="1.5"/>`);
    extraSvg = `<circle cx="930" cy="140" r="110" fill="#facc15" fill-opacity="0.24"/><circle cx="930" cy="140" r="170" fill="#ff2e93" fill-opacity="0.14"/>${grid.join('')}`;
  } else if (bannerId === 'neural-mesh') {
    const pts = [[120, 90], [340, 140], [560, 75], [820, 130], [990, 90], [220, 290], [510, 250], [770, 290], [960, 250]];
    const edges = [[0,1],[1,2],[2,3],[3,4],[0,5],[1,5],[1,6],[2,6],[3,6],[3,7],[4,8],[7,8],[5,6],[6,7]];
    const edgeSvg = edges.map(([a, b]) => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="#818cf8" stroke-opacity="0.24" stroke-width="2"/>`).join('');
    const nodeSvg = pts.map(([x, y]) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="#c084fc" fill-opacity="0.55"/>`).join('');
    extraSvg = `<circle cx="900" cy="120" r="240" fill="#818cf8" fill-opacity="0.12"/>${edgeSvg}${nodeSvg}`;
  } else if (bannerId === 'corr-heatmap') {
    const cols = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#14b8a6'];
    const cells: string[] = [];
    for (let x = 0; x < w; x += 56) {
      for (let y = 0; y < ht; y += 56) {
        const c = cols[((x / 56) * 3 + (y / 56) * 2) % cols.length];
        cells.push(`<rect x="${x + 4}" y="${y + 4}" width="48" height="48" fill="${c}" fill-opacity="0.12"/>`);
      }
    }
    extraSvg = cells.join('');
  } else if (bannerId === 'crt-terminal') {
    const scan: string[] = [];
    for (let y = 0; y < ht; y += 8) scan.push(`<rect x="0" y="${y}" width="${w}" height="3" fill="#10b981" fill-opacity="0.10"/>`);
    extraSvg = `${scan.join('')}<circle cx="920" cy="120" r="250" fill="#10b981" fill-opacity="0.14"/>`;
  } else if (bannerId === 'loss-landscape') {
    const rings = [70, 130, 190, 260, 340, 430].map(
      (r, idx) => `<ellipse cx="940" cy="145" rx="${r * 1.4}" ry="${r * 0.78}" fill="none" stroke="${idx % 2 === 0 ? '#f97316' : '#ef4444'}" stroke-opacity="0.22" stroke-width="2"/>`,
    );
    extraSvg = `<circle cx="940" cy="145" r="180" fill="#facc15" fill-opacity="0.12"/>${rings.join('')}`;
  } else if (bannerId === 'aurora-wave') {
    extraSvg = `<defs><linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981" stop-opacity="0.22"/><stop offset="50%" stop-color="#06b6d4" stop-opacity="0.22"/><stop offset="100%" stop-color="#7c3aed" stop-opacity="0.22"/></linearGradient></defs><rect width="${w}" height="${ht}" fill="url(#au)"/><circle cx="880" cy="100" r="260" fill="#2dd4bf" fill-opacity="0.14"/>`;
  } else if (bannerId === 'pixel-sunset') {
    extraSvg = `<defs><linearGradient id="ps" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4c1d95" stop-opacity="0.30"/><stop offset="45%" stop-color="#be185d" stop-opacity="0.24"/><stop offset="80%" stop-color="#ea580c" stop-opacity="0.20"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0.24"/></linearGradient></defs><rect width="${w}" height="${ht}" fill="url(#ps)"/><circle cx="920" cy="270" r="120" fill="#fde047" fill-opacity="0.22"/>`;
  }

  try {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${ht}"><rect width="${w}" height="${ht}" fill="#161322"/>${extraSvg}</svg>`;
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    const uri = `data:image/png;base64,${png.toString('base64')}`;
    bannerBackdropCache.set(bannerId, uri);
    return { uri, accent: meta.accent, titlebarGrad: meta.titlebar };
  } catch {
    bannerBackdropCache.set(bannerId, null);
    return { uri: null, accent: meta.accent, titlebarGrad: meta.titlebar };
  }
}

let bgPngCache: Buffer | null = null;
async function getDotGridBackground(): Promise<Buffer> {
  if (bgPngCache) return bgPngCache;
  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <pattern id="dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
        <rect x="11" y="11" width="2" height="2" fill="#28233c"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="#0e0c16"/>
    <rect width="1200" height="630" fill="url(#dots)"/>
  </svg>`;
  bgPngCache = await sharp(Buffer.from(bgSvg)).png().toBuffer();
  return bgPngCache;
}

export async function renderOgCardPng(spec: OgCardSpec): Promise<Buffer> {
  const thumb = spec.mediaFile ? await getMediaThumbDataUri(spec.mediaFile) : null;
  const cacheHash = crypto
    .createHash('sha1')
    .update(JSON.stringify({ v: LAYOUT_VERSION, spec, mtime: thumb?.mtime ?? 0 }))
    .digest('hex');

  const cacheFile = path.join(OG_CACHE_DIR, `${cacheHash}.png`);
  if (fs.existsSync(cacheFile)) {
    return fs.readFileSync(cacheFile);
  }

  const avatarUri = await getAvatarDataUri();
  const starUri = pixelStarDataUri('#ff4d9a', 3);
  const darkStarUri = pixelStarDataUri('#1b1724', 2);
  const sparklesUri = pixelSparklesDataUri();

  const accent = spec.accentColor ?? DEFAULT_ACCENT;
  const titlebarGrad = spec.titlebarGradient ?? DEFAULT_TITLEBAR_GRAD;
  const secondStatAccent = accent.toLowerCase() === '#6d8bff' ? '#ff4d9a' : '#6d8bff';

  const cleanTitle = sanitizeOgText(spec.title) || 'simplicity.pt';
  const cleanSubtitle = spec.subtitle ? sanitizeOgText(spec.subtitle) : '';
  const hasRightPanel = Boolean(thumb || (spec.statsBox && spec.statsBox.length > 0));
  const tLen = cleanTitle.length;
  const usePixelHeading = tLen <= 22;
  const titleFontSize = usePixelHeading ? 78 : tLen <= 42 ? 52 : tLen <= 68 ? 44 : 38;
  const subText = cleanSubtitle ? truncateText(cleanSubtitle, hasRightPanel ? 120 : 160) : '';

  const chipsRowChildren: VNode[] = [
    h('img', { width: '34px', height: '34px', marginRight: '12px', flexShrink: 0 }, undefined, { src: sparklesUri }),
    h(
      'div',
      {
        fontFamily: F_MONO,
        fontSize: '18px',
        fontWeight: 700,
        color: accent,
        backgroundColor: hexToRgba(accent, 0.16),
        border: `2px solid ${accent}`,
        padding: '5px 14px',
        lineHeight: 1.2,
      },
      sanitizeOgText(spec.chipPrimary),
    ),
  ];

  if (spec.chipSecondary) {
    chipsRowChildren.push(
      h(
        'div',
        {
          fontFamily: F_MONO,
          fontSize: '17px',
          fontWeight: 500,
          color: '#ece8f6',
          backgroundColor: '#1c1830',
          border: '2px solid #ece8f6',
          padding: '5px 14px',
          marginLeft: '12px',
          lineHeight: 1.2,
        },
        truncateText(sanitizeOgText(spec.chipSecondary), 44),
      ),
    );
  }

  let rightPanel: VNode | null = null;
  if (thumb) {
    rightPanel = h(
      'div',
      {
        marginLeft: '30px',
        padding: '7px',
        backgroundColor: '#1c1830',
        border: '3px solid #ece8f6',
        boxShadow: '5px 5px 0 #6d8bff',
        flexShrink: 0,
        alignSelf: 'center',
      },
      [h('img', { width: '264px', height: '190px', objectFit: 'cover', border: '2px solid #ece8f6' }, undefined, { src: thumb.uri })],
    );
  } else if (spec.statsBox && spec.statsBox.length > 0) {
    rightPanel = h(
      'div',
      {
        flexDirection: 'column',
        marginLeft: '32px',
        width: '248px',
        flexShrink: 0,
        alignSelf: 'center',
      },
      spec.statsBox.map((st, idx) =>
        h(
          'div',
          {
            flexDirection: 'column',
            backgroundColor: '#1c1830',
            border: '2px solid #ece8f6',
            borderLeft: idx === 0 ? `6px solid ${accent}` : `6px solid ${secondStatAccent}`,
            padding: '10px 16px',
            marginTop: idx === 0 ? '0px' : '12px',
          },
          [
            h(
              'div',
              { fontFamily: F_HANDJET, fontSize: '38px', fontWeight: 700, color: '#ece8f6', lineHeight: 1 },
              sanitizeOgText(st.val),
            ),
            h(
              'div',
              { fontFamily: F_GOLOS, fontSize: '15px', color: '#9c95ad', marginTop: '4px', lineHeight: 1.2 },
              sanitizeOgText(st.lbl),
            ),
          ],
        ),
      ),
    );
  }

  const brandName = 'simplicity.pt';

  const footerRightChildren: VNode[] = [];
  if (avatarUri) {
    footerRightChildren.push(
      h('img', { width: '32px', height: '32px', border: '2px solid #ece8f6', marginRight: '10px' }, undefined, {
        src: avatarUri,
      }),
    );
  }
  footerRightChildren.push(
    h(
      'div',
      {
        fontFamily: F_MONO,
        fontSize: '17px',
        fontWeight: 500,
        color: '#9c95ad',
      },
      sanitizeOgText(spec.footerMeta),
    ),
  );

  const root = h(
    'div',
    {
      width: '1200px',
      height: '630px',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: '8px',
      paddingRight: '8px',
    },
    [
      // Само окно строго 1112×544 (+ 8px жёсткая тень вправо-вниз)
      h(
        'div',
        {
          width: '1112px',
          height: '544px',
          flexDirection: 'column',
          backgroundColor: '#161322',
          border: '3px solid #ece8f6',
          boxShadow: `8px 8px 0 ${accent}`,
        },
        [
          // Шапка окна с фирменным градиентом
          h(
            'div',
            {
              height: '52px',
              padding: '0 14px 0 22px',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundImage: titlebarGrad,
              borderBottom: '3px solid #ece8f6',
            },
            [
              h(
                'div',
                {
                  fontFamily: F_HANDJET,
                  fontSize: '27px',
                  fontWeight: 700,
                  color: '#ffffff',
                  letterSpacing: '0.02em',
                },
                truncateText(sanitizeOgText(spec.winTitle), 64),
              ),
              winButtonsVNode(),
            ],
          ),

          // Тело окна
          h(
            'div',
            {
              flex: 1,
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '28px 40px 26px',
            },
            [
              // Верхняя строка: звёздочки + чипы
              h('div', { alignItems: 'center' }, chipsRowChildren),

              // Центральная часть: заголовок + описание (+ правая карточка/превью при наличии)
              h(
                'div',
                {
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
                [
                  h(
                    'div',
                    {
                      flex: 1,
                      flexDirection: 'column',
                      paddingRight: hasRightPanel ? '12px' : '0px',
                    },
                    [
                      h(
                        'div',
                        {
                          fontFamily: usePixelHeading ? F_HANDJET : F_GOLOS,
                          fontSize: `${titleFontSize}px`,
                          fontWeight: 700,
                          color: '#ece8f6',
                          lineHeight: usePixelHeading ? 1.0 : 1.12,
                          letterSpacing: usePixelHeading ? '0.01em' : '-0.02em',
                        },
                        truncateText(cleanTitle, 96),
                      ),
                      ...(subText
                        ? [
                            h(
                              'div',
                              {
                                fontFamily: F_GOLOS,
                                fontSize: '22px',
                                fontWeight: 400,
                                color: '#9c95ad',
                                lineHeight: 1.38,
                                marginTop: '14px',
                              },
                              subText,
                            ),
                          ]
                        : []),
                    ],
                  ),
                  ...(rightPanel ? [rightPanel] : []),
                ],
              ),

              // Нижний статус-бар карточки
              h(
                'div',
                {
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '18px',
                  borderTop: '2px solid #2e2946',
                },
                [
                  h('div', { alignItems: 'center' }, [
                    h('img', { width: '28px', height: '28px', marginRight: '10px' }, undefined, { src: starUri }),
                    h(
                      'div',
                      {
                        fontFamily: F_HANDJET,
                        fontSize: '34px',
                        fontWeight: 700,
                        color: '#ece8f6',
                        lineHeight: 1,
                      },
                      brandName,
                    ),
                    h('div', {
                      width: '13px',
                      height: '26px',
                      backgroundColor: accent,
                      marginLeft: '9px',
                    }),
                  ]),
                  h('div', { alignItems: 'center' }, footerRightChildren),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );

  const fgSvg = await satori(root as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: loadFonts(),
  });

  const bgBuf = await getDotGridBackground();
  const fgBuf = await sharp(Buffer.from(fgSvg)).png().toBuffer();
  const finalPng = await sharp(bgBuf)
    .composite([{ input: fgBuf, top: 0, left: 0 }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  try {
    fs.mkdirSync(OG_CACHE_DIR, { recursive: true });
    fs.writeFileSync(cacheFile, finalPng);
  } catch {
    // если файловая система в песочнице/контейнере недоступна на запись — просто отдаём из памяти
  }

  return finalPng;
}

export async function renderProfileOgCardPng(spec: ProfileOgCardSpec): Promise<Buffer> {
  const cleanUser = sanitizeOgText(spec.username) || 'user';
  const cleanName = sanitizeOgText(spec.displayName) || cleanUser;
  const cleanBio = sanitizeOgText(spec.bio);
  const cleanRank = sanitizeOgText(spec.rank) || 'Участник';
  const cleanKaggle = sanitizeOgText(spec.kaggleUsername);
  const cleanTitleName = spec.titleName ? sanitizeOgText(spec.titleName) : '';

  const cacheHash = crypto
    .createHash('sha1')
    .update(
      JSON.stringify({
        v: LAYOUT_VERSION,
        kind: 'profile-pixel-titles',
        username: cleanUser,
        displayName: cleanName,
        bio: cleanBio,
        level: spec.level,
        rank: cleanRank,
        rankImgPath: spec.rankImgPath ?? '',
        xp: spec.xp,
        streakCurrent: spec.streakCurrent,
        streakBest: spec.streakBest,
        solvedBank: spec.solvedBank,
        totalBank: spec.totalBank,
        solvedNumpy100: spec.solvedNumpy100,
        solvedPandas100: spec.solvedPandas100,
        doneLessons: spec.doneLessons,
        publishedLessons: spec.publishedLessons,
        friendsCount: spec.friendsCount,
        followersCount: spec.followersCount,
        kaggleUsername: cleanKaggle,
        frameId: spec.frameId,
        titleId: spec.titleId,
        titleName: cleanTitleName,
        bannerId: spec.bannerId,
        localAvatarPath: spec.localAvatarPath ?? '',
        localAvatarUpdatedAt: spec.localAvatarUpdatedAt ?? 0,
        remoteAvatarUrl: spec.remoteAvatarUrl ?? '',
      }),
    )
    .digest('hex');

  const cacheFile = path.join(OG_CACHE_DIR, `${cacheHash}.png`);
  if (fs.existsSync(cacheFile)) {
    return fs.readFileSync(cacheFile);
  }

  const [avatarUri, rankUri, banner, frameUri] = await Promise.all([
    resolveProfileAvatarDataUri(spec.localAvatarPath, spec.remoteAvatarUrl),
    getProfileArtDataUri(spec.rankImgPath),
    getBannerBackdropUri(spec.bannerId),
    spec.frameId !== 'none' && VALID_FRAME_IDS.has(spec.frameId)
      ? getProfileArtDataUri(`frames/${spec.frameId}.png`)
      : null,
  ]);

  const avatarSize = frameUri ? '152px' : '164px';
  const titleStyle = TITLE_STYLES[spec.titleId] ?? TITLE_STYLES.none;
  const accent = banner.accent;
  const starUri = pixelStarDataUri('#ff4d9a', 3);

  const initialChar = (Array.from(cleanName.trim())[0] || Array.from(cleanUser)[0] || '?').toUpperCase();
  const avatarInner: VNode = avatarUri
    ? h('img', { width: avatarSize, height: avatarSize, border: '2px solid #ece8f6' }, undefined, { src: avatarUri })
    : h(
        'div',
        {
          width: avatarSize,
          height: avatarSize,
          backgroundColor: '#1c1830',
          border: '2px solid #ece8f6',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: F_HANDJET,
          fontSize: '84px',
          fontWeight: 700,
          color: accent,
          lineHeight: 1,
        },
        initialChar,
      );

  const avatarColumn = h(
    'div',
    {
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: '28px',
      ...(frameUri
        ? { position: 'relative', width: '208px', height: '208px' }
        : {
            padding: '8px',
            backgroundImage: 'linear-gradient(135deg, #2b2442, #1c1830)',
            border: '3px solid #ece8f6',
            boxShadow: '5px 5px 0 #1b1724',
          }),
    },
    [
      avatarInner,
      ...(frameUri
        ? [h('img', { position: 'absolute', top: 0, left: 0, width: '208px', height: '208px' }, undefined, { src: frameUri })]
        : []),
    ],
  );

  const badgeChips: VNode[] = [];
  if (spec.titleId !== 'none' && cleanTitleName) {
    badgeChips.push(
      h(
        'div',
        {
          backgroundImage: titleStyle.grad,
          border: `2px solid ${titleStyle.border}`,
          padding: '5px 12px',
          alignItems: 'center',
          marginRight: '10px',
        },
        [
          h('img', { width: '18px', height: '18px', marginRight: '7px' }, undefined, {
            src: pixelIconDataUri(TITLE_MAP[spec.titleId]?.icon ?? 'star', titleStyle.iconColor),
          }),
          h(
            'div',
            {
              fontFamily: F_MONO,
              fontSize: '16px',
              fontWeight: 700,
              color: titleStyle.text,
              lineHeight: 1.15,
            },
            truncateText(cleanTitleName, 28),
          ),
        ],
      ),
    );
  }
  if (cleanKaggle) {
    badgeChips.push(
      h(
        'div',
        {
          backgroundColor: '#102438',
          border: '2px solid #20beff',
          padding: '5px 12px',
          alignItems: 'center',
        },
        [
          h('img', { width: '16px', height: '16px', marginRight: '7px' }, undefined, {
            src: pixelIconDataUri('kaggle', '#20beff'),
          }),
          h(
            'div',
            {
              fontFamily: F_MONO,
              fontSize: '15px',
              fontWeight: 700,
              color: '#7dd3fc',
              lineHeight: 1.15,
            },
            `@${truncateText(cleanKaggle, 22)}`,
          ),
        ],
      ),
    );
  }

  const usePixelName = cleanName.length <= 16;
  const nameFontSize = usePixelName ? 56 : cleanName.length <= 26 ? 40 : 32;

  const statsStripItems: VNode[] = [];
  if (rankUri) {
    statsStripItems.push(
      h('img', { width: '28px', height: '28px', marginRight: '8px' }, undefined, { src: rankUri }),
    );
  }
  statsStripItems.push(
    h(
      'div',
      {
        fontFamily: F_MONO,
        fontSize: '17px',
        fontWeight: 700,
        color: '#ece8f6',
      },
      `Ур. ${spec.level} · ${cleanRank} · ${spec.xp} XP`,
    ),
  );
  if (spec.streakCurrent > 0) {
    statsStripItems.push(
      h(
        'div',
        {
          marginLeft: '14px',
          paddingLeft: '14px',
          borderLeft: '2px solid #3c345a',
          alignItems: 'center',
        },
        [
          h('img', { width: '16px', height: '16px', marginRight: '6px' }, undefined, {
            src: pixelIconDataUri('flame', '#facc15'),
          }),
          h(
            'div',
            {
              fontFamily: F_MONO,
              fontSize: '16px',
              fontWeight: 700,
              color: '#facc15',
            },
            `серия ${spec.streakCurrent} дн.`,
          ),
        ],
      ),
    );
  } else {
    statsStripItems.push(
      h(
        'div',
        {
          marginLeft: '14px',
          paddingLeft: '14px',
          borderLeft: '2px solid #3c345a',
          fontFamily: F_MONO,
          fontSize: '16px',
          fontWeight: 500,
          color: '#a8a1b8',
        },
        `уроков ${spec.doneLessons}/${spec.publishedLessons}`,
      ),
    );
  }

  const infoColumn = h(
    'div',
    {
      flex: 1,
      flexDirection: 'column',
      justifyContent: 'center',
    },
    [
      h('div', { alignItems: 'baseline', flexWrap: 'wrap' }, [
        h(
          'div',
          {
            fontFamily: usePixelName ? F_HANDJET : F_GOLOS,
            fontSize: `${nameFontSize}px`,
            fontWeight: 700,
            color: '#ece8f6',
            lineHeight: 1.05,
            marginRight: '14px',
          },
          truncateText(cleanName, 30),
        ),
        h(
          'div',
          {
            fontFamily: F_MONO,
            fontSize: '17px',
            fontWeight: 700,
            color: '#a8a1b8',
            backgroundColor: 'rgba(28, 24, 48, 0.9)',
            border: '2px solid #433c63',
            padding: '4px 10px',
          },
          `@${truncateText(cleanUser, 24)}`,
        ),
      ]),

      ...(badgeChips.length > 0
        ? [h('div', { alignItems: 'center', marginTop: '10px' }, badgeChips)]
        : []),

      h(
        'div',
        {
          alignItems: 'center',
          marginTop: '12px',
          backgroundColor: 'rgba(22, 19, 34, 0.85)',
          border: '2px solid #3c345a',
          padding: '7px 12px',
          alignSelf: 'flex-start',
        },
        statsStripItems,
      ),

      ...(cleanBio
        ? [
            h(
              'div',
              {
                fontFamily: F_GOLOS,
                fontSize: '18px',
                color: '#b8b1c8',
                marginTop: '10px',
                lineHeight: 1.3,
              },
              truncateText(cleanBio, 72),
            ),
          ]
        : []),
    ],
  );

  const progressCardsData = [
    {
      label: 'Банк задач',
      solved: spec.solvedBank,
      total: Math.max(1, spec.totalBank),
      color: '#ff4d9a',
    },
    {
      label: 'NumPy 100',
      solved: spec.solvedNumpy100,
      total: 100,
      color: '#a855f7',
    },
    {
      label: 'Pandas 100',
      solved: spec.solvedPandas100,
      total: 100,
      color: '#38bdf8',
    },
  ];

  const progressRow = h(
    'div',
    {
      width: '100%',
      alignItems: 'stretch',
    },
    progressCardsData.map((card, idx) => {
      const pct = Math.max(0, Math.min(100, Math.round((card.solved / card.total) * 100)));
      return h(
        'div',
        {
          flex: 1,
          flexDirection: 'column',
          backgroundColor: 'rgba(22, 19, 34, 0.92)',
          border: '2px solid #4d456f',
          borderLeft: `5px solid ${card.color}`,
          padding: '10px 14px',
          marginLeft: idx === 0 ? '0px' : '14px',
        },
        [
          h('div', { alignItems: 'baseline', justifyContent: 'space-between' }, [
            h(
              'div',
              {
                fontFamily: F_MONO,
                fontSize: '15px',
                fontWeight: 700,
                color: '#c4bdd4',
              },
              card.label,
            ),
            h(
              'div',
              {
                fontFamily: F_HANDJET,
                fontSize: '30px',
                fontWeight: 700,
                color: '#ece8f6',
                lineHeight: 1,
              },
              `${card.solved}/${card.total}`,
            ),
          ]),
          h(
            'div',
            {
              width: '100%',
              height: '8px',
              backgroundColor: '#0e0c16',
              border: '1px solid #433c63',
              marginTop: '8px',
            },
            pct > 0
              ? [
                  h('div', {
                    width: `${pct}%`,
                    height: '100%',
                    backgroundColor: card.color,
                  }),
                ]
              : [],
          ),
        ],
      );
    }),
  );

  const socialBits: string[] = [];
  if (spec.friendsCount > 0) socialBits.push(`${spec.friendsCount} др.`);
  if (spec.followersCount > 0) socialBits.push(`${spec.followersCount} подп.`);
  const rightFooterText =
    socialBits.length > 0
      ? `${socialBits.join(' · ')} · simplicity.pt/u/${cleanUser}`
      : `simplicity.pt/u/${cleanUser}`;

  const root = h(
    'div',
    {
      width: '1200px',
      height: '630px',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: '8px',
      paddingRight: '8px',
    },
    [
      h(
        'div',
        {
          width: '1112px',
          height: '544px',
          flexDirection: 'column',
          backgroundColor: '#161322',
          border: '3px solid #ece8f6',
          boxShadow: `8px 8px 0 ${accent}`,
        },
        [
          h(
            'div',
            {
              height: '52px',
              padding: '0 14px 0 22px',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundImage: banner.titlebarGrad,
              borderBottom: '3px solid #ece8f6',
            },
            [
              h(
                'div',
                {
                  fontFamily: F_HANDJET,
                  fontSize: '27px',
                  fontWeight: 700,
                  color: '#ffffff',
                  letterSpacing: '0.02em',
                },
                truncateText(`profile.exe — @${cleanUser}`, 56),
              ),
              winButtonsVNode(),
            ],
          ),

          h(
            'div',
            {
              flex: 1,
              position: 'relative',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '24px 38px 22px',
              overflow: 'hidden',
            },
            [
              ...(banner.uri
                ? [
                    h(
                      'img',
                      {
                        position: 'absolute',
                        top: '0px',
                        left: '0px',
                        width: '1106px',
                        height: '486px',
                      },
                      undefined,
                      { src: banner.uri },
                    ),
                  ]
                : []),

              h('div', { alignItems: 'center', zIndex: 1 }, [avatarColumn, infoColumn]),
              h('div', { width: '100%', zIndex: 1 }, [progressRow]),

              h(
                'div',
                {
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '14px',
                  borderTop: '2px solid #2e2946',
                  zIndex: 1,
                },
                [
                  h('div', { alignItems: 'center' }, [
                    h('img', { width: '28px', height: '28px', marginRight: '10px' }, undefined, { src: starUri }),
                    h(
                      'div',
                      {
                        fontFamily: F_HANDJET,
                        fontSize: '34px',
                        fontWeight: 700,
                        color: '#ece8f6',
                        lineHeight: 1,
                      },
                      'simplicity.pt',
                    ),
                    h('div', {
                      width: '13px',
                      height: '26px',
                      backgroundColor: accent,
                      marginLeft: '9px',
                    }),
                  ]),
                  h(
                    'div',
                    {
                      fontFamily: F_MONO,
                      fontSize: '16px',
                      fontWeight: 500,
                      color: '#b8b1c8',
                    },
                    truncateText(rightFooterText, 48),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );

  const fgSvg = await satori(root as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: loadFonts(),
  });

  const bgBuf = await getDotGridBackground();
  const fgBuf = await sharp(Buffer.from(fgSvg)).png().toBuffer();
  const finalPng = await sharp(bgBuf)
    .composite([{ input: fgBuf, top: 0, left: 0 }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  try {
    fs.mkdirSync(OG_CACHE_DIR, { recursive: true });
    fs.writeFileSync(cacheFile, finalPng);
  } catch {}

  return finalPng;
}
