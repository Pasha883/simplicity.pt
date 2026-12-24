import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_DIR, getCourses, getLesson } from './content';
import { DIFFICULTY_LABEL, TASK_BANK, TOPIC_MAP } from './task-bank';
import { MICRO_SKILLS, SKILL_CLUSTER_MAP } from './micro-skills';

export type SearchItemKind = 'lesson' | 'section' | 'term' | 'task' | 'skill';

export interface SearchItem {
  id: string;
  kind: SearchItemKind;
  title: string;
  subtitle: string;
  url: string;
  badge: string;
  keywords: string;
}

interface SearchCache {
  mtimeKey: string;
  checkedAt: number;
  items: SearchItem[];
}

const g = globalThis as unknown as { __spSearchCache?: SearchCache };
const SLUG_RE = /^[a-z0-9-]+$/;

function coursesMtimeKey(): string {
  const coursesDir = path.join(CONTENT_DIR, 'courses');
  if (!fs.existsSync(coursesDir)) return '0';
  let maxMs = 0;
  let count = 0;
  for (const cSlug of fs.readdirSync(coursesDir)) {
    if (!SLUG_RE.test(cSlug)) continue;
    const cDir = path.join(coursesDir, cSlug);
    if (!fs.statSync(cDir).isDirectory()) continue;
    for (const f of fs.readdirSync(cDir)) {
      if (!f.endsWith('.md') && f !== 'course.json') continue;
      try {
        const st = fs.statSync(path.join(cDir, f));
        if (st.mtimeMs > maxMs) maxMs = st.mtimeMs;
        count += 1;
      } catch {}
    }
  }
  return `${count}:${Math.floor(maxMs)}`;
}

function cleanLineSnippet(raw: string): string {
  return raw
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeHeading(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~$]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extractTermsFromMarkdown(
  rawMd: string,
  toc: { depth: number; id: string; text: string }[],
  courseSlug: string,
  lessonSlug: string,
  lessonLabel: string,
  lessonTitle: string,
): SearchItem[] {
  const out: SearchItem[] = [];
  const seenTerms = new Set<string>();

  // Срезаем YAML frontmatter, если есть.
  const body = rawMd.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  const lines = body.split(/\r?\n/);

  let inFence = false;
  let inMathBlock = false;
  let tocIdx = 0;
  let currentId = '';
  let currentSec = '';

  const UPPER_TERM_RE = /\*\*([А-ЯЁA-Z][А-ЯЁA-Z0-9\s/\-–()]{2,42})\*\*/g;
  const KEY_TERM_RE = /\*\*\*([^*\n]{3,42})\*\*\*/g;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (line.startsWith('$$')) {
      if (line === '$$' || !line.endsWith('$$') || line.length === 2) {
        inMathBlock = !inMathBlock;
      }
      continue;
    }
    if (inMathBlock) continue;

    const hMatch = line.match(/^(#{2,3})\s+(.+)$/);
    if (hMatch) {
      const hNorm = normalizeHeading(hMatch[2]);
      for (let i = tocIdx; i < toc.length; i++) {
        if (normalizeHeading(toc[i].text) === hNorm || i === tocIdx) {
          currentId = toc[i].id;
          currentSec = toc[i].text;
          tocIdx = i + 1;
          break;
        }
      }
      continue;
    }

    if (!line || line.startsWith('|') || line.startsWith('![[')) continue;
    const snippet = cleanLineSnippet(line).slice(0, 140);

    const addTerm = (rawTerm: string, requireAllCaps: boolean) => {
      const clean = rawTerm.replace(/\s+/g, ' ').trim();
      if (clean.length < 3 || clean.length > 42) return;
      if (requireAllCaps && /[а-яёa-z]/.test(clean)) return;
      if (!/[А-ЯЁA-Zа-яёa-z]/.test(clean)) return;
      const key = clean.toLowerCase();
      if (seenTerms.has(key)) return;
      seenTerms.add(key);

      const url = currentId
        ? `/courses/${courseSlug}/${lessonSlug}#${currentId}`
        : `/courses/${courseSlug}/${lessonSlug}`;

      out.push({
        id: `term:${courseSlug}/${lessonSlug}:${key}`,
        kind: 'term',
        title: clean,
        subtitle: `${lessonLabel}: ${lessonTitle}${currentSec ? ` · ${currentSec}` : ''}`,
        url,
        badge: 'Термин',
        keywords: `${clean} ${currentSec} ${snippet}`,
      });
    };

    for (const m of line.matchAll(UPPER_TERM_RE)) {
      addTerm(m[1], true);
    }
    for (const m of line.matchAll(KEY_TERM_RE)) {
      addTerm(m[1], false);
    }
  }

  return out;
}

export async function getSearchIndex(): Promise<SearchItem[]> {
  const now = Date.now();
  const cached = g.__spSearchCache;
  if (cached && now - cached.checkedAt < 5000) {
    return cached.items;
  }

  const mtimeKey = coursesMtimeKey();
  if (cached && cached.mtimeKey === mtimeKey) {
    cached.checkedAt = now;
    return cached.items;
  }

  const items: SearchItem[] = [];
  const courses = await getCourses({ publishedOnly: true });

  for (const c of courses) {
    for (const l of c.lessons) {
      items.push({
        id: `lesson:${c.slug}/${l.slug}`,
        kind: 'lesson',
        title: l.plain,
        subtitle: `${c.title} · ${l.label}${l.description ? ` — ${l.description}` : ''}`,
        url: `/courses/${c.slug}/${l.slug}`,
        badge: l.label,
        keywords: `${c.title} ${l.label} ${l.slug} ${l.description ?? ''}`,
      });

      const full = await getLesson(c.slug, l.slug);
      const toc = full?.toc ?? [];
      for (const sec of toc) {
        items.push({
          id: `sec:${c.slug}/${l.slug}#${sec.id}`,
          kind: 'section',
          title: sec.text,
          subtitle: `${l.label}: ${l.plain}`,
          url: `/courses/${c.slug}/${l.slug}#${sec.id}`,
          badge: `${l.label} §`,
          keywords: `${c.title} ${l.plain} ${sec.text}`,
        });
      }

      const mdPath = path.join(CONTENT_DIR, 'courses', c.slug, `${l.slug}.md`);
      if (fs.existsSync(mdPath)) {
        try {
          const rawMd = fs.readFileSync(mdPath, 'utf8');
          items.push(...extractTermsFromMarkdown(rawMd, toc, c.slug, l.slug, l.label, l.plain));
        } catch {}
      }
    }
  }

  for (const sk of MICRO_SKILLS) {
    const cluster = SKILL_CLUSTER_MAP[sk.cluster];
    items.push({
      id: `skill:${sk.id}`,
      kind: 'skill',
      title: sk.title,
      subtitle: `${cluster?.title ?? sk.cluster} — ${sk.description}`,
      url: `/tasks?skill=${sk.id}`,
      badge: cluster?.shortTitle ?? 'Навык',
      keywords: `${sk.shortTitle} ${cluster?.title ?? ''} ${sk.description}`,
    });
  }

  for (const task of TASK_BANK) {
    const topic = TOPIC_MAP[task.topic];
    const snippet = task.prompt.length > 110 ? `${task.prompt.slice(0, 107).trimEnd()}…` : task.prompt;
    items.push({
      id: `task:${task.id}`,
      kind: 'task',
      title: task.title,
      subtitle: `${topic?.shortTitle ?? task.topic} · ${DIFFICULTY_LABEL[task.difficulty]} — ${snippet}`,
      url: `/tasks?task=${task.id}`,
      badge: topic?.shortTitle ?? 'Задача',
      keywords: `${topic?.title ?? ''} ${DIFFICULTY_LABEL[task.difficulty]} ${task.prompt} ${task.id}`,
    });
  }

  g.__spSearchCache = { mtimeKey, checkedAt: now, items };
  return items;
}
