import type { APIRoute } from 'astro';
import sharp from 'sharp';
import {
  USER_SESSION_COOKIE,
  UserAuthError,
  clearUserCustomAvatar,
  getUserBySession,
  saveUserCustomAvatar,
  toUserSummary,
} from '../../../lib/user-auth';
import { handleAuthError, json } from '../auth/_util';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

export const POST: APIRoute = async ({ request, cookies }) => {
  const user = getUserBySession(cookies.get(USER_SESSION_COOKIE)?.value);
  if (!user) {
    return json({ error: 'Нужно войти в аккаунт' }, 401);
  }

  try {
    const fd = await request.formData();
    const file = fd.get('avatar');
    if (!(file instanceof File) || file.size <= 0) {
      throw new UserAuthError('Выберите файл изображения', 400);
    }
    if (file.size > MAX_AVATAR_BYTES) {
      throw new UserAuthError('Файл слишком большой — максимум 5 МБ', 413);
    }
    if (!ALLOWED_MIME.has(file.type)) {
      throw new UserAuthError('Поддерживаются PNG, JPG, WebP, GIF и AVIF', 400);
    }

    const input = Buffer.from(await file.arrayBuffer());
    let webpBuf: Buffer;
    try {
      webpBuf = await sharp(input, { limitInputPixels: 25_000_000 })
        .rotate()
        .resize(160, 160, { fit: 'cover', position: 'centre' })
        .webp({ quality: 86 })
        .toBuffer();
    } catch {
      throw new UserAuthError('Не удалось прочитать изображение', 400);
    }

    const updated = saveUserCustomAvatar(user.id, webpBuf);
    return json({
      ok: true,
      user: toUserSummary(updated),
    });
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
    const updated = clearUserCustomAvatar(user.id);
    return json({
      ok: true,
      user: toUserSummary(updated),
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
