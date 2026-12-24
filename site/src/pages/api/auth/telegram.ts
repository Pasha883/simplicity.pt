import type { APIRoute } from 'astro';
import { loginOrLinkTelegram, toUserSummary, type TelegramLoginPayload } from '../../../lib/user-auth';
import { handleAuthError, json, readJsonBody, setUserSessionCookie } from './_util';

export const POST: APIRoute = async ({ request, cookies, url, locals }) => {
  try {
    const body = await readJsonBody<TelegramLoginPayload>(request);
    if (!body.id || !body.auth_date || !body.hash) {
      return json({ error: 'Неполные данные авторизации Telegram' }, 400);
    }
    const { user, merged } = loginOrLinkTelegram(body as TelegramLoginPayload, locals.user?.id);
    setUserSessionCookie(cookies, url, user.id);
    return json({
      ok: true,
      merged,
      user: toUserSummary(user),
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
