// Курсы и уроки читаются с диска при запросе (а не при сборке),
// чтобы правки из админки появлялись на сайте сразу, без пересборки.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { renderMarkdown, inlineTitle, plainTitle, type TocItem } from './markdown';

export const CONTENT_DIR = path.resolve(process.env.CONTENT_DIR ?? 'content');
export const COURSES_DIR = path.join(CONTENT_DIR, 'courses');
export const MEDIA_DIR = path.join(CONTENT_DIR, 'media');

export interface LessonMeta {
  course: string;
  slug: string;
  title: string;
  /** заголовок с разметкой (~~зачёркивание~~ и т.п.) для вывода через set:html */
  titleHtml: string;
  /** заголовок без разметки: для <title>, мета-тегов */
  plain: string;
  label: string;
  order: number;
  date?: string;
  publishAt?: string;
  draft: boolean;
  scheduled: boolean;
  description?: string;
  minutes: number;
}

export interface Course {
  slug: string;
  title: string;
  description: string;
  order: number;
  lessons: LessonMeta[];
}

export interface Lesson extends LessonMeta {
  html: string;
  toc: TocItem[];
  prev?: LessonMeta;
  next?: LessonMeta;
  courseTitle: string;
}

// Кеш по времени изменения файла: перерендер только если файл поменялся.
const cache = new Map<string, { mtime: number; value: unknown }>();
async function cached<T>(file: string, load: () => Promise<T> | T, tag = ''): Promise<T> {
  const mtime = fs.statSync(file).mtimeMs;
  const hit = cache.get(file + tag);
  if (hit && hit.mtime === mtime) return hit.value as T;
  const value = await load();
  cache.set(file + tag, { mtime, value });
  return value;
}

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

const LAT_TO_CYR: Record<string, string> = { a: 'а', b: 'б', v: 'в', g: 'г', d: 'д' };

export function inferLessonLabel(slug: string, title: string, order: number): string {
  const fromTitle = title.trim().match(/^(Бонус|Урок|Разбор)\s+(\d+[а-яА-Яa-zA-Z]?)\b/i);
  if (fromTitle) {
    const kw = fromTitle[1].charAt(0).toUpperCase() + fromTitle[1].slice(1).toLowerCase();
    return `${kw} ${fromTitle[2].toLowerCase()}`;
  }
  const fromBonus = slug.match(/^bonus[-_]?(\d+)(?:[-_]|$)/i);
  if (fromBonus) return `Бонус ${fromBonus[1]}`;
  const fromNum = slug.match(/^(\d+)([а-яa-z])?(?:[-_]|$)/i);
  if (fromNum) {
    const suf = fromNum[2] ? (LAT_TO_CYR[fromNum[2].toLowerCase()] ?? fromNum[2].toLowerCase()) : '';
    return `Урок ${fromNum[1]}${suf}`;
  }
  if (Number.isFinite(order) && order < 999) return `Урок ${order}`;
  return slug;
}

function readLessonFile(course: string, file: string) {
  const raw = fs.readFileSync(file, 'utf8');
  const { data, content } = matter(raw);
  const slug = path.basename(file, '.md');
  const rawTitle = String(data.title ?? slug);
  const plain = plainTitle(rawTitle);
  const order = Number(data.order ?? 999);
  const rawLabel = String(data.label ?? '').trim();
  const words = content.replace(/\$\$[\s\S]*?\$\$/g, ' ').split(/\s+/).filter(Boolean).length;
  const meta: LessonMeta = {
    course,
    slug,
    title: rawTitle,
    titleHtml: inlineTitle(rawTitle),
    plain,
    label: rawLabel || inferLessonLabel(slug, plain, order),
    order,
    date: data.date ? String(data.date) : undefined,
    publishAt: normalizePublishAt(data.publishAt),
    draft: Boolean(data.draft),
    scheduled: false,
    description: data.description ? String(data.description) : excerpt(content),
    minutes: Math.max(1, Math.round(words / 180)),
  };
  return { meta, body: content };
}

function excerpt(md: string): string {
  const para = md
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .find((p) => p && !/^(#|!|\||>|\$\$|```|-|\*\s)/.test(p));
  if (!para) return '';
  const text = para.replace(/[*_~`$]/g, '').replace(/\s+/g, ' ');
  return text.length > 180 ? text.slice(0, 177).trimEnd() + '…' : text;
}

export async function getCourses(opts: { drafts?: boolean; publishedOnly?: boolean } = {}): Promise<Course[]> {
  if (!fs.existsSync(COURSES_DIR)) return [];
  const now = Date.now();
  const courses: Course[] = [];
  for (const slug of fs.readdirSync(COURSES_DIR)) {
    const dir = path.join(COURSES_DIR, slug);
    const metaFile = path.join(dir, 'course.json');
    if (!SLUG.test(slug) || !fs.existsSync(metaFile)) continue;
    const meta = await cached(metaFile, () => JSON.parse(fs.readFileSync(metaFile, 'utf8')));
    const lessons: LessonMeta[] = [];
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.md') || !SLUG.test(f.slice(0, -3))) continue;
      const file = path.join(dir, f);
      const { meta: lm } = await cached(file, () => readLessonFile(slug, file), '#meta');
      if (lm.draft && !opts.drafts) continue;
      const scheduled = !lm.draft && isScheduled(lm.publishAt, now);
      if (opts.publishedOnly && scheduled) continue;
      lessons.push({
        ...lm,
        scheduled,
        description: scheduled && !opts.drafts ? undefined : lm.description,
      });
    }
    lessons.sort((a, b) => a.order - b.order);
    courses.push({
      slug,
      title: meta.title ?? slug,
      description: meta.description ?? '',
      order: meta.order ?? 999,
      lessons,
    });
  }
  return courses.sort((a, b) => a.order - b.order);
}

export async function getCourse(slug: string, opts: { drafts?: boolean; publishedOnly?: boolean } = {}) {
  return (await getCourses(opts)).find((c) => c.slug === slug);
}

export async function getLesson(courseSlug: string, slug: string, opts: { drafts?: boolean } = {}): Promise<Lesson | undefined> {
  if (!SLUG.test(courseSlug) || !SLUG.test(slug)) return undefined;
  const course = await getCourse(courseSlug, opts);
  if (!course) return undefined;
  const i = course.lessons.findIndex((l) => l.slug === slug);
  if (i < 0) return undefined;
  const lessonMeta = course.lessons[i];
  const file = path.join(COURSES_DIR, courseSlug, `${slug}.md`);
  const rendered =
    lessonMeta.scheduled && !opts.drafts
      ? { html: '', toc: [] as TocItem[] }
      : await cached(file, async () => renderMarkdown(readLessonFile(courseSlug, file).body), '#html');
  return {
    ...lessonMeta,
    ...rendered,
    description: lessonMeta.scheduled && !opts.drafts ? undefined : lessonMeta.description,
    prev: course.lessons[i - 1],
    next: course.lessons[i + 1],
    courseTitle: course.title,
  };
}

export async function getLatestLessons(n = 3) {
  const all = (await getCourses({ publishedOnly: true })).flatMap((c) => c.lessons.map((l) => ({ ...l, courseTitle: c.title })));
  return all.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).slice(0, n);
}

export function normalizePublishAt(raw?: unknown): string | undefined {
  const s = String(raw ?? '').trim();
  if (!s) return undefined;
  let iso = s;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(iso)) iso += ':00+03:00';
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(iso)) iso += '+03:00';
  else if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) iso += 'T00:00:00+03:00';
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? iso : undefined;
}

export function parsePublishAtMs(raw?: string): number | null {
  const norm = normalizePublishAt(raw);
  if (!norm) return null;
  const ms = Date.parse(norm);
  return Number.isFinite(ms) ? ms : null;
}

export function isScheduled(publishAt?: string, now = Date.now()): boolean {
  const ms = parsePublishAtMs(publishAt);
  return ms !== null && ms > now;
}

export function formatPublishAt(iso?: string, opts: { short?: boolean } = {}): string {
  const ms = parsePublishAtMs(iso);
  if (ms === null) return '';
  const d = new Date(ms);
  const tz = 'Europe/Moscow';
  const timeStr = d.toLocaleTimeString('ru-RU', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  if (opts.short) {
    const dateShort = d
      .toLocaleDateString('ru-RU', { timeZone: tz, day: 'numeric', month: 'short' })
      .replace(/\.$/, '');
    return `${dateShort}, ${timeStr} МСК`;
  }
  const curYear = Number(new Date().toLocaleDateString('en-CA', { timeZone: tz, year: 'numeric' }));
  const targetYear = Number(d.toLocaleDateString('en-CA', { timeZone: tz, year: 'numeric' }));
  const dateFull = d.toLocaleDateString('ru-RU', {
    timeZone: tz,
    day: 'numeric',
    month: 'long',
    ...(targetYear !== curYear ? { year: 'numeric' } : {}),
  });
  return `${dateFull} в ${timeStr} МСК`;
}

export function toDatetimeLocalMsk(iso?: string): string {
  const ms = parsePublishAtMs(iso);
  if (ms === null) return '';
  const fmt = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return fmt.format(new Date(ms)).replace(' ', 'T');
}

export function formatDate(d?: string) {
  if (!d) return '';
  return new Date(d + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}
