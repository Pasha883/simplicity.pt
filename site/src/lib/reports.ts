import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CONTENT_DIR } from './content';

export type TypoReportKind = 'lesson' | 'task' | 'page';
export type TypoReportStatus = 'open' | 'resolved';

export interface TypoReport {
  id: string;
  createdAt: string;
  status: TypoReportStatus;
  resolvedAt?: string;
  kind: TypoReportKind;
  targetId: string;
  targetTitle: string;
  url: string;
  message: string;
  context?: string;
  userId?: string;
  username?: string;
}

const REPORTS_FILE = path.join(CONTENT_DIR, '.reports', 'reports.json');
const MAX_REPORTS = 500;

function readAllRaw(): TypoReport[] {
  try {
    if (!fs.existsSync(REPORTS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(REPORTS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllRaw(items: TypoReport[]): void {
  fs.mkdirSync(path.dirname(REPORTS_FILE), { recursive: true });
  const tmp = `${REPORTS_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(items, null, 2), 'utf8');
  fs.renameSync(tmp, REPORTS_FILE);
}

export function listReports(): TypoReport[] {
  const items = readAllRaw();
  return [...items].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
    return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
  });
}

export function addReport(input: {
  kind: TypoReportKind;
  targetId: string;
  targetTitle: string;
  url: string;
  message: string;
  context?: string;
  userId?: string;
  username?: string;
}): TypoReport {
  const item: TypoReport = {
    id: `rep_${crypto.randomBytes(6).toString('hex')}`,
    createdAt: new Date().toISOString(),
    status: 'open',
    kind: input.kind,
    targetId: input.targetId.trim().slice(0, 120),
    targetTitle: input.targetTitle.replace(/\s+/g, ' ').trim().slice(0, 200),
    url: input.url.trim().slice(0, 240),
    message: input.message.replace(/\s+/g, ' ').trim().slice(0, 500),
    ...(input.context ? { context: input.context.replace(/\s+/g, ' ').trim().slice(0, 240) } : {}),
    ...(input.userId ? { userId: input.userId } : {}),
    ...(input.username ? { username: input.username } : {}),
  };

  const current = readAllRaw();
  current.unshift(item);
  if (current.length > MAX_REPORTS) {
    current.length = MAX_REPORTS;
  }
  writeAllRaw(current);
  return item;
}

export function updateReportStatus(id: string, status: TypoReportStatus): TypoReport | null {
  const current = readAllRaw();
  const target = current.find((r) => r.id === id);
  if (!target) return null;
  target.status = status;
  if (status === 'resolved') {
    target.resolvedAt = new Date().toISOString();
  } else {
    delete target.resolvedAt;
  }
  writeAllRaw(current);
  return target;
}

export function deleteReport(id: string): boolean {
  const current = readAllRaw();
  const next = current.filter((r) => r.id !== id);
  if (next.length === current.length) return false;
  writeAllRaw(next);
  return true;
}
