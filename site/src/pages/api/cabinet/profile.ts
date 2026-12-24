import type { APIRoute } from 'astro';
import {
  USER_SESSION_COOKIE,
  getUserBySession,
  toUserSummary,
  updateUserProfile,
} from '../../../lib/user-auth';
import { handleAuthError, json, readJsonBody } from '../auth/_util';

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  try {
    const body = await readJsonBody<{
      displayName?: string;
      username?: string;
      publicProfile?: boolean;
      bio?: string;
      theme?: string;
    }>(request);
    const updated = updateUserProfile(user.id, {
      ...(body.displayName !== undefined ? { displayName: String(body.displayName) } : {}),
      ...(body.username !== undefined ? { username: String(body.username) } : {}),
      ...(body.publicProfile !== undefined ? { publicProfile: Boolean(body.publicProfile) } : {}),
      ...(body.bio !== undefined ? { bio: String(body.bio) } : {}),
      ...(body.theme !== undefined ? { theme: String(body.theme) } : {}),
    });
    return json({
      ok: true,
      user: toUserSummary(updated),
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
