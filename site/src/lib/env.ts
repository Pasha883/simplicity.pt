// Переменные окружения: берём из process.env, а если их там нет, то из файла .env рядом с проектом.
// Так одинаково работает и `npm run dev`, и `npm start` на сервере.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

let fileVars: Record<string, string> | null = null;

function loadFile(): Record<string, string> {
  if (fileVars) return fileVars;
  fileVars = {};
  const file = path.resolve('.env');
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m) fileVars[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return fileVars;
}

export function env(name: string): string | undefined {
  return process.env[name] ?? loadFile()[name];
}

/** Сбросить кеш .env (после `npm run set-password` без перезапуска dev-сервера). */
export function reloadEnv() {
  fileVars = null;
}

let devSecret: string | undefined;

/** Локальный ключ живёт до перезапуска dev-сервера. Для запуска собранного сервера нужен свой ключ. */
export function sessionSecret(): string {
  const configured = env('SESSION_SECRET')?.trim();
  if (configured && configured.length >= 32) return configured;
  if (import.meta.env.DEV && configured === undefined) {
    return devSecret ??= randomBytes(32).toString('hex');
  }
  throw new Error('Задайте SESSION_SECRET длиной от 32 символов или выполните npm run set-password.');
}
