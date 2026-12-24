import type { APIRoute } from 'astro';
import { clientIp, sameOrigin } from '../../lib/ip';
import { rateLimited } from '../../lib/stats';
import { addReport, type TypoReportKind } from '../../lib/reports';
import { USER_SESSION_COOKIE, getUserBySession } from '../../lib/user-auth';

const VALID_KINDS = new Set<TypoReportKind>(['lesson', 'task', 'page']);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

export const POST: APIRoute = async ({ request, url, cookies, clientAddress }) => {
  if (!sameOrigin(request, url)) {
    return json({ error: 'Запросы разрешены только со страниц сайта' }, 403);
  }
  if (rateLimited(`report:${clientIp(request, clientAddress)}`, 10)) {
    return json({ error: 'Слишком много отправок, подождите минуту' }, 429);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'Некорректный JSON' }, 400);
  }

  const kindRaw = String(body.kind ?? 'page') as TypoReportKind;
  if (!VALID_KINDS.has(kindRaw)) {
    return json({ error: 'Некорректный тип цели' }, 400);
  }

  const message = String(body.message ?? '').replace(/\s+/g, ' ').trim();
  if (message.length < 5 || message.length > 500) {
    return json({ error: 'Опишите неточность подробнее (от 5 до 500 символов)' }, 400);
  }

  const targetId = String(body.targetId ?? '').trim().slice(0, 120) || 'page';
  const targetTitle = String(body.targetTitle ?? '').replace(/\s+/g, ' ').trim().slice(0, 200) || targetId;
  const pageUrl = String(body.url ?? '/').trim().slice(0, 240);
  if (!pageUrl.startsWith('/')) {
    return json({ error: 'Некорректная ссылка страницы' }, 400);
  }

  const contextRaw = typeof body.context === 'string' ? body.context.replace(/\s+/g, ' ').trim().slice(0, 240) : '';
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);

  const saved = addReport({
    kind: kindRaw,
    targetId,
    targetTitle,
    url: pageUrl,
    message,
    ...(contextRaw ? { context: contextRaw } : {}),
    ...(user ? { userId: user.id, username: user.username } : {}),
  });

  return json({ ok: true, id: saved.id }, 200);
};
