import type { APIRoute } from 'astro';
import {
  USER_SESSION_COOKIE,
  getKaggleVerifyCode,
  getUserBySession,
  toUserSummary,
  unlinkKaggleProfile,
  verifyAndLinkKaggleProfile,
} from '../../../lib/user-auth';
import { handleAuthError, json, readJsonBody } from '../auth/_util';

export const GET: APIRoute = async ({ cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  return json({
    kaggle: user.kaggle ?? null,
    verifyCode: getKaggleVerifyCode(user.id),
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  try {
    const body = await readJsonBody<{ action?: string; username?: string }>(request);
    const action = String(body.action ?? 'verify').trim().toLowerCase();
    const verifyCode = getKaggleVerifyCode(user.id);

    if (action === 'unlink') {
      const updated = unlinkKaggleProfile(user.id);
      return json({
        ok: true,
        user: toUserSummary(updated),
        verifyCode,
      });
    }

    const updated = await verifyAndLinkKaggleProfile(user.id, String(body.username ?? ''));
    return json({
      ok: true,
      verified: true,
      user: toUserSummary(updated),
      verifyCode,
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
