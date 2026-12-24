import type { APIRoute } from 'astro';
import { clearUserSessionCookie, json } from './_util';

export const POST: APIRoute = async ({ cookies }) => {
  clearUserSessionCookie(cookies);
  return json({ ok: true });
};
