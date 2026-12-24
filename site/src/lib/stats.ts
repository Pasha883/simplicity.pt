// Своя статистика без сторонних сервисов.
// Посетитель = хэш (IP + браузер + соль дня). Соль меняется каждые сутки и потом удаляется,
// поэтому связать визиты разных дней или восстановить IP невозможно (как у Plausible).
// Если на сайте курсов читатель нажал «Принять все», у него есть cookie vid (случайный id + дата
// его создания): тогда посетитель = хэш (vid + соль дня), и мы видим, что он вернулся, — но не кто он.
// Данные: content/.stats/days/ГГГГ-ММ-ДД.json, оценки: content/.stats/votes.json.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CONTENT_DIR } from './content';
import { env } from './env';

const DIR = path.join(CONTENT_DIR, '.stats');
const DAYS = path.join(DIR, 'days');
const VOTES = path.join(DIR, 'votes.json');
const SALT = path.join(DIR, 'salt.json');
const TZ = env('STATS_TZ') ?? 'Europe/Moscow';

export interface Day {
  date: string;
  views: Record<string, number>;
  /** хэши посетителей за день (у закрытых дней заменяются числом uniques) */
  visitors?: string[];
  uniques?: number;
  refs: Record<string, number>;
  devices: Record<string, number>;
  browsers: Record<string, number>;
  /** посетители с cookie vid и те из них, кто пришёл не впервые */
  cookied?: number;
  returning?: number;
  /** сколько раз урок дочитали до конца */
  reads: Record<string, number>;
  /** время на странице: сумма секунд и число замеров */
  time: Record<string, { sum: number; n: number }>;
}

type Votes = Record<string, Record<string, 1 | -1>>;

const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZ });

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file);
}

const emptyDay = (date: string): Day => ({
  date,
  views: {},
  visitors: [],
  refs: {},
  devices: {},
  browsers: {},
  reads: {},
  time: {},
});

// Состояние живёт в globalThis, чтобы горячая перезагрузка в dev не плодила копии.
const g = globalThis as unknown as {
  __stats?: { day: Day; set: Set<string>; salt: string; votes: Votes; dirty: boolean; votesDirty: boolean };
};

function state() {
  const date = today();
  if (!g.__stats || g.__stats.day.date !== date) {
    if (g.__stats) closeDay(g.__stats.day, g.__stats.set);
    const day = readJson<Day>(path.join(DAYS, `${date}.json`), emptyDay(date));
    let salt = readJson<{ date: string; salt: string }>(SALT, { date: '', salt: '' });
    if (salt.date !== date) {
      salt = { date, salt: crypto.randomBytes(16).toString('hex') };
      writeJson(SALT, salt);
    }
    g.__stats = {
      day,
      set: new Set(day.visitors ?? []),
      salt: salt.salt,
      votes: g.__stats?.votes ?? readJson<Votes>(VOTES, {}),
      dirty: false,
      votesDirty: false,
    };
    startFlusher();
  }
  return g.__stats;
}

/** Закрытый день: хэши посетителей больше не нужны, оставляем только их число. */
function closeDay(day: Day, set: Set<string>) {
  const closed = { ...day, uniques: set.size };
  delete closed.visitors;
  writeJson(path.join(DAYS, `${day.date}.json`), closed);
}

export function flush() {
  const s = g.__stats;
  if (!s) return;
  if (s.dirty) {
    writeJson(path.join(DAYS, `${s.day.date}.json`), { ...s.day, visitors: [...s.set] });
    s.dirty = false;
  }
  if (s.votesDirty) {
    writeJson(VOTES, s.votes);
    s.votesDirty = false;
  }
}

let flusher: NodeJS.Timeout | undefined;
function startFlusher() {
  if (flusher) return;
  flusher = setInterval(flush, 15_000);
  flusher.unref();
  for (const sig of ['SIGINT', 'SIGTERM'] as const) {
    process.once(sig, () => {
      flush();
      process.exit(0);
    });
  }
}

// ---------- разбор User-Agent (очень грубо, но без библиотек) ----------

export const isBot = (ua: string) =>
  !ua || /bot|crawl|spider|slurp|preview|scan|monitor|headless|lighthouse|curl|wget|python|node-fetch|axios|go-http|java\//i.test(ua);

function device(ua: string) {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return 'планшет';
  if (/mobi|iphone|android/i.test(ua)) return 'телефон';
  return 'компьютер';
}

function browser(ua: string) {
  if (/yabrowser/i.test(ua)) return 'Яндекс Браузер';
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'другой';
}

function refHost(ref: string, ownHost: string): string | undefined {
  try {
    const host = new URL(ref).hostname.replace(/^www\./, '');
    if (!host || host === ownHost.replace(/^www\./, '').split(':')[0]) return undefined;
    // t.me, web.telegram.org и т.п. сводим в одно
    if (/(^|\.)t\.me$|telegram/.test(host)) return 'Telegram';
    if (/(^|\.)vk\.(com|ru)$/.test(host)) return 'VK';
    if (/google\./.test(host)) return 'Google';
    if (/yandex\./.test(host)) return 'Яндекс';
    return host;
  } catch {
    return undefined;
  }
}

const inc = (o: Record<string, number>, k: string, by = 1) => (o[k] = (o[k] ?? 0) + by);

// Считаем только страницы сайта, не админку и не служебные адреса.
export const trackable = (p: string) =>
  typeof p === 'string' && p.startsWith('/') && p.length < 200 && !/^\/(admin|api|media|_astro)(\/|$)/.test(p);

// ---------- cookie vid (только с согласия читателя) ----------

const VID_RE = /^[a-f0-9]{24}\.(\d{8})$/;
export const isVid = (v: unknown): v is string => typeof v === 'string' && VID_RE.test(v);
/** Новый id: 24 случайных hex + дата создания (по ней видно, что читатель вернулся). */
export const newVid = () => `${crypto.randomBytes(12).toString('hex')}.${today().replaceAll('-', '')}`;

export function recordView(p: string, ref: string, ua: string, ip: string, host: string, vid?: string) {
  const s = state();
  const id = vid ? `vid|${vid}` : `${ip}|${ua}`;
  const visitor = crypto.createHash('sha256').update(`${s.salt}|${id}`).digest('base64url').slice(0, 12);
  inc(s.day.views, p);
  if (!s.set.has(visitor)) {
    s.set.add(visitor);
    inc(s.day.devices, device(ua));
    inc(s.day.browsers, browser(ua));
    if (vid) {
      s.day.cookied = (s.day.cookied ?? 0) + 1;
      if (vid.slice(-8) < today().replaceAll('-', '')) s.day.returning = (s.day.returning ?? 0) + 1;
    }
  }
  const r = refHost(ref, host);
  if (r) inc(s.day.refs, r);
  s.dirty = true;
}

export function recordRead(p: string) {
  const s = state();
  inc(s.day.reads, p);
  s.dirty = true;
}

/** Время приходит кусками (каждый раз, когда вкладку скрывают), среднее = сумма / просмотры. */
export function recordTime(p: string, seconds: number) {
  if (!(seconds > 0)) return;
  const s = state();
  const t = (s.day.time[p] ??= { sum: 0, n: 0 });
  t.sum += Math.min(seconds, 3600);
  t.n++;
  s.dirty = true;
}

// ---------- оценки уроков ----------

export function voteCounts(key: string) {
  const v = Object.values(state().votes[key] ?? {});
  return { likes: v.filter((x) => x === 1).length, dislikes: v.filter((x) => x === -1).length };
}

/** voter = случайный id из localStorage читателя; храним только его хэш. */
export function castVote(key: string, voter: string, value: 1 | -1 | 0) {
  const s = state();
  const id = crypto.createHash('sha256').update(voter).digest('base64url').slice(0, 16);
  const bucket = (s.votes[key] ??= {});
  if (value === 0) delete bucket[id];
  else bucket[id] = value;
  s.votesDirty = true;
  return voteCounts(key);
}

export function allVotes() {
  const out: Record<string, { likes: number; dislikes: number }> = {};
  for (const key of Object.keys(state().votes)) out[key] = voteCounts(key);
  return out;
}

// ---------- для страницы статистики ----------

export function loadDays(n: number): Day[] {
  const s = state();
  flush();
  const days: Day[] = [];
  const d = new Date(s.day.date + 'T12:00:00Z');
  for (let i = n - 1; i >= 0; i--) {
    const date = new Date(d.getTime() - i * 86400_000).toISOString().slice(0, 10);
    if (date === s.day.date) days.push({ ...s.day, uniques: s.set.size });
    else {
      const day = readJson<Day>(path.join(DAYS, `${date}.json`), emptyDay(date));
      days.push({ ...day, uniques: day.uniques ?? day.visitors?.length ?? 0 });
    }
  }
  return days;
}

// ---------- простая защита от накрутки: не больше 120 запросов в минуту с IP ----------

const hits = new Map<string, { n: number; until: number }>();
export function rateLimited(ip: string, limit = 120): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || h.until < now) {
    hits.set(ip, { n: 1, until: now + 60_000 });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
    return false;
  }
  return ++h.n > limit;
}
