import type { APIRoute } from 'astro';
import { getCourses } from '../../../lib/content';
import {
  VALID_BANNER_IDS,
  VALID_FRAME_IDS,
  VALID_TITLE_IDS,
  resolveActiveCosmetics,
  type AvatarFrameId,
  type ProfileBannerId,
  type ProfileTitleId,
} from '../../../lib/profile-cosmetics';
import { USER_SESSION_COOKIE, getUserBySession, updateUserCosmetics } from '../../../lib/user-auth';
import { computeUserFullStats } from '../../../lib/user-stats';
import { handleAuthError, json, readJsonBody } from '../auth/_util';

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }

  try {
    const body = await readJsonBody<{
      frame?: string;
      title?: string;
      banner?: string;
      pinnedAchievements?: unknown;
    }>(request);

    const courses = await getCourses({ drafts: false });
    const stats = computeUserFullStats(user, courses);
    const patch: {
      frame?: AvatarFrameId;
      title?: ProfileTitleId;
      banner?: ProfileBannerId;
      pinnedAchievements?: string[];
    } = {};

    if (body.frame !== undefined) {
      const f = String(body.frame).trim();
      if (!VALID_FRAME_IDS.has(f)) {
        return json({ error: 'Неизвестная рамка аватарки' }, 400);
      }
      if (!stats.unlocks.frames.has(f as AvatarFrameId)) {
        return json({ error: 'Эта рамка пока не открыта' }, 403);
      }
      patch.frame = f as AvatarFrameId;
    }

    if (body.title !== undefined) {
      const t = String(body.title).trim();
      if (!VALID_TITLE_IDS.has(t)) {
        return json({ error: 'Неизвестный титул' }, 400);
      }
      if (!stats.unlocks.titles.has(t as ProfileTitleId)) {
        return json({ error: 'Этот титул пока не открыт' }, 403);
      }
      patch.title = t as ProfileTitleId;
    }

    if (body.banner !== undefined) {
      const b = String(body.banner).trim();
      if (!VALID_BANNER_IDS.has(b)) {
        return json({ error: 'Неизвестный фон шапки' }, 400);
      }
      if (!stats.unlocks.banners.has(b as ProfileBannerId)) {
        return json({ error: 'Этот фон пока не открыт' }, 403);
      }
      patch.banner = b as ProfileBannerId;
    }

    if (body.pinnedAchievements !== undefined) {
      if (!Array.isArray(body.pinnedAchievements)) {
        return json({ error: 'Некорректный список ачивок витрины' }, 400);
      }
      const unlockedIds = new Set(stats.achievements.filter((a) => a.unlocked).map((a) => a.id));
      const clean: string[] = [];
      for (const item of body.pinnedAchievements) {
        const aid = typeof item === 'string' ? item.trim() : '';
        if (!aid || !unlockedIds.has(aid) || clean.includes(aid)) continue;
        clean.push(aid);
        if (clean.length >= 3) break;
      }
      patch.pinnedAchievements = clean;
    }

    const updated = updateUserCosmetics(user.id, patch);
    const activeCosmetics = resolveActiveCosmetics(updated.username, updated.cosmetics, stats.unlocks);

    return json({
      ok: true,
      cosmetics: updated.cosmetics ?? {},
      activeCosmetics,
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
