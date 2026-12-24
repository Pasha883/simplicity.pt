// Выбор в баре cookies (только сайт курсов): «Принять все» или «Только необходимые».
import type { APIRoute } from 'astro';
import { sameOrigin } from '../../lib/ip';
import { isVid, newVid } from '../../lib/stats';

const YEAR = 365 * 24 * 3600;

export const POST: APIRoute = async ({ request, url, locals, cookies }) => {
  if (locals.site !== 'school') return new Response(null, { status: 404 });
  if (!sameOrigin(request, url)) return new Response(null, { status: 403 });
  let choice: unknown;
  try {
    choice = (await request.json())?.choice;
  } catch {}
  if (choice !== 'all' && choice !== 'necessary') return new Response(null, { status: 400 });

  const base = { path: '/', sameSite: 'lax' as const, secure: url.protocol === 'https:', maxAge: YEAR };
  // consent читает и скрипт страницы (чтобы не показывать бар снова), поэтому не HttpOnly
  cookies.set('consent', choice, base);
  if (choice === 'all') {
    const old = cookies.get('vid')?.value;
    cookies.set('vid', isVid(old) ? old : newVid(), { ...base, httpOnly: true });
  } else {
    cookies.delete('vid', { path: '/' });
  }
  return new Response(null, { status: 204 });
};
