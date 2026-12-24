#!/usr/bin/env node
// Скачивает минимальный self-hosted бандл Pyodide 0.27.5 (ядро + numpy + pandas и их зависимости)
// в site/content/pyodide/, чтобы браузер грузил Python только со своего VPS без CDN.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PYODIDE_VERSION = '0.27.5';
const BASE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const CORE_FILES = [
  'pyodide.mjs',
  'pyodide.asm.js',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];
const ROOT_PACKAGES = ['numpy', 'pandas'];

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.resolve(process.env.CONTENT_DIR ?? path.join(rootDir, 'content'));
const outDir = path.join(contentDir, 'pyodide');

fs.mkdirSync(outDir, { recursive: true });

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function fetchBuffer(relName) {
  const url = `${BASE_URL}${relName}`;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} при скачивании ${url}`);
  }
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

async function ensureFile(relName, expectedSha256) {
  const safeRel = relName.replace(/^\/+/, '');
  if (!safeRel || safeRel.includes('..') || safeRel.includes('\\')) {
    throw new Error(`Некорректное имя файла: ${relName}`);
  }
  const target = path.join(outDir, safeRel);
  fs.mkdirSync(path.dirname(target), { recursive: true });

  if (fs.existsSync(target)) {
    const existing = fs.readFileSync(target);
    if (existing.length > 0 && (!expectedSha256 || sha256Hex(existing) === expectedSha256)) {
      return { file: safeRel, bytes: existing.length, downloaded: false };
    }
  }

  const buf = await fetchBuffer(safeRel);
  if (expectedSha256) {
    const actual = sha256Hex(buf);
    if (actual !== expectedSha256) {
      throw new Error(`Не совпал sha256 для ${safeRel}: ${actual} !== ${expectedSha256}`);
    }
  }
  const tmp = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, target);
  return { file: safeRel, bytes: buf.length, downloaded: true };
}

console.log(`→ Скачиваю базовый Pyodide v${PYODIDE_VERSION} в ${outDir}`);
const results = [];
for (const core of CORE_FILES) {
  const r = await ensureFile(core);
  results.push(r);
  console.log(`  ${r.downloaded ? 'GET ' : 'SKIP'} ${r.file} (${(r.bytes / 1024).toFixed(1)} KB)`);
}

const lockPath = path.join(outDir, 'pyodide-lock.json');
const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
const packagesMap = lock?.packages ?? {};

const needed = new Map();
const queue = [...ROOT_PACKAGES];

while (queue.length > 0) {
  const rawName = String(queue.shift() ?? '').trim();
  if (!rawName) continue;
  const key = packagesMap[rawName]
    ? rawName
    : Object.keys(packagesMap).find((k) => k.toLowerCase() === rawName.toLowerCase());
  if (!key) {
    throw new Error(`Пакет "${rawName}" не найден в pyodide-lock.json`);
  }
  if (needed.has(key)) continue;
  const pkg = packagesMap[key];
  needed.set(key, pkg);
  for (const dep of pkg.depends ?? []) {
    if (!needed.has(dep)) queue.push(dep);
  }
}

console.log(`→ Найдено пакетов для [numpy, pandas]: ${Array.from(needed.keys()).join(', ')}`);

const pkgEntries = Array.from(needed.values());
for (const pkg of pkgEntries) {
  if (!pkg.file_name) continue;
  const r = await ensureFile(pkg.file_name, pkg.sha256);
  results.push(r);
  console.log(`  ${r.downloaded ? 'GET ' : 'SKIP'} ${r.file} (${(r.bytes / 1024).toFixed(1)} KB)`);
}

const totalBytes = results.reduce((acc, r) => acc + r.bytes, 0);
const dlCount = results.filter((r) => r.downloaded).length;
console.log(
  `OK: ${results.length} файлов (${dlCount} скачано, ${results.length - dlCount} из кэша), всего ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`,
);
