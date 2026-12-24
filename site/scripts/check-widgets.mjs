#!/usr/bin/env node
// Валидатор всех интерактивных виджетов во всех уроках (content/courses/**/*.md).
// Запуск: npm run check:widgets
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { parseWidgetBlock, parseBlockConfig, compileSafeExpr } = await import(
  pathToFileURL(path.join(rootDir, 'src/lib/widgets.ts')).href,
);
const { parseDiagramBlock, renderDiagramHtml } = await import(
  pathToFileURL(path.join(rootDir, 'src/lib/diagrams.ts')).href,
);

const COURSES_DIR = path.join(rootDir, 'content', 'courses');
const WIDGET_FENCE_RE = /^(`{3,})(interactive|widget|sandbox|diagram|figure)\s*$/i;

function walkMd(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkMd(full));
    else if (ent.isFile() && ent.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function extractBlocks(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let inBlock = false;
  let fence = '';
  let startLine = 0;
  let buf = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inBlock) {
      const m = line.trim().match(WIDGET_FENCE_RE);
      if (m) {
        inBlock = true;
        fence = m[1];
        startLine = i + 1;
        buf = [m[2].toLowerCase()];
      }
    } else if (line.trim() === fence) {
      const [lang, ...rest] = buf;
      blocks.push({ startLine, lang, body: rest.join('\n') });
      inBlock = false;
    } else {
      buf.push(line);
    }
  }
  if (inBlock) {
    blocks.push({ startLine, lang: buf[0] ?? 'interactive', body: '', unclosed: true });
  }
  return blocks;
}

const files = walkMd(COURSES_DIR).sort();
let totalWidgets = 0;
let totalDiagrams = 0;
let lessonsWithBlocks = 0;
let errors = 0;

for (const file of files) {
  const rel = path.relative(rootDir, file).replace(/\\/g, '/');
  const raw = fs.readFileSync(file, 'utf8');
  const blocks = extractBlocks(raw);
  if (blocks.length === 0) continue;

  lessonsWithBlocks += 1;
  const quizIds = new Set();

  for (const blk of blocks) {
    const isDiagram = blk.lang === 'diagram' || blk.lang === 'figure';
    if (isDiagram) totalDiagrams += 1;
    else totalWidgets += 1;

    if (blk.unclosed) {
      console.error(`FAIL ${rel}:${blk.startLine} — незакрытый блок \`\`\``);
      errors += 1;
      continue;
    }

    if (isDiagram) {
      const res = parseDiagramBlock(blk.body, {
        parseConfig: parseBlockConfig,
        compileExpr: compileSafeExpr,
      });
      if (!res.ok) {
        console.error(`FAIL ${rel}:${blk.startLine} (diagram) — ${res.error}`);
        errors += 1;
        continue;
      }
      renderDiagramHtml(res, compileSafeExpr);
      console.log(`  OK  ${rel}:${blk.startLine} -> diagram:${res.type}`);
      continue;
    }

    const res = parseWidgetBlock(blk.body);
    if (!res.ok) {
      console.error(`FAIL ${rel}:${blk.startLine} (${res.rawType ?? '?'}) — ${res.error}`);
      errors += 1;
      continue;
    }
    if (res.type === 'quiz') {
      const qid = String(res.config.id ?? 'default');
      if (quizIds.has(qid)) {
        console.error(`FAIL ${rel}:${blk.startLine} (quiz) — дублирующийся id="${qid}" в одном уроке`);
        errors += 1;
      }
      quizIds.add(qid);
    }
    console.log(`  OK  ${rel}:${blk.startLine} -> ${res.type} (${res.title})`);
  }
}

console.log(
  `\nChecked ${files.length} lessons: ${totalWidgets} interactive widgets + ${totalDiagrams} diagrams across ${lessonsWithBlocks} lessons.`,
);
if (errors > 0) {
  console.error(`Found ${errors} widget error(s).`);
  process.exit(1);
}
