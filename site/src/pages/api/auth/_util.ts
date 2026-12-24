import type { AstroCookies } from 'astro';
import {
  USER_SESSION_COOKIE,
  UserAuthError,
  createUserSession,
} from '../../../lib/user-auth';

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function setUserSessionCookie(cookies: AstroCookies, url: URL, userId: string) {
  const session = createUserSession(userId);
  cookies.set(USER_SESSION_COOKIE, session.value, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    maxAge: session.maxAge,
  });
}

export function clearUserSessionCookie(cookies: AstroCookies) {
  cookies.delete(USER_SESSION_COOKIE, { path: '/' });
}

export function handleAuthError(err: unknown): Response {
  if (err instanceof UserAuthError) {
    return json({ error: err.message }, err.status);
  }
  console.error(err);
  return json({ error: 'Ошибка на сервере, попробуйте чуть позже.' }, 500);
}

export async function readJsonBody<T extends Record<string, unknown>>(request: Request): Promise<Partial<T>> {
  try {
    const data = await request.json();
    return data && typeof data === 'object' ? (data as Partial<T>) : {};
  } catch {
    return {};
  }
}
