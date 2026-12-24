import type { APIRoute } from 'astro';
import {
  USER_SESSION_COOKIE,
  deleteUserAccount,
  getUserBySession,
  resetUserProgress,
} from '../../../lib/user-auth';
import { clearUserSessionCookie, handleAuthError, json, readJsonBody } from '../auth/_util';

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  try {
    const body = await readJsonBody<{ action?: string }>(request);
    if (body?.action !== 'reset-progress') {
      return json({ error: 'Неизвестное действие' }, 400);
    }
    const updated = resetUserProgress(user.id);
    return json({ ok: true, progress: updated.progress });
  } catch (err) {
    return handleAuthError(err);
  }
};

export const DELETE: APIRoute = async ({ cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  try {
    deleteUserAccount(user.id);
    clearUserSessionCookie(cookies);
    return json({ ok: true, deleted: true });
  } catch (err) {
    return handleAuthError(err);
  }
};
