import type { APIRoute } from 'astro';
import { deleteReport, updateReportStatus } from '../../../lib/reports';
import { json } from './_util';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.isAdmin) {
    return new Response('Нужно войти', { status: 401 });
  }

  let body: { id?: string; action?: string };
  try {
    body = (await request.json()) as { id?: string; action?: string };
  } catch {
    return new Response('Некорректный JSON', { status: 400 });
  }

  const id = String(body.id ?? '').trim();
  const action = String(body.action ?? '').trim();
  if (!id || !['resolve', 'reopen', 'delete'].includes(action)) {
    return new Response('Некорректный запрос', { status: 400 });
  }

  if (action === 'delete') {
    const ok = deleteReport(id);
    if (!ok) return new Response('Сообщение не найдено', { status: 404 });
    return json({ ok: true, id, deleted: true });
  }

  const nextStatus = action === 'resolve' ? 'resolved' : 'open';
  const item = updateReportStatus(id, nextStatus);
  if (!item) return new Response('Сообщение не найдено', { status: 404 });
  return json({ ok: true, item });
};
