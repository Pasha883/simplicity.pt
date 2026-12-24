import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_DIR } from './content';
import { env, sessionSecret } from './env';
import { proxyFetch } from './proxy-fetch';
import {
  VALID_BANNER_IDS,
  VALID_FRAME_IDS,
  VALID_TITLE_IDS,
  type AvatarFrameId,
  type ProfileBannerId,
  type ProfileTitleId,
  type UserCosmetics,
} from './profile-cosmetics';
import { isValidThemePreference, type ThemePreference } from './themes';

export const USER_SESSION_COOKIE = 'sp_user_session';
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 дней
const MSK_TZ = 'Europe/Moscow';

const USERNAME_RE = /^[a-z0-9][a-z0-9_-]{2,23}$/;
const LESSON_KEY_RE = /^[a-z0-9-]+\/[a-z0-9-]+$/i;
const QUIZ_KEY_RE = /^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9_-]+$/i;
const TASK_ID_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/i;
const ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export class UserAuthError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface LessonProgressEntry {
  read?: boolean;
  progress?: number;
  pos?: number;
  updatedAt?: string;
}

export interface QuizAnswerEntry {
  chosen?: number;
  text?: string;
  done: boolean;
  ok: boolean;
}

export interface QuizProgressEntry {
  answers: Record<string, QuizAnswerEntry>;
  updatedAt?: string;
}

export interface TaskProgressEntry {
  solved?: boolean;
  attempts: number;
  lastOk?: boolean;
  chosen?: number;
  text?: string;
  code?: string;
  bookmarked?: boolean;
  solvedAt?: string;
  updatedAt?: string;
}

export interface UserProgressData {
  lessons: Record<string, LessonProgressEntry>;
  quizzes: Record<string, QuizProgressEntry>;
  tasks: Record<string, TaskProgressEntry>;
  weeklyGoal: number;
  lastLesson?: string;
  activityDays: string[];
}

export interface TelegramProfile {
  id: number;
  username?: string;
  firstName?: string;
  lastName?: string;
  photoUrl?: string;
  linkedAt: string;
}

export interface StackMoreLayersProfile {
  platformUserId: string;
  legacyUserId?: number;
  username?: string;
  displayName?: string;
  profileUrl?: string;
  linkedAt: string;
}

export interface KaggleProfile {
  username: string;
  profileUrl: string;
  verified: boolean;
  linkedAt: string;
}

export interface CustomAvatarMeta {
  file: string;
  updatedAt: number;
}

export interface UserRecord {
  id: string;
  username: string;
  displayName: string;
  publicProfile?: boolean;
  bio?: string;
  theme?: ThemePreference;
  cosmetics?: UserCosmetics;
  following?: string[];
  telegram?: TelegramProfile;
  sml?: StackMoreLayersProfile;
  kaggle?: KaggleProfile;
  customAvatar?: CustomAvatarMeta;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
  progress: UserProgressData;
}

export interface UserSessionSummary {
  id: string;
  username: string;
  displayName: string;
  publicProfile?: boolean;
  bio?: string;
  theme?: ThemePreference;
  cosmetics?: UserCosmetics;
  followingCount: number;
  avatarUrl?: string;
  hasCustomAvatar?: boolean;
  telegram?: TelegramProfile;
  sml?: StackMoreLayersProfile;
  kaggle?: KaggleProfile;
}

export function isUserPublic(user?: Pick<UserRecord, 'publicProfile'> | null): boolean {
  return Boolean(user && user.publicProfile !== false);
}

function normalizeBio(raw: unknown): string {
  const s = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(s).slice(0, 140).join('').trim();
}

interface UserIndex {
  usernames: Record<string, string>;
  telegram: Record<string, string>;
  sml: Record<string, string>;
}

export interface TelegramLoginPayload {
  id: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number | string;
  hash: string;
}

export interface ProgressPatch {
  lessons?: Record<string, LessonProgressEntry>;
  quizzes?: Record<string, QuizProgressEntry & { reset?: boolean }>;
  tasks?: Record<string, Partial<TaskProgressEntry> & { reset?: boolean }>;
  weeklyGoal?: number;
  lastLesson?: string;
}

export function usersDir(): string {
  const custom = env('USERS_DIR');
  return custom ? path.resolve(custom) : path.join(CONTENT_DIR, '.users');
}

export function avatarsDir(): string {
  return path.join(usersDir(), 'avatars');
}

function assertUserId(userId: string): void {
  if (!/^u_[a-f0-9]{12,32}$/.test(userId)) {
    throw new UserAuthError('Некорректный идентификатор пользователя', 400);
  }
}

export function avatarFilePath(userId: string): string {
  assertUserId(userId);
  return path.join(avatarsDir(), `${userId}.webp`);
}

export function telegramAvatarCachePath(userId: string): string {
  assertUserId(userId);
  return path.join(avatarsDir(), `${userId}.tg.webp`);
}

function removeTelegramAvatarCache(userId: string): void {
  try {
    fs.rmSync(telegramAvatarCachePath(userId), { force: true });
  } catch {}
}

export function resolveUserAvatarUrl(
  user?: Pick<UserRecord, 'id' | 'customAvatar' | 'telegram'> | null,
): string | undefined {
  if (!user) return undefined;
  if (user.customAvatar?.file) {
    return `/api/avatar/${user.id}?v=${user.customAvatar.updatedAt}`;
  }
  if (user.telegram?.photoUrl && /^https:\/\//i.test(user.telegram.photoUrl)) {
    const hash = crypto.createHash('sha1').update(user.telegram.photoUrl).digest('hex').slice(0, 10);
    return `/api/avatar/${user.id}?tg=${hash}`;
  }
  return undefined;
}

function indexPath(): string {
  return path.join(usersDir(), 'index.json');
}

function userFilePath(userId: string): string {
  if (!/^u_[a-f0-9]{12,32}$/.test(userId)) {
    throw new UserAuthError('Некорректный идентификатор пользователя', 400);
  }
  return path.join(usersDir(), `${userId}.json`);
}

function writeJsonAtomic(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function readIndex(): UserIndex {
  const file = indexPath();
  if (!fs.existsSync(file)) {
    return { usernames: {}, telegram: {}, sml: {} };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Partial<UserIndex>;
    return {
      usernames: raw.usernames && typeof raw.usernames === 'object' ? raw.usernames : {},
      telegram: raw.telegram && typeof raw.telegram === 'object' ? raw.telegram : {},
      sml: raw.sml && typeof raw.sml === 'object' ? raw.sml : {},
    };
  } catch {
    return { usernames: {}, telegram: {}, sml: {} };
  }
}

function readUserById(userId: string): UserRecord | null {
  try {
    const file = userFilePath(userId);
    if (!fs.existsSync(file)) return null;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as UserRecord;
    raw.progress = normalizeStoredProgress(raw.progress);
    return raw;
  } catch {
    return null;
  }
}

export function getUserById(userId: string): UserRecord | null {
  return readUserById(userId);
}

function normalizeStoredProgress(raw?: Partial<UserProgressData>): UserProgressData {
  const lessons: Record<string, LessonProgressEntry> = {};
  if (raw?.lessons && typeof raw.lessons === 'object') {
    for (const [k, v] of Object.entries(raw.lessons)) {
      if (!LESSON_KEY_RE.test(k) || !v || typeof v !== 'object') continue;
      lessons[k] = {
        read: Boolean(v.read),
        progress: clampProgress(v.progress),
        pos: typeof v.pos === 'number' && Number.isFinite(v.pos) ? Math.max(0, Math.floor(v.pos)) : undefined,
        updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : undefined,
      };
    }
  }

  const quizzes: Record<string, QuizProgressEntry> = {};
  if (raw?.quizzes && typeof raw.quizzes === 'object') {
    for (const [k, v] of Object.entries(raw.quizzes)) {
      if (!QUIZ_KEY_RE.test(k) || !v || typeof v !== 'object') continue;
      quizzes[k] = {
        answers: sanitizeQuizAnswers(v.answers),
        updatedAt: typeof v.updatedAt === 'string' ? v.updatedAt : undefined,
      };
    }
  }

  const tasks: Record<string, TaskProgressEntry> = {};
  if (raw?.tasks && typeof raw.tasks === 'object') {
    let count = 0;
    for (const [k, v] of Object.entries(raw.tasks)) {
      if (count >= 300) break;
      if (!TASK_ID_RE.test(k)) continue;
      const clean = sanitizeTaskEntry(v);
      if (!clean) continue;
      tasks[k] = clean;
      count += 1;
    }
  }

  const days = Array.isArray(raw?.activityDays)
    ? [...new Set(raw.activityDays.filter((d) => typeof d === 'string' && ISO_DAY_RE.test(d)))].sort().slice(-365)
    : [];

  return {
    lessons,
    quizzes,
    tasks,
    weeklyGoal: clampWeeklyGoal(raw?.weeklyGoal),
    lastLesson: typeof raw?.lastLesson === 'string' && LESSON_KEY_RE.test(raw.lastLesson) ? raw.lastLesson : undefined,
    activityDays: days,
  };
}

function clampWeeklyGoal(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return 5;
  return Math.max(1, Math.min(30, Math.round(n)));
}

function sanitizeTaskEntry(raw: unknown): TaskProgressEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<TaskProgressEntry>;
  const attempts =
    typeof item.attempts === 'number' && Number.isFinite(item.attempts)
      ? Math.max(0, Math.min(999, Math.floor(item.attempts)))
      : 0;
  const clean: TaskProgressEntry = {
    attempts,
    ...(item.solved ? { solved: true } : {}),
    ...(typeof item.lastOk === 'boolean' ? { lastOk: item.lastOk } : {}),
    ...(typeof item.chosen === 'number' && Number.isFinite(item.chosen)
      ? { chosen: Math.max(0, Math.min(20, Math.floor(item.chosen))) }
      : {}),
    ...(typeof item.text === 'string' && item.text ? { text: item.text.slice(0, 64) } : {}),
    ...(item.bookmarked ? { bookmarked: true } : {}),
    ...(typeof item.solvedAt === 'string' && item.solvedAt ? { solvedAt: item.solvedAt } : {}),
    ...(typeof item.updatedAt === 'string' && item.updatedAt ? { updatedAt: item.updatedAt } : {}),
  };
  return clean;
}

function clampProgress(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function sanitizeQuizAnswers(raw: unknown): Record<string, QuizAnswerEntry> {
  const out: Record<string, QuizAnswerEntry> = {};
  if (!raw || typeof raw !== 'object') return out;
  let count = 0;
  for (const [qIdx, ans] of Object.entries(raw as Record<string, unknown>)) {
    if (count++ >= 50) break;
    if (!/^\d{1,3}$/.test(qIdx) || !ans || typeof ans !== 'object') continue;
    const item = ans as Partial<QuizAnswerEntry>;
    const clean: QuizAnswerEntry = {
      done: Boolean(item.done),
      ok: Boolean(item.ok),
    };
    if (typeof item.chosen === 'number' && Number.isFinite(item.chosen)) {
      clean.chosen = Math.max(0, Math.min(20, Math.floor(item.chosen)));
    }
    if (typeof item.text === 'string') {
      clean.text = item.text.slice(0, 64);
    }
    out[qIdx] = clean;
  }
  return out;
}

export function toUserSummary(user: UserRecord): UserSessionSummary {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    publicProfile: isUserPublic(user),
    ...(user.bio ? { bio: user.bio } : {}),
    ...(user.theme && isValidThemePreference(user.theme) ? { theme: user.theme } : {}),
    ...(user.cosmetics ? { cosmetics: user.cosmetics } : {}),
    followingCount: Array.isArray(user.following) ? user.following.length : 0,
    avatarUrl: resolveUserAvatarUrl(user),
    hasCustomAvatar: Boolean(user.customAvatar?.file),
    telegram: user.telegram,
    sml: user.sml,
    ...(user.kaggle ? { kaggle: user.kaggle } : {}),
  };
}

// ---------- Криптография: сессионные cookies ----------

export function createUserSession(userId: string): { value: string; maxAge: number } {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${userId}.${exp}`;
  const sig = crypto.createHmac('sha256', sessionSecret()).update(`user:${payload}`).digest('hex');
  return { value: `${payload}.${sig}`, maxAge: SESSION_MAX_AGE };
}

export function verifyUserSessionToken(token?: string): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expStr, sig] = parts;
  if (!userId || !expStr || !sig) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) return null;
  const expected = crypto.createHmac('sha256', sessionSecret()).update(`user:${userId}.${expStr}`).digest('hex');
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) return null;
  } catch {
    return null;
  }
  return userId;
}

export function getUserBySession(token?: string): UserRecord | null {
  const userId = verifyUserSessionToken(token);
  if (!userId) return null;
  return readUserById(userId);
}

// ---------- Профиль ----------

function validateDisplayName(raw: string | undefined, fallback: string): string {
  const clean = (raw ?? '').trim().slice(0, 40);
  return clean || fallback;
}

function createUserId(): string {
  return `u_${crypto.randomBytes(10).toString('hex')}`;
}

export function updateUserProfile(
  userId: string,
  patch: {
    displayName?: string;
    username?: string;
    publicProfile?: boolean;
    bio?: string;
    theme?: ThemePreference | string;
  },
): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  let indexChanged = false;
  let index: UserIndex | null = null;

  if (patch.username !== undefined) {
    const nextUsername = patch.username.trim().replace(/^@+/, '').toLowerCase();
    if (!USERNAME_RE.test(nextUsername)) {
      throw new UserAuthError(
        'Юзернейм: 3–24 символа (латиница, цифры, _ и -, начинается с буквы или цифры)',
        400,
      );
    }
    if (nextUsername !== user.username) {
      index = readIndex();
      if (index.usernames[nextUsername] && index.usernames[nextUsername] !== user.id) {
        throw new UserAuthError('Этот юзернейм уже занят', 409);
      }
      if (index.usernames[user.username] === user.id) {
        delete index.usernames[user.username];
      }
      index.usernames[nextUsername] = user.id;
      user.username = nextUsername;
      indexChanged = true;
    }
  }

  if (patch.displayName !== undefined) {
    user.displayName = validateDisplayName(patch.displayName, user.username);
  }
  if (patch.publicProfile !== undefined) {
    user.publicProfile = Boolean(patch.publicProfile);
  }
  if (patch.bio !== undefined) {
    const cleanBio = normalizeBio(patch.bio);
    if (cleanBio) user.bio = cleanBio;
    else delete user.bio;
  }
  if (patch.theme !== undefined) {
    const nextTheme = String(patch.theme).trim().toLowerCase();
    if (!isValidThemePreference(nextTheme)) {
      throw new UserAuthError('Неизвестная тема оформления', 400);
    }
    user.theme = nextTheme;
  }

  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  if (indexChanged && index) {
    writeJsonAtomic(indexPath(), index);
  }
  return user;
}

/** Сохраняет кастомную аватарку (WebP) пользователя в защищённую папку .users/avatars. */
export function saveUserCustomAvatar(userId: string, webpBuf: Buffer): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  const dir = avatarsDir();
  fs.mkdirSync(dir, { recursive: true });
  const target = avatarFilePath(user.id);
  const tmp = `${target}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
  fs.writeFileSync(tmp, webpBuf);
  fs.renameSync(tmp, target);

  const now = Date.now();
  user.customAvatar = {
    file: `${user.id}.webp`,
    updatedAt: now,
  };
  user.updatedAt = new Date(now).toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

/** Сбрасывает кастомную аватарку пользователя. */
export function clearUserCustomAvatar(userId: string): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  fs.rmSync(avatarFilePath(user.id), { force: true });
  delete user.customAvatar;
  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

// ---------- Telegram Login Widget ----------

export function getTelegramConfig(): { enabled: boolean; botUsername: string | null; botId: string | null } {
  const token = env('TELEGRAM_BOT_TOKEN')?.trim();
  const username = env('TELEGRAM_BOT_USERNAME')?.trim().replace(/^@/, '') || null;
  const rawId = token && token.includes(':') ? token.split(':')[0].trim() : '';
  const botId = /^\d+$/.test(rawId) ? rawId : null;
  return {
    enabled: Boolean(token && username && botId),
    botUsername: username,
    botId,
  };
}

export function verifyTelegramPayload(payload: TelegramLoginPayload): {
  id: number;
  firstName?: string;
  lastName?: string;
  username?: string;
  photoUrl?: string;
} {
  const botToken = env('TELEGRAM_BOT_TOKEN')?.trim();
  if (!botToken) {
    throw new UserAuthError('Вход через Telegram пока не настроен на сервере', 503);
  }

  const idNum = Number(payload.id);
  const authDate = Number(payload.auth_date);
  const hash = String(payload.hash ?? '').toLowerCase();

  if (!Number.isSafeInteger(idNum) || idNum <= 0 || !Number.isFinite(authDate) || !/^[a-f0-9]{64}$/.test(hash)) {
    throw new UserAuthError('Некорректные данные авторизации Telegram', 400);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - authDate > 86400 || authDate - nowSec > 300) {
    throw new UserAuthError('Сессия Telegram устарела, войдите ещё раз', 401);
  }

  const pairs: Array<[string, string]> = [];
  const allowedKeys = ['auth_date', 'first_name', 'id', 'last_name', 'photo_url', 'username'] as const;
  for (const key of allowedKeys) {
    const val = payload[key];
    if (val !== undefined && val !== null && String(val) !== '') {
      pairs.push([key, String(val)]);
    }
  }
  pairs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const checkString = pairs.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = crypto.createHash('sha256').update(botToken).digest();
  const expectedHash = crypto.createHmac('sha256', secretKey).update(checkString).digest('hex');

  if (!crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'))) {
    throw new UserAuthError('Подпись Telegram не прошла проверку', 401);
  }

  return {
    id: idNum,
    firstName: payload.first_name ? String(payload.first_name).slice(0, 64) : undefined,
    lastName: payload.last_name ? String(payload.last_name).slice(0, 64) : undefined,
    username: payload.username ? String(payload.username).slice(0, 40) : undefined,
    photoUrl: payload.photo_url ? String(payload.photo_url).slice(0, 300) : undefined,
  };
}

function pickUniqueUsername(index: UserIndex, rawCandidate: string): string {
  const baseClean = rawCandidate
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
    .slice(0, 18);
  const base = baseClean.length >= 3 && /^[a-z0-9]/.test(baseClean) ? baseClean : `tg_${baseClean || 'user'}`;
  if (!index.usernames[base] && USERNAME_RE.test(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base.slice(0, 20)}_${i}`;
    if (!index.usernames[candidate] && USERNAME_RE.test(candidate)) return candidate;
  }
  return `tg_${crypto.randomBytes(4).toString('hex')}`;
}

function pickLaterIso(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return b > a ? b : a;
}

/** Монотонно объединяет прогресс двух аккаунтов при связывании провайдеров. */
export function mergeProgressData(target: UserProgressData, source: UserProgressData): UserProgressData {
  const lessons: Record<string, LessonProgressEntry> = { ...target.lessons };
  for (const [k, src] of Object.entries(source.lessons)) {
    const prev = lessons[k];
    if (!prev) {
      lessons[k] = { ...src };
      continue;
    }
    const read = Boolean(prev.read || src.read);
    const progress = Math.max(prev.progress ?? 0, src.progress ?? 0, read ? 100 : 0);
    const updatedAt = pickLaterIso(prev.updatedAt, src.updatedAt);
    let pos: number | undefined;
    if (prev.pos !== undefined && src.pos !== undefined) {
      pos = src.updatedAt && (!prev.updatedAt || src.updatedAt > prev.updatedAt) ? src.pos : prev.pos;
    } else {
      pos = prev.pos ?? src.pos;
    }
    lessons[k] = {
      read,
      progress,
      ...(pos !== undefined ? { pos } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    };
  }

  const quizzes: Record<string, QuizProgressEntry> = {};
  for (const [k, prev] of Object.entries(target.quizzes)) {
    quizzes[k] = { answers: { ...prev.answers }, ...(prev.updatedAt ? { updatedAt: prev.updatedAt } : {}) };
  }
  for (const [k, src] of Object.entries(source.quizzes)) {
    const prev = quizzes[k];
    if (!prev) {
      quizzes[k] = { answers: { ...src.answers }, ...(src.updatedAt ? { updatedAt: src.updatedAt } : {}) };
      continue;
    }
    const mergedAnswers: Record<string, QuizAnswerEntry> = { ...prev.answers };
    const srcNewer = Boolean(src.updatedAt && (!prev.updatedAt || src.updatedAt > prev.updatedAt));
    for (const [qIdx, ans] of Object.entries(src.answers)) {
      const old = mergedAnswers[qIdx];
      if (
        !old ||
        (!old.done && ans.done) ||
        (old.done && ans.done && !old.ok && ans.ok) ||
        (old.done === ans.done && old.ok === ans.ok && srcNewer)
      ) {
        mergedAnswers[qIdx] = { ...ans };
      }
    }
    const updatedAt = pickLaterIso(prev.updatedAt, src.updatedAt);
    quizzes[k] = {
      answers: mergedAnswers,
      ...(updatedAt ? { updatedAt } : {}),
    };
  }

  const tasks: Record<string, TaskProgressEntry> = {};
  for (const [k, prev] of Object.entries(target.tasks ?? {})) {
    tasks[k] = { ...prev };
  }
  for (const [k, src] of Object.entries(source.tasks ?? {})) {
    const prev = tasks[k];
    if (!prev) {
      tasks[k] = { ...src };
      continue;
    }
    const solved = Boolean(prev.solved || src.solved);
    const attempts = Math.max(prev.attempts ?? 0, src.attempts ?? 0);
    const bookmarked = Boolean(prev.bookmarked || src.bookmarked);
    const srcNewer = Boolean(src.updatedAt && (!prev.updatedAt || src.updatedAt > prev.updatedAt));
    const preferSrcOutcome = (src.solved && !prev.solved) || (!(prev.solved && !src.solved) && srcNewer);
    const outcomeSource = preferSrcOutcome ? src : prev;
    const solvedAt =
      prev.solvedAt && src.solvedAt
        ? prev.solvedAt < src.solvedAt
          ? prev.solvedAt
          : src.solvedAt
        : (prev.solvedAt ?? src.solvedAt);
    const updatedAt = pickLaterIso(prev.updatedAt, src.updatedAt);

    tasks[k] = {
      attempts,
      ...(solved ? { solved: true } : {}),
      ...(typeof outcomeSource.lastOk === 'boolean' ? { lastOk: outcomeSource.lastOk } : {}),
      ...(typeof outcomeSource.chosen === 'number' ? { chosen: outcomeSource.chosen } : {}),
      ...(typeof outcomeSource.text === 'string' ? { text: outcomeSource.text } : {}),
      ...(bookmarked ? { bookmarked: true } : {}),
      ...(solvedAt ? { solvedAt } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    };
  }

  const activityDays = [...new Set([...target.activityDays, ...source.activityDays])].sort().slice(-365);

  return {
    lessons,
    quizzes,
    tasks,
    weeklyGoal: clampWeeklyGoal(target.weeklyGoal || source.weeklyGoal || 5),
    lastLesson: target.lastLesson ?? source.lastLesson,
    activityDays,
  };
}

function mergeSecondaryAccount(current: UserRecord, other: UserRecord, index: UserIndex) {
  current.progress = mergeProgressData(current.progress, other.progress);
  if (!current.theme && other.theme && isValidThemePreference(other.theme)) {
    current.theme = other.theme;
  }
  if (!current.sml && other.sml) {
    current.sml = other.sml;
    index.sml[other.sml.platformUserId] = current.id;
  }
  if (!current.telegram && other.telegram) {
    current.telegram = other.telegram;
    index.telegram[String(other.telegram.id)] = current.id;
  }
  if (!current.kaggle && other.kaggle) {
    current.kaggle = other.kaggle;
  }
  if (!current.customAvatar && other.customAvatar?.file) {
    try {
      const srcPath = avatarFilePath(other.id);
      if (fs.existsSync(srcPath)) {
        fs.mkdirSync(avatarsDir(), { recursive: true });
        fs.copyFileSync(srcPath, avatarFilePath(current.id));
        current.customAvatar = { file: `${current.id}.webp`, updatedAt: Date.now() };
      }
    } catch {}
  }
  if (other.createdAt && other.createdAt < current.createdAt) {
    current.createdAt = other.createdAt;
  }
  if (index.usernames[other.username] === other.id) {
    delete index.usernames[other.username];
  }
}

export function loginOrLinkTelegram(
  payload: TelegramLoginPayload,
  linkUserId?: string,
): { user: UserRecord; merged: boolean } {
  const tg = verifyTelegramPayload(payload);
  const tgKey = String(tg.id);
  const index = readIndex();
  const now = new Date().toISOString();

  const existingByTg = index.telegram[tgKey];

  if (linkUserId) {
    const current = readUserById(linkUserId);
    if (!current) throw new UserAuthError('Пользователь не найден', 404);

    let merged = false;
    let otherIdToDelete: string | null = null;
    if (existingByTg && existingByTg !== linkUserId) {
      const other = readUserById(existingByTg);
      if (other) {
        if (other.sml && current.sml && other.sml.platformUserId !== current.sml.platformUserId) {
          throw new UserAuthError(
            'Этот Telegram уже привязан к другому аккаунту с другим StackMoreLayers. Сначала отвяжите один из способов входа там.',
            409,
          );
        }
        mergeSecondaryAccount(current, other, index);
        merged = true;
        otherIdToDelete = other.id;
      }
    }

    if (
      current.telegram &&
      String(current.telegram.id) !== tgKey &&
      index.telegram[String(current.telegram.id)] === current.id
    ) {
      delete index.telegram[String(current.telegram.id)];
    }

    const prevTgPhoto = current.telegram?.photoUrl;
    current.telegram = {
      id: tg.id,
      username: tg.username,
      firstName: tg.firstName,
      lastName: tg.lastName,
      photoUrl: tg.photoUrl,
      linkedAt: current.telegram?.linkedAt ?? now,
    };
    if (prevTgPhoto !== tg.photoUrl) {
      removeTelegramAvatarCache(current.id);
    }
    current.updatedAt = now;
    index.telegram[tgKey] = current.id;
    writeJsonAtomic(userFilePath(current.id), current);
    writeJsonAtomic(indexPath(), index);
    if (merged && otherIdToDelete) {
      fs.rmSync(userFilePath(otherIdToDelete), { force: true });
      fs.rmSync(avatarFilePath(otherIdToDelete), { force: true });
      removeTelegramAvatarCache(otherIdToDelete);
    }
    return { user: current, merged };
  }

  if (existingByTg) {
    const existingUser = readUserById(existingByTg);
    if (existingUser) {
      const prevTgPhoto = existingUser.telegram?.photoUrl;
      existingUser.telegram = {
        id: tg.id,
        username: tg.username,
        firstName: tg.firstName,
        lastName: tg.lastName,
        photoUrl: tg.photoUrl,
        linkedAt: existingUser.telegram?.linkedAt ?? now,
      };
      if (prevTgPhoto !== tg.photoUrl) {
        removeTelegramAvatarCache(existingUser.id);
      }
      existingUser.lastLoginAt = now;
      existingUser.updatedAt = now;
      writeJsonAtomic(userFilePath(existingUser.id), existingUser);
      return { user: existingUser, merged: false };
    }
  }

  const username = pickUniqueUsername(index, tg.username ? tg.username : `tg_${tg.id}`);
  const fullName = [tg.firstName, tg.lastName].filter(Boolean).join(' ').trim();
  const displayName = validateDisplayName(fullName || (tg.username ? `@${tg.username}` : ''), username);

  const id = createUserId();
  const user: UserRecord = {
    id,
    username,
    displayName,
    publicProfile: true,
    telegram: {
      id: tg.id,
      username: tg.username,
      firstName: tg.firstName,
      lastName: tg.lastName,
      photoUrl: tg.photoUrl,
      linkedAt: now,
    },
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
    progress: {
      lessons: {},
      quizzes: {},
      tasks: {},
      weeklyGoal: 5,
      activityDays: [],
    },
  };

  index.usernames[username] = id;
  index.telegram[tgKey] = id;
  writeJsonAtomic(userFilePath(id), user);
  writeJsonAtomic(indexPath(), index);
  return { user, merged: false };
}

// ---------- StackMoreLayers PKCE Device Auth ----------

interface SmlDeviceChallenge {
  deviceCode: string;
  codeVerifier: string;
  expiresAt: number;
  ip: string;
  linkUserId?: string;
}

export interface SmlIdentity {
  platformUserId: string;
  legacyUserId?: number;
  username?: string;
  displayName?: string;
  profileUrl?: string;
}

const smlChallenges = new Map<string, SmlDeviceChallenge>();
const smlStartByIp = new Map<string, number[]>();

function allowSmlStart(ip: string): boolean {
  const now = Date.now();
  const prev = (smlStartByIp.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (prev.length >= 60) {
    smlStartByIp.set(ip, prev);
    return false;
  }
  prev.push(now);
  smlStartByIp.set(ip, prev);
  return true;
}

function sweepSmlChallenges() {
  const now = Date.now();
  for (const [k, v] of smlChallenges) {
    if (v.expiresAt <= now) smlChallenges.delete(k);
  }
}

export async function startCabinetSmlAuth(ip: string, linkUserId?: string) {
  sweepSmlChallenges();
  if (!allowSmlStart(ip)) {
    throw new UserAuthError('Слишком много попыток входа подряд — подождите пару минут.', 429);
  }
  if (smlChallenges.size > 500) {
    throw new UserAuthError('Очередь авторизаций переполнена, попробуйте чуть позже.', 503);
  }

  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

  const res = await fetch('https://stackmorelayers.ai/api/v1/auth/device/code/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'sml-cli/1.0.0',
    },
    body: JSON.stringify({
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      client_name: 'sml CLI',
      client_version: '1.0.0',
      scopes: ['profile:read', 'submissions:read'],
    }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new UserAuthError(
      `StackMoreLayers вернул ошибку при старте входа (HTTP ${res.status}): ${txt.slice(0, 140)}`,
      502,
    );
  }

  const data = (await res.json()) as {
    device_code: string;
    user_code: string;
    verification_uri: string;
    verification_uri_complete: string;
    expires_in: number;
    interval: number;
  };

  const flowId = crypto.randomBytes(16).toString('base64url');
  smlChallenges.set(flowId, {
    deviceCode: data.device_code,
    codeVerifier,
    expiresAt: Date.now() + (data.expires_in || 600) * 1000,
    ip,
    ...(linkUserId ? { linkUserId } : {}),
  });

  return {
    flowId,
    userCode: data.user_code,
    verificationUri: data.verification_uri,
    verificationUriComplete: data.verification_uri_complete,
    expiresIn: data.expires_in,
    interval: data.interval || 5,
  };
}

async function resolveSmlIdentityFromToken(rawToken: string): Promise<SmlIdentity> {
  const token = rawToken.trim();
  if (!token) {
    throw new UserAuthError('StackMoreLayers не выдал токен доступа', 502);
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'User-Agent': 'simplicity-pt/1.0',
  };

  const whoRes = await fetch('https://stackmorelayers.ai/api/v1/auth/whoami/', { headers });
  if (!whoRes.ok) {
    throw new UserAuthError(
      whoRes.status === 401
        ? 'Токен StackMoreLayers недействителен или отозван.'
        : `Ошибка проверки токена на StackMoreLayers (HTTP ${whoRes.status}).`,
      whoRes.status === 401 ? 401 : 502,
    );
  }

  const who = (await whoRes.json()) as {
    platform_user_id?: string;
    legacy_user_id?: number;
  };
  if (!who.platform_user_id) {
    throw new UserAuthError('StackMoreLayers не вернул идентификатор пользователя', 502);
  }

  let username: string | undefined;
  let displayName: string | undefined;

  const [sessRes, subRes] = await Promise.allSettled([
    fetch('https://stackmorelayers.ai/api/platform/v1/auth/session', { headers }),
    fetch('https://stackmorelayers.ai/api/v1/submissions/?page_size=5', { headers }),
  ]);

  if (sessRes.status === 'fulfilled' && sessRes.value.ok) {
    const sj = (await sessRes.value.json().catch(() => ({}))) as {
      authenticated?: boolean;
      user?: { username?: string; display_name?: string };
    };
    if (sj.authenticated && sj.user) {
      username = sj.user.username || undefined;
      displayName = sj.user.display_name || undefined;
    }
  }

  if (!username && subRes.status === 'fulfilled' && subRes.value.ok) {
    const sb = (await subRes.value.json().catch(() => ({}))) as {
      results?: Array<{ username?: string | null }>;
    };
    username = sb.results?.find((r) => r.username)?.username || undefined;
  }

  return {
    platformUserId: String(who.platform_user_id),
    ...(typeof who.legacy_user_id === 'number' && Number.isFinite(who.legacy_user_id)
      ? { legacyUserId: who.legacy_user_id }
      : {}),
    ...(username ? { username, profileUrl: `https://stackmorelayers.ai/users/${encodeURIComponent(username)}` } : {}),
    ...(displayName ? { displayName } : {}),
  };
}

export async function pollCabinetSmlAuth(
  flowId: string,
  expectedLinkUserId?: string,
): Promise<{ status: 'pending'; interval?: number } | { status: 'authenticated'; user: UserRecord; merged: boolean }> {
  sweepSmlChallenges();
  const ch = smlChallenges.get(flowId);
  if (!ch) {
    throw new UserAuthError('Код авторизации истёк или не найден. Начните вход заново.', 400);
  }
  if (ch.linkUserId && ch.linkUserId !== expectedLinkUserId) {
    throw new UserAuthError('Эта попытка привязки принадлежит другой сессии.', 403);
  }

  const res = await fetch('https://stackmorelayers.ai/api/v1/auth/device/token/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'sml-cli/1.0.0',
    },
    body: JSON.stringify({
      device_code: ch.deviceCode,
      code_verifier: ch.codeVerifier,
    }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as {
      error?: string;
      error_description?: string;
      interval?: number;
    };
    if (res.status === 400 && (err.error === 'authorization_pending' || err.error === 'slow_down')) {
      return { status: 'pending', interval: err.interval };
    }
    if (res.status === 429 || res.status >= 500) {
      return { status: 'pending', interval: Math.max(5, err.interval || 5) };
    }
    smlChallenges.delete(flowId);
    throw new UserAuthError(err.error_description || 'Вход через StackMoreLayers отклонён или истёк.', 400);
  }

  const tokenData = (await res.json()) as { access_token?: string };
  smlChallenges.delete(flowId);
  if (!tokenData.access_token) {
    throw new UserAuthError('StackMoreLayers не выдал токен доступа', 502);
  }

  const identity = await resolveSmlIdentityFromToken(tokenData.access_token);
  const { user, merged } = loginOrLinkSml(identity, ch.linkUserId ?? expectedLinkUserId);
  return { status: 'authenticated', user, merged };
}

export function loginOrLinkSml(
  identity: SmlIdentity,
  linkUserId?: string,
): { user: UserRecord; merged: boolean } {
  const platformUserId = String(identity.platformUserId ?? '').trim();
  if (!platformUserId) {
    throw new UserAuthError('StackMoreLayers не вернул ID профиля, попробуйте войти ещё раз', 400);
  }

  const index = readIndex();
  const now = new Date().toISOString();
  const existingBySml = index.sml[platformUserId];

  if (linkUserId) {
    const current = readUserById(linkUserId);
    if (!current) throw new UserAuthError('Пользователь не найден', 404);

    let merged = false;
    let otherIdToDelete: string | null = null;
    if (existingBySml && existingBySml !== linkUserId) {
      const other = readUserById(existingBySml);
      if (other) {
        if (other.telegram && current.telegram && other.telegram.id !== current.telegram.id) {
          throw new UserAuthError(
            'Этот аккаунт StackMoreLayers уже привязан к другому профилю с другим Telegram. Сначала отвяжите один из способов входа там.',
            409,
          );
        }
        mergeSecondaryAccount(current, other, index);
        merged = true;
        otherIdToDelete = other.id;
      }
    }

    if (
      current.sml &&
      current.sml.platformUserId !== platformUserId &&
      index.sml[current.sml.platformUserId] === current.id
    ) {
      delete index.sml[current.sml.platformUserId];
    }

    current.sml = {
      platformUserId,
      ...(identity.legacyUserId !== undefined ? { legacyUserId: identity.legacyUserId } : {}),
      ...(identity.username ? { username: identity.username } : {}),
      ...(identity.displayName ? { displayName: identity.displayName } : {}),
      ...(identity.profileUrl ? { profileUrl: identity.profileUrl } : {}),
      linkedAt: current.sml?.linkedAt ?? now,
    };
    current.updatedAt = now;
    index.sml[platformUserId] = current.id;
    writeJsonAtomic(userFilePath(current.id), current);
    writeJsonAtomic(indexPath(), index);
    if (merged && otherIdToDelete) {
      fs.rmSync(userFilePath(otherIdToDelete), { force: true });
      fs.rmSync(avatarFilePath(otherIdToDelete), { force: true });
      removeTelegramAvatarCache(otherIdToDelete);
    }
    return { user: current, merged };
  }

  if (existingBySml) {
    const existingUser = readUserById(existingBySml);
    if (existingUser) {
      existingUser.sml = {
        platformUserId,
        legacyUserId: identity.legacyUserId ?? existingUser.sml?.legacyUserId,
        username: identity.username ?? existingUser.sml?.username,
        displayName: identity.displayName ?? existingUser.sml?.displayName,
        profileUrl: identity.profileUrl ?? existingUser.sml?.profileUrl,
        linkedAt: existingUser.sml?.linkedAt ?? now,
      };
      existingUser.lastLoginAt = now;
      existingUser.updatedAt = now;
      writeJsonAtomic(userFilePath(existingUser.id), existingUser);
      return { user: existingUser, merged: false };
    }
  }

  const rawHandle =
    identity.username ||
    (identity.legacyUserId !== undefined ? `sml_${identity.legacyUserId}` : `sml_${platformUserId.slice(0, 8)}`);
  const username = pickUniqueUsername(index, rawHandle);
  const displayName = validateDisplayName(identity.displayName || identity.username, username);

  const id = createUserId();
  const user: UserRecord = {
    id,
    username,
    displayName,
    publicProfile: true,
    sml: {
      platformUserId,
      ...(identity.legacyUserId !== undefined ? { legacyUserId: identity.legacyUserId } : {}),
      ...(identity.username ? { username: identity.username } : {}),
      ...(identity.displayName ? { displayName: identity.displayName } : {}),
      ...(identity.profileUrl ? { profileUrl: identity.profileUrl } : {}),
      linkedAt: now,
    },
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
    progress: {
      lessons: {},
      quizzes: {},
      tasks: {},
      weeklyGoal: 5,
      activityDays: [],
    },
  };

  index.usernames[username] = id;
  index.sml[platformUserId] = id;
  writeJsonAtomic(userFilePath(id), user);
  writeJsonAtomic(indexPath(), index);
  return { user, merged: false };
}

/** Отвязывает второй способ входа, если у аккаунта остаётся хотя бы один активный провайдер. */
export function unlinkProvider(userId: string, provider: 'telegram' | 'sml'): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);
  const index = readIndex();

  if (provider === 'telegram') {
    if (!user.telegram) {
      throw new UserAuthError('Telegram не привязан', 400);
    }
    if (!user.sml) {
      throw new UserAuthError('Нельзя отвязать единственный способ входа — сначала привяжите StackMoreLayers', 400);
    }
    if (index.telegram[String(user.telegram.id)] === user.id) {
      delete index.telegram[String(user.telegram.id)];
    }
    delete user.telegram;
    removeTelegramAvatarCache(user.id);
  } else {
    if (!user.sml) {
      throw new UserAuthError('StackMoreLayers не привязан', 400);
    }
    if (!user.telegram) {
      throw new UserAuthError('Нельзя отвязать единственный способ входа — сначала привяжите Telegram', 400);
    }
    if (index.sml[user.sml.platformUserId] === user.id) {
      delete index.sml[user.sml.platformUserId];
    }
    delete user.sml;
  }

  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  writeJsonAtomic(indexPath(), index);
  return user;
}

// ---------- Прогресс и стрик ----------

export function mskDayStr(date = new Date()): string {
  return date.toLocaleDateString('sv-SE', { timeZone: MSK_TZ });
}

function dayStrToIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function computeStreak(
  activityDays: string[],
  now = new Date(),
): { current: number; best: number; todayActive: boolean; totalDays: number } {
  const indices = [...new Set(activityDays.filter((d) => ISO_DAY_RE.test(d)).map(dayStrToIndex))].sort((a, b) => a - b);
  if (!indices.length) {
    return { current: 0, best: 0, todayActive: false, totalDays: 0 };
  }

  const daySet = new Set(indices);
  const todayIdx = dayStrToIndex(mskDayStr(now));
  const todayActive = daySet.has(todayIdx);

  let current = 0;
  let cursor = todayActive ? todayIdx : daySet.has(todayIdx - 1) ? todayIdx - 1 : -1;
  while (cursor >= 0 && daySet.has(cursor)) {
    current += 1;
    cursor -= 1;
  }

  let best = 1;
  let run = 1;
  for (let i = 1; i < indices.length; i++) {
    if (indices[i] === indices[i - 1] + 1) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  return { current, best, todayActive, totalDays: indices.length };
}

export function mergeUserProgress(userId: string, patch: ProgressPatch): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  const now = new Date();
  const nowIso = now.toISOString();
  let hadActivity = false;

  if (patch.lessons && typeof patch.lessons === 'object') {
    const entries = Object.entries(patch.lessons).slice(0, 200);
    for (const [key, inc] of entries) {
      if (!LESSON_KEY_RE.test(key) || !inc || typeof inc !== 'object') continue;
      const prev = user.progress.lessons[key] ?? {};
      const nextRead = Boolean(prev.read || inc.read);
      const incPct = inc.progress !== undefined ? clampProgress(inc.progress) : 0;
      const nextPct = Math.max(prev.progress ?? 0, incPct, nextRead ? 100 : 0);
      const nextPos =
        typeof inc.pos === 'number' && Number.isFinite(inc.pos)
          ? Math.max(0, Math.floor(inc.pos))
          : prev.pos;

      if (
        (inc.read && !prev.read) ||
        incPct > (prev.progress ?? 0) ||
        (incPct >= 5 && inc.pos !== undefined && inc.pos !== prev.pos)
      ) {
        hadActivity = true;
      }

      user.progress.lessons[key] = {
        read: nextRead,
        progress: nextPct,
        ...(nextPos !== undefined ? { pos: nextPos } : {}),
        updatedAt: inc.updatedAt ?? prev.updatedAt ?? nowIso,
      };
    }
  }

  if (patch.quizzes && typeof patch.quizzes === 'object') {
    const entries = Object.entries(patch.quizzes).slice(0, 200);
    for (const [key, inc] of entries) {
      if (!QUIZ_KEY_RE.test(key) || !inc || typeof inc !== 'object') continue;
      const prev = user.progress.quizzes[key];
      const incAnswers = sanitizeQuizAnswers(inc.answers);

      if (inc.reset) {
        user.progress.quizzes[key] = {
          answers: incAnswers,
          updatedAt: inc.updatedAt ?? nowIso,
        };
        continue;
      }

      const merged: Record<string, QuizAnswerEntry> = { ...(prev?.answers ?? {}) };
      const incNewer = !prev?.updatedAt || !inc.updatedAt || inc.updatedAt >= prev.updatedAt;
      let quizUpdated = false;
      for (const [qIdx, ans] of Object.entries(incAnswers)) {
        const old = merged[qIdx];
        if (!old || (!old.done && ans.done) || (incNewer && JSON.stringify(old) !== JSON.stringify(ans))) {
          merged[qIdx] = ans;
          if (ans.done) quizUpdated = true;
        }
      }
      if (quizUpdated) hadActivity = true;

      user.progress.quizzes[key] = {
        answers: merged,
        updatedAt: inc.updatedAt ?? prev?.updatedAt ?? nowIso,
      };
    }
  }

  if (patch.tasks && typeof patch.tasks === 'object') {
    const existingCount = Object.keys(user.progress.tasks).length;
    const entries = Object.entries(patch.tasks).slice(0, 1000);
    for (const [key, inc] of entries) {
      if (!TASK_ID_RE.test(key) || !inc || typeof inc !== 'object') continue;
      if (!user.progress.tasks[key] && Object.keys(user.progress.tasks).length >= 1000 && existingCount >= 1000) {
        continue;
      }
      const prev = user.progress.tasks[key];
      if (inc.reset) {
        const keepBookmarked =
          inc.bookmarked !== undefined ? Boolean(inc.bookmarked) : Boolean(prev?.bookmarked);
        user.progress.tasks[key] = {
          attempts: prev?.attempts ?? 0,
          solved: false,
          ...(keepBookmarked ? { bookmarked: true } : {}),
          updatedAt: typeof inc.updatedAt === 'string' && inc.updatedAt ? inc.updatedAt : nowIso,
        };
        continue;
      }

      const incAttempts =
        typeof inc.attempts === 'number' && Number.isFinite(inc.attempts)
          ? Math.min(999, Math.max(0, Math.floor(inc.attempts)))
          : (prev?.attempts ?? 0);
      const nextAttempts = Math.max(prev?.attempts ?? 0, incAttempts);
      const nextSolved = Boolean(prev?.solved || inc.solved);
      const nextBookmarked = inc.bookmarked !== undefined ? Boolean(inc.bookmarked) : Boolean(prev?.bookmarked);

      if ((inc.solved && !prev?.solved) || nextAttempts > (prev?.attempts ?? 0)) {
        hadActivity = true;
      }

      const incHasOutcome =
        typeof inc.lastOk === 'boolean' ||
        typeof inc.chosen === 'number' ||
        typeof inc.text === 'string' ||
        typeof inc.code === 'string' ||
        Boolean(inc.solved);
      const incNewer = !prev?.updatedAt || !inc.updatedAt || inc.updatedAt >= prev.updatedAt;
      const takeIncOutcome =
        (Boolean(inc.solved) && !prev?.solved) || (incHasOutcome && incNewer);

      const nextLastOk = takeIncOutcome
        ? (typeof inc.lastOk === 'boolean' ? inc.lastOk : prev?.lastOk)
        : prev?.lastOk;
      const nextChosen = takeIncOutcome
        ? (typeof inc.chosen === 'number' && Number.isFinite(inc.chosen)
            ? Math.max(0, Math.min(20, Math.floor(inc.chosen)))
            : undefined)
        : prev?.chosen;
      const nextText = takeIncOutcome
        ? (typeof inc.text === 'string' && inc.text ? inc.text.slice(0, 64) : undefined)
        : prev?.text;
      const nextCode = takeIncOutcome
        ? (typeof inc.code === 'string' && inc.code ? inc.code.slice(0, 8192) : prev?.code)
        : prev?.code;

      const nextSolvedAt = nextSolved
        ? (prev?.solvedAt ?? (typeof inc.solvedAt === 'string' && inc.solvedAt ? inc.solvedAt : nowIso))
        : undefined;
      const nextUpdatedAt =
        typeof inc.updatedAt === 'string' && inc.updatedAt
          ? pickLaterIso(prev?.updatedAt, inc.updatedAt)
          : nowIso;

      user.progress.tasks[key] = {
        attempts: nextAttempts,
        ...(nextSolved ? { solved: true } : {}),
        ...(typeof nextLastOk === 'boolean' ? { lastOk: nextLastOk } : {}),
        ...(typeof nextChosen === 'number' ? { chosen: nextChosen } : {}),
        ...(nextText !== undefined ? { text: nextText } : {}),
        ...(nextCode !== undefined ? { code: nextCode } : {}),
        ...(nextBookmarked ? { bookmarked: true } : {}),
        ...(nextSolvedAt ? { solvedAt: nextSolvedAt } : {}),
        ...(nextUpdatedAt ? { updatedAt: nextUpdatedAt } : {}),
      };
    }
  }

  if (patch.weeklyGoal !== undefined) {
    user.progress.weeklyGoal = clampWeeklyGoal(patch.weeklyGoal);
  }

  if (typeof patch.lastLesson === 'string' && LESSON_KEY_RE.test(patch.lastLesson)) {
    user.progress.lastLesson = patch.lastLesson;
  }

  if (hadActivity) {
    const today = mskDayStr(now);
    if (!user.progress.activityDays.includes(today)) {
      user.progress.activityDays = [...user.progress.activityDays, today].sort().slice(-365);
    }
  }

  user.updatedAt = nowIso;
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

/** Полностью сбрасывает прогресс пользователя (уроки, квизы, задачи, серия и цель), сохраняя сам аккаунт. */
export function resetUserProgress(userId: string): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  user.progress = {
    lessons: {},
    quizzes: {},
    tasks: {},
    weeklyGoal: 5,
    activityDays: [],
  };
  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

/** Удаляет аккаунт пользователя, его файл профиля, аватарку и записи в index.json. */
export function deleteUserAccount(userId: string): void {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  const index = readIndex();
  for (const [k, v] of Object.entries(index.usernames)) {
    if (v === userId) delete index.usernames[k];
  }
  for (const [k, v] of Object.entries(index.telegram)) {
    if (v === userId) delete index.telegram[k];
  }
  for (const [k, v] of Object.entries(index.sml)) {
    if (v === userId) delete index.sml[k];
  }
  writeJsonAtomic(indexPath(), index);

  fs.rmSync(userFilePath(userId), { force: true });
  try {
    fs.rmSync(avatarFilePath(userId), { force: true });
  } catch {}
  removeTelegramAvatarCache(userId);

  for (const other of listAllSiteUsers()) {
    if (!Array.isArray(other.following) || !other.following.includes(userId)) continue;
    other.following = other.following.filter((id) => id !== userId);
    writeJsonAtomic(userFilePath(other.id), other);
  }
}

/** Читает публичный профиль по юзернейму (по умолчанию все профили публичные, если пользователь не скрыл). */
export function readPublicUserByUsername(rawUsername: string): UserRecord | null {
  const clean = rawUsername.trim().replace(/^@+/, '').toLowerCase();
  if (!USERNAME_RE.test(clean)) return null;
  const index = readIndex();
  const userId = index.usernames[clean];
  if (!userId) return null;
  const user = readUserById(userId);
  if (!user || !isUserPublic(user)) return null;
  return user;
}

/** Возвращает все сохранённые профили пользователей сайта для админ-аналитики. */
export function listAllSiteUsers(): UserRecord[] {
  const dir = usersDir();
  if (!fs.existsSync(dir)) return [];
  const list: UserRecord[] = [];
  for (const name of fs.readdirSync(dir)) {
    if (!/^u_[a-f0-9]{12,32}\.json$/.test(name)) continue;
    const id = name.slice(0, -5);
    const rec = readUserById(id);
    if (rec) list.push(rec);
  }
  return list.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

const KAGGLE_USERNAME_RE = /^[a-z0-9][a-z0-9_-]{1,60}$/;

export function normalizeKaggleUsername(raw: string): string {
  let clean = String(raw ?? '').trim();
  clean = clean
    .replace(/^https?:\/\/(www\.)?kaggle\.com\//i, '')
    .replace(/^(www\.)?kaggle\.com\//i, '')
    .split(/[/?#]/)[0]
    .replace(/^@+/, '')
    .trim()
    .toLowerCase();
  if (!KAGGLE_USERNAME_RE.test(clean)) {
    throw new UserAuthError('Укажите корректный ник на Kaggle или ссылку kaggle.com/username', 400);
  }
  return clean;
}

export function getKaggleVerifyCode(userId: string): string {
  const digest = crypto.createHmac('sha256', sessionSecret()).update(`kaggle-name:${userId}`).digest('hex');
  return `sp-kgl-${digest.slice(0, 6)}`;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#([0-9]+);/g, (_, dec) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 ? String.fromCodePoint(cp) : '';
    })
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function isKagglePlaceholderTitle(clean: string): boolean {
  if (!clean) return true;
  if (/^kaggle$/i.test(clean)) return true;
  if (/^kaggle:\s*your\b/i.test(clean)) return true;
  if (/^page\s+not\s+found$/i.test(clean)) return true;
  if (/^(?:error\s+)?404(?:\s*[:|—–-]\s*.*)?$/i.test(clean)) return true;
  return false;
}

function normalizeDashes(s: string): string {
  return s.replace(/[\u2010-\u2015\u2212]/g, '-');
}

export function extractKaggleDisplayNames(html: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (raw: string | undefined | null) => {
    if (!raw) return;
    const clean = raw.trim();
    if (!clean || isKagglePlaceholderTitle(clean) || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };

  for (const tagMatch of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = tagMatch[0];
    const keyMatch = tag.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const key = (keyMatch?.[1] ?? keyMatch?.[2] ?? '').trim().toLowerCase();
    if (key !== 'og:title' && key !== 'twitter:title') continue;
    const valMatch = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const val = valMatch?.[1] ?? valMatch?.[2];
    if (val) push(decodeHtmlEntities(val));
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) {
    push(decodeHtmlEntities(titleMatch[1].replace(/\s*\|\s*Kaggle\s*$/i, '')));
  }

  for (const dnMatch of html.matchAll(/"displayName"\s*:\s*"((?:[^"\\]|\\.)*)"/g)) {
    try {
      const parsed = JSON.parse(`"${dnMatch[1]}"`);
      if (typeof parsed === 'string') push(parsed);
    } catch {}
  }

  return out;
}

export function extractKaggleDisplayName(html: string): string | null {
  return extractKaggleDisplayNames(html)[0] ?? null;
}

export async function verifyAndLinkKaggleProfile(userId: string, rawUsername: string): Promise<UserRecord> {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);
  const username = normalizeKaggleUsername(rawUsername);

  const otherLinked = listAllSiteUsers().find(
    (u) => u.id !== userId && u.kaggle?.username?.toLowerCase() === username,
  );
  if (otherLinked) {
    throw new UserAuthError('Этот профиль Kaggle уже привязан к другому аккаунту на simplicity.pt', 409);
  }

  const code = getKaggleVerifyCode(user.id);
  let res: Response;
  try {
    res = await proxyFetch(`https://www.kaggle.com/${encodeURIComponent(username)}?_sp=${Date.now()}`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    console.warn('[kaggle-verify]', { username, error: 'fetch_failed' });
    throw new UserAuthError('Не удалось загрузить профиль Kaggle. Попробуйте ещё раз чуть позже.', 502);
  }

  if (res.status === 404) {
    console.warn('[kaggle-verify]', { username, status: res.status });
    throw new UserAuthError(`Профиль kaggle.com/${username} не найден`, 404);
  }
  if (!res.ok) {
    console.warn('[kaggle-verify]', { username, status: res.status });
    throw new UserAuthError(`Kaggle временно не ответил (HTTP ${res.status}). Попробуйте чуть позже.`, 502);
  }

  const html = await res.text();
  const names = extractKaggleDisplayNames(html);
  const needle = normalizeDashes(code).toLowerCase();
  const matched = names.some((n) => normalizeDashes(n).toLowerCase().includes(needle));
  if (!matched) {
    console.warn('[kaggle-verify]', { username, status: res.status, foundNames: names });
    const curInfo = names[0] ? `сейчас «${names[0]}»` : 'имя не найдено';
    throw new UserAuthError(
      `Не нашли код ${code} в имени профиля Kaggle (${curInfo}). Добавьте его в Display Name, сохраните профиль и нажмите проверку ещё раз.`,
      422,
    );
  }

  const now = new Date().toISOString();
  user.kaggle = {
    username,
    profileUrl: `https://www.kaggle.com/${username}`,
    verified: true,
    linkedAt: now,
  };
  user.updatedAt = now;
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

export function unlinkKaggleProfile(userId: string): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);
  delete user.kaggle;
  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

export function updateUserCosmetics(
  userId: string,
  patch: {
    frame?: AvatarFrameId;
    title?: ProfileTitleId;
    banner?: ProfileBannerId;
    pinnedAchievements?: string[];
  },
): UserRecord {
  const user = readUserById(userId);
  if (!user) throw new UserAuthError('Пользователь не найден', 404);

  const next: UserCosmetics = { ...(user.cosmetics ?? {}) };
  if (patch.frame !== undefined) next.frame = patch.frame;
  if (patch.title !== undefined) next.title = patch.title;
  if (patch.banner !== undefined) next.banner = patch.banner;
  if (patch.pinnedAchievements !== undefined) {
    next.pinnedAchievements = patch.pinnedAchievements.slice(0, 3);
  }
  user.cosmetics = next;
  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

export function adminUpdateCosmeticGrants(
  rawUsername: string,
  opts: {
    mode: 'grant' | 'revoke' | 'equip';
    equip?: boolean;
    frame?: AvatarFrameId;
    title?: ProfileTitleId;
    banner?: ProfileBannerId;
  },
): UserRecord {
  const clean = rawUsername.trim().replace(/^@+/, '').toLowerCase();
  if (!USERNAME_RE.test(clean)) {
    throw new UserAuthError('Некорректный @username', 400);
  }
  const index = readIndex();
  const userId = index.usernames[clean];
  if (!userId) throw new UserAuthError(`Пользователь @${clean} не найден`, 404);
  const user = readUserById(userId);
  if (!user) throw new UserAuthError(`Пользователь @${clean} не найден`, 404);

  const cur: UserCosmetics = { ...(user.cosmetics ?? {}) };
  const applyKind = <T extends string>(
    field: 'frame' | 'title' | 'banner',
    grantField: 'grantedFrames' | 'grantedTitles' | 'grantedBanners',
    item: T | undefined,
    validSet: Set<string>,
  ) => {
    if (!item || !validSet.has(item)) return;
    const set = new Set(((cur[grantField] as string[] | undefined) ?? []).filter((x) => validSet.has(x) && x !== 'none'));
    if (opts.mode === 'grant') {
      if (item !== 'none') {
        set.add(item);
        if (opts.equip) (cur[field] as string | undefined) = item;
      }
    } else if (opts.mode === 'revoke') {
      set.delete(item);
      if (cur[field] === item) (cur[field] as string | undefined) = 'none';
    } else {
      (cur[field] as string | undefined) = item;
      if (item !== 'none') set.add(item);
    }
    cur[grantField] = [...set] as never;
  };

  applyKind('frame', 'grantedFrames', opts.frame, VALID_FRAME_IDS);
  applyKind('title', 'grantedTitles', opts.title, VALID_TITLE_IDS);
  applyKind('banner', 'grantedBanners', opts.banner, VALID_BANNER_IDS);

  user.cosmetics = cur;
  user.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(user.id), user);
  return user;
}

export interface SocialGraphSummary {
  followingIds: Set<string>;
  followerIds: Set<string>;
  mutualIds: Set<string>;
  usersById: Map<string, UserRecord>;
}

export function getSocialGraphForUser(userId: string, allUsers?: UserRecord[]): SocialGraphSummary {
  const list = (allUsers ?? listAllSiteUsers()).filter((u) => isUserPublic(u));
  const usersById = new Map<string, UserRecord>();
  for (const u of list) usersById.set(u.id, u);

  const target = usersById.get(userId) ?? readUserById(userId);
  const followingIds = new Set<string>();
  for (const fid of target?.following ?? []) {
    if (fid !== userId && usersById.has(fid)) {
      followingIds.add(fid);
    }
  }

  const followerIds = new Set<string>();
  for (const u of list) {
    if (u.id === userId) continue;
    if (Array.isArray(u.following) && u.following.includes(userId)) {
      followerIds.add(u.id);
    }
  }

  const mutualIds = new Set<string>();
  for (const fid of followingIds) {
    if (followerIds.has(fid)) mutualIds.add(fid);
  }

  return { followingIds, followerIds, mutualIds, usersById };
}

export function toggleFollowUser(
  followerId: string,
  rawTargetUsername: string,
  follow: boolean,
): {
  targetUser: UserRecord;
  isFollowing: boolean;
  isMutual: boolean;
  followersCount: number;
  followingCount: number;
  mutualCount: number;
} {
  const follower = readUserById(followerId);
  if (!follower) throw new UserAuthError('Пользователь не найден', 404);

  const targetUser = readPublicUserByUsername(rawTargetUsername);
  if (!targetUser) {
    throw new UserAuthError('Профиль не найден или скрыт', 404);
  }
  if (targetUser.id === follower.id) {
    throw new UserAuthError('Нельзя подписаться на самого себя', 400);
  }

  const curList = Array.isArray(follower.following) ? [...follower.following] : [];
  const nextSet = new Set(curList.filter((id) => id !== follower.id));
  if (follow) {
    if (!nextSet.has(targetUser.id) && nextSet.size >= 500) {
      throw new UserAuthError('Достигнут лимит подписок (500)', 400);
    }
    nextSet.add(targetUser.id);
  } else {
    nextSet.delete(targetUser.id);
  }

  follower.following = [...nextSet];
  follower.updatedAt = new Date().toISOString();
  writeJsonAtomic(userFilePath(follower.id), follower);

  const graph = getSocialGraphForUser(targetUser.id);
  const isFollowing = nextSet.has(targetUser.id);
  const targetFollowsBack = graph.followingIds.has(follower.id);
  return {
    targetUser,
    isFollowing,
    isMutual: isFollowing && targetFollowsBack,
    followersCount: graph.followerIds.size,
    followingCount: graph.followingIds.size,
    mutualCount: graph.mutualIds.size,
  };
}
