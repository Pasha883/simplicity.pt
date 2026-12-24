import type { APIRoute } from 'astro';
import {
  USER_SESSION_COOKIE,
  getUserBySession,
  toUserSummary,
  unlinkProvider,
} from '../../../lib/user-auth';
import { handleAuthError, json, readJsonBody } from '../auth/_util';

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  try {
    const body = await readJsonBody<{ provider?: string }>(request);
    if (body.provider !== 'telegram' && body.provider !== 'sml') {
      return json({ error: 'Некорректный провайдер для отвязки' }, 400);
    }
    const updated = unlinkProvider(user.id, body.provider);
    return json({
      ok: true,
      user: toUserSummary(updated),
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
