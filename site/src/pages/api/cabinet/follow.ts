import type { APIRoute } from 'astro';
import { USER_SESSION_COOKIE, getUserBySession, toggleFollowUser } from '../../../lib/user-auth';
import { handleAuthError, json, readJsonBody } from '../auth/_util';

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }

  try {
    const body = await readJsonBody<{ username?: string; action?: string }>(request);
    const targetUsername = String(body.username ?? '').trim();
    const action = String(body.action ?? '').trim().toLowerCase();
    if (!targetUsername || (action !== 'follow' && action !== 'unfollow')) {
      return json({ error: 'Укажите юзернейм и действие (follow/unfollow)' }, 400);
    }

    const res = toggleFollowUser(user.id, targetUsername, action === 'follow');
    return json({
      ok: true,
      username: res.targetUser.username,
      isFollowing: res.isFollowing,
      isMutual: res.isMutual,
      followersCount: res.followersCount,
      followingCount: res.followingCount,
      mutualCount: res.mutualCount,
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
