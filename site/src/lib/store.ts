// Всё, что админка пишет на диск. Файлы пишутся атомарно (через временный файл),
// удалённое не стирается, а переносится в content/.trash.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import matter from 'gray-matter';
import { CONTENT_DIR, COURSES_DIR, MEDIA_DIR, getCourses, normalizePublishAt } from './content';
import { env } from './env';

export const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
const SETTINGS_FILE = path.join(CONTENT_DIR, 'site.json');
const TRASH_DIR = path.join(CONTENT_DIR, '.trash');
export const IMAGE_EXT = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const VIDEO_EXT = ['.mp4', '.webm'];
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export class UserError extends Error {}

function writeAtomic(file: string, data: string | Buffer) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

// ---------- git: история правок (включается CONTENT_GIT=1, если content/ — git-репозиторий) ----------

let gitQueue = Promise.resolve();
function commit(message: string) {
  if (env('CONTENT_GIT') !== '1') return;
  gitQueue = gitQueue.then(
    () =>
      new Promise<void>((resolve) => {
        const opts = { cwd: CONTENT_DIR };
        execFile('git', ['add', '-A'], opts, () =>
          execFile('git', ['commit', '-q', '-m', message], opts, () => {
            if (env('CONTENT_GIT_PUSH') === '1') execFile('git', ['push', '-q'], opts, () => resolve());
            else resolve();
          }),
        );
      }),
  );
}

// ---------- транслитерация для адресов страниц ----------

const TR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '',
  ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};
export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .split('')
      .map((c) => TR[c] ?? c)
      .join('')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'lesson'
  );
}

// ---------- уроки ----------

export interface LessonInput {
  course: string;
  slug: string;
  title: string;
  label: string;
  order: number;
  date?: string;
  publishAt?: string;
  draft: boolean;
  description?: string;
  source?: string;
  body: string;
}

const lessonFile = (course: string, slug: string) => path.join(COURSES_DIR, course, `${slug}.md`);

export function readLessonRaw(course: string, slug: string) {
  if (!SLUG_RE.test(course) || !SLUG_RE.test(slug)) return undefined;
  const file = lessonFile(course, slug);
  if (!fs.existsSync(file)) return undefined;
  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  return {
    course,
    slug,
    title: String(data.title ?? slug),
    label: String(data.label ?? ''),
    order: Number(data.order ?? 999),
    date: data.date ? String(data.date) : '',
    publishAt: normalizePublishAt(data.publishAt) ?? '',
    draft: Boolean(data.draft),
    description: data.description ? String(data.description) : '',
    source: data.source ? String(data.source) : '',
    body: content.replace(/^\n+/, ''),
  };
}

export function saveLesson(input: LessonInput, originalSlug?: string) {
  const { course, slug } = input;
  if (!SLUG_RE.test(course) || !fs.existsSync(path.join(COURSES_DIR, course, 'course.json'))) {
    throw new UserError('Такого курса нет');
  }
  if (!SLUG_RE.test(slug)) throw new UserError('Адрес урока: только латиница, цифры и дефис (например, 7 или bonus-2)');
  if (!input.title.trim()) throw new UserError('Нужен заголовок');
  const file = lessonFile(course, slug);
  const renaming = originalSlug && originalSlug !== slug;
  if ((renaming || !originalSlug) && fs.existsSync(file)) throw new UserError(`Урок с адресом «${slug}» уже есть`);

  const fm: Record<string, unknown> = {
    title: input.title.trim(),
    label: input.label.trim(),
    order: Number.isFinite(input.order) ? input.order : 999,
    draft: input.draft,
  };
  if (input.date) fm.date = input.date;
  const pubAt = normalizePublishAt(input.publishAt);
  if (pubAt) fm.publishAt = pubAt;
  if (input.description?.trim()) fm.description = input.description.trim();
  if (input.source) fm.source = input.source;
  writeAtomic(file, matter.stringify(input.body.replace(/\r\n/g, '\n'), fm));
  if (renaming && originalSlug && SLUG_RE.test(originalSlug)) fs.rmSync(lessonFile(course, originalSlug), { force: true });
  commit(`${originalSlug ? 'Правка' : 'Новый урок'}: ${course}/${slug}`);
}

export function trashLesson(course: string, slug: string) {
  if (!SLUG_RE.test(course) || !SLUG_RE.test(slug)) throw new UserError('Неверный адрес');
  const file = lessonFile(course, slug);
  if (!fs.existsSync(file)) throw new UserError('Урок не найден');
  fs.mkdirSync(TRASH_DIR, { recursive: true });
  fs.renameSync(file, path.join(TRASH_DIR, `${course}--${slug}--${Date.now()}.md`));
  commit(`Урок в корзину: ${course}/${slug}`);
}

/** Поменять местами урок с соседом сверху/снизу. */
export async function moveLesson(course: string, slug: string, dir: -1 | 1) {
  const c = (await getCourses({ drafts: true })).find((x) => x.slug === course);
  if (!c) throw new UserError('Курс не найден');
  const i = c.lessons.findIndex((l) => l.slug === slug);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= c.lessons.length) return;
  // Перенумеровываем весь курс по порядку, чтобы не было одинаковых order.
  const list = [...c.lessons];
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((l, k) => {
    const raw = readLessonRaw(course, l.slug);
    if (!raw || raw.order === k + 1) return;
    const { body, ...rest } = raw;
    const fm: Record<string, unknown> = { title: rest.title, label: rest.label, order: k + 1, draft: rest.draft };
    if (rest.date) fm.date = rest.date;
    if (rest.publishAt) fm.publishAt = rest.publishAt;
    if (rest.description) fm.description = rest.description;
    if (rest.source) fm.source = rest.source;
    writeAtomic(lessonFile(course, l.slug), matter.stringify(body, fm));
  });
  commit(`Порядок уроков: ${course}`);
}

// ---------- курсы ----------

export function readCourseRaw(slug: string) {
  if (!SLUG_RE.test(slug)) return undefined;
  const file = path.join(COURSES_DIR, slug, 'course.json');
  if (!fs.existsSync(file)) return undefined;
  return { slug, ...JSON.parse(fs.readFileSync(file, 'utf8')) } as { slug: string; title: string; description: string; order: number };
}

export function saveCourse(input: { slug: string; title: string; description: string; order: number }, isNew: boolean) {
  if (!SLUG_RE.test(input.slug)) throw new UserError('Адрес курса: только латиница, цифры и дефис');
  if (!input.title.trim()) throw new UserError('Нужно название курса');
  const file = path.join(COURSES_DIR, input.slug, 'course.json');
  if (isNew && fs.existsSync(file)) throw new UserError('Курс с таким адресом уже есть');
  if (!isNew && !fs.existsSync(file)) throw new UserError('Курс не найден');
  writeAtomic(
    file,
    JSON.stringify({ title: input.title.trim(), description: input.description.trim(), order: input.order || 999 }, null, 2) + '\n',
  );
  commit(`${isNew ? 'Новый курс' : 'Правка курса'}: ${input.slug}`);
}

// ---------- картинки ----------

/** Имя файла как в Obsidian (с пробелами и кириллицей можно), но без путей и спецсимволов. */
export function safeMediaName(name: string): string {
  const base = path.basename(name.replace(/\\/g, '/')).replace(/[\x00-\x1f<>:"|?*#%]/g, '').trim();
  const ext = path.extname(base).toLowerCase();
  if (!base || base.startsWith('.') || ![...IMAGE_EXT, ...VIDEO_EXT].includes(ext)) {
    throw new UserError(`«${name}»: можно загружать картинки (${IMAGE_EXT.join(', ')}) и видео (${VIDEO_EXT.join(', ')})`);
  }
  return base;
}

export async function saveMedia(file: File, overwrite = true): Promise<string> {
  const name = safeMediaName(file.name);
  const video = VIDEO_EXT.includes(path.extname(name).toLowerCase());
  const max = video ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > max) throw new UserError(`«${name}» больше ${max / 1024 / 1024} МБ`);
  const target = path.join(MEDIA_DIR, name);
  if (!overwrite && fs.existsSync(target)) return name;
  writeAtomic(target, Buffer.from(await file.arrayBuffer()));
  commit(`${video ? 'Видео' : 'Картинка'}: ${name}`);
  return name;
}

export const mediaExists = (name: string) => fs.existsSync(path.join(MEDIA_DIR, name));

export function referencedImages(md: string): string[] {
  return [...md.matchAll(/!\[\[([^\]|]+?)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1].trim());
}

// ---------- импорт из Obsidian ----------

export interface ImportResult {
  file: string;
  course: string;
  slug: string;
  title: string;
  updated: boolean;
  missing: string[];
}

/**
 * Импорт .md: если урок с таким исходным файлом уже есть (поле source), обновляется только текст,
 * иначе создаётся новый урок в конце курса.
 */
export async function importMarkdown(file: File, course: string, publish: boolean): Promise<ImportResult> {
  const courseData = (await getCourses({ drafts: true })).find((c) => c.slug === course);
  if (!courseData) throw new UserError('Выбери курс');
  const source = path.basename(file.name);
  let body = (await file.text()).replace(/\r\n/g, '\n');
  // Если в файле уже есть frontmatter (например, скачан с сайта), берём из него только текст.
  body = matter(body).content;

  // Ищем урок с тем же исходным файлом во всех курсах.
  for (const c of await getCourses({ drafts: true })) {
    for (const l of c.lessons) {
      const raw = readLessonRaw(c.slug, l.slug);
      if (raw?.source === source) {
        const h1 = body.match(/^# (.+)\n/);
        const newBody = h1 ? body.slice(h1[0].length) : body;
        saveLesson({ ...raw, body: newBody.replace(/^\n+/, '') }, raw.slug);
        return { file: source, course: c.slug, slug: raw.slug, title: raw.title, updated: true, missing: missingImages(newBody) };
      }
    }
  }

  const h1 = body.match(/^# (.+)\n/);
  const name = source.replace(/\.md$/i, '');
  const title = h1 ? h1[1].trim() : name;
  if (h1) body = body.slice(h1[0].length);
  // «Урок 7» -> адрес 7, иначе транслит названия файла.
  const num = name.match(/^урок\s+(\d+[а-я]?)$/i);
  let slug = num ? slugify(num[1]) : slugify(name);
  const taken = new Set(courseData.lessons.map((l) => l.slug));
  for (let k = 2; taken.has(slug) || fs.existsSync(lessonFile(course, slug)); k++) slug = `${slug.replace(/-\d+$/, '')}-${k}`;
  const order = Math.max(0, ...courseData.lessons.map((l) => l.order)) + 1;

  saveLesson({
    course,
    slug,
    title,
    label: name.length <= 20 ? name : 'Урок',
    order,
    date: new Date().toISOString().slice(0, 10),
    draft: !publish,
    source,
    body: body.replace(/^\n+/, ''),
  });
  return { file: source, course, slug, title, updated: false, missing: missingImages(body) };
}

function missingImages(md: string) {
  return referencedImages(md).filter((n) => !mediaExists(n));
}

// ---------- настройки сайта (бегущая строка) ----------

export interface Settings {
  ticker: { showLatest: boolean; items: string[] };
}

const DEFAULT_SETTINGS: Settings = {
  ticker: {
    showLatest: true,
    items: ['на очереди: пределы → производные → градиентный спуск', 'курсы скоро переедут на simplicity.pt'],
  },
};

export function getSettings(): Settings {
  try {
    const data = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    return { ticker: { ...DEFAULT_SETTINGS.ticker, ...data.ticker } };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(s: Settings) {
  writeAtomic(SETTINGS_FILE, JSON.stringify(s, null, 2) + '\n');
  commit('Настройки сайта');
}
