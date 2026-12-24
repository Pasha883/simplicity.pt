import type { APIRoute } from 'astro';
import { getCourses } from '../../../lib/content';
import {
  VALID_BANNER_IDS,
  VALID_FRAME_IDS,
  VALID_TITLE_IDS,
  type AvatarFrameId,
  type ProfileBannerId,
  type ProfileTitleId,
} from '../../../lib/profile-cosmetics';
import { UserAuthError, adminUpdateCosmeticGrants } from '../../../lib/user-auth';
import { computeUserFullStats } from '../../../lib/user-stats';
import { json } from './_util';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.isAdmin) {
    return json({ error: 'Нужен вход администратора' }, 401);
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'Некорректный JSON' }, 400);
  }

  const username = String(body.username ?? '').trim();
  const mode = body.mode === 'revoke' ? 'revoke' : body.mode === 'equip' ? 'equip' : 'grant';
  const equip = Boolean(body.equip);
  const frame = body.frame ? String(body.frame).trim() : undefined;
  const title = body.title ? String(body.title).trim() : undefined;
  const banner = body.banner ? String(body.banner).trim() : undefined;

  if (!username) {
    return json({ error: 'Укажите @username пользователя' }, 400);
  }
  if (frame && !VALID_FRAME_IDS.has(frame)) {
    return json({ error: 'Неизвестная рамка' }, 400);
  }
  if (title && !VALID_TITLE_IDS.has(title)) {
    return json({ error: 'Неизвестный титул' }, 400);
  }
  if (banner && !VALID_BANNER_IDS.has(banner)) {
    return json({ error: 'Неизвестный фон' }, 400);
  }
  if (!frame && !title && !banner) {
    return json({ error: 'Выберите рамку, титул или фон' }, 400);
  }
  if (mode !== 'equip' && (frame === 'none' || title === 'none' || banner === 'none')) {
    return json({ error: 'Для выдачи или отзыва выберите конкретный элемент' }, 400);
  }

  try {
    const updated = adminUpdateCosmeticGrants(username, {
      mode,
      equip,
      ...(frame ? { frame: frame as AvatarFrameId } : {}),
      ...(title ? { title: title as ProfileTitleId } : {}),
      ...(banner ? { banner: banner as ProfileBannerId } : {}),
    });
    const courses = await getCourses({ drafts: true });
    const stats = computeUserFullStats(updated, courses);
    return json({
      ok: true,
      username: updated.username,
      cosmetics: updated.cosmetics ?? {},
      activeCosmetics: stats.activeCosmetics,
      unlocked: {
        frames: [...stats.unlocks.frames],
        titles: [...stats.unlocks.titles],
        banners: [...stats.unlocks.banners],
      },
    });
  } catch (err) {
    if (err instanceof UserAuthError) {
      return json({ error: err.message }, err.status);
    }
    return json({ error: 'Ошибка сервера' }, 500);
  }
};
