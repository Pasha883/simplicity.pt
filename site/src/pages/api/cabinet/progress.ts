import type { APIRoute } from 'astro';
import {
  USER_SESSION_COOKIE,
  computeStreak,
  getUserBySession,
  mergeUserProgress,
  toUserSummary,
  type ProgressPatch,
} from '../../../lib/user-auth';
import { handleAuthError, json, readJsonBody } from '../auth/_util';

export const GET: APIRoute = async ({ cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  return json({
    ok: true,
    user: toUserSummary(user),
    progress: user.progress,
    streak: computeStreak(user.progress.activityDays),
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }
  try {
    const patch = await readJsonBody<ProgressPatch>(request);
    const updated = mergeUserProgress(user.id, patch);
    return json({
      ok: true,
      progress: updated.progress,
      streak: computeStreak(updated.progress.activityDays),
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
