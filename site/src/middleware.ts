import { defineMiddleware } from 'astro:middleware';
import { SESSION_COOKIE, verifySession } from './lib/auth';
import { USER_SESSION_COOKIE, getUserBySession, toUserSummary } from './lib/user-auth';
import { sameOrigin } from './lib/ip';
import { originsFor } from './lib/site';
import { sessionSecret } from './lib/env';

if (import.meta.env.PROD) sessionSecret();

const PUBLIC_ADMIN = new Set(['/admin/login', '/admin/api/login']);

export const onRequest = defineMiddleware(async (ctx, next) => {
  const path = ctx.url.pathname.replace(/\/+$/, '') || '/';
  ctx.locals.site = 'school';
  ctx.locals.origins = originsFor(ctx.url);
  if (path.startsWith('/pyodide/') || path.startsWith('/og/')) return next();

  ctx.locals.isAdmin = verifySession(ctx.cookies.get(SESSION_COOKIE)?.value);
  const userRec = getUserBySession(ctx.cookies.get(USER_SESSION_COOKIE)?.value);
  ctx.locals.user = userRec ? toUserSummary(userRec) : null;

  if (
    (path.startsWith('/api/auth/') || path.startsWith('/api/cabinet/')) &&
    ctx.request.method !== 'GET' &&
    ctx.request.method !== 'HEAD' &&
    !sameOrigin(ctx.request, ctx.url)
  ) {
    return new Response(JSON.stringify({ error: 'Запросы разрешены только со страниц simplicity.pt.' }), {
      status: 403,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (path === '/admin' || path.startsWith('/admin/')) {
    // Изменяющие запросы принимаем только с нашего же сайта.
    if (ctx.request.method !== 'GET' && ctx.request.method !== 'HEAD') {
      const origin = ctx.request.headers.get('origin');
      if (!origin || new URL(origin).host !== ctx.url.host) {
        return new Response('Bad origin', { status: 403 });
      }
    }
    if (!ctx.locals.isAdmin && !PUBLIC_ADMIN.has(path)) {
      if (path.startsWith('/admin/api/')) return new Response('Нужно войти', { status: 401 });
      return ctx.redirect(`/admin/login?next=${encodeURIComponent(ctx.url.pathname + ctx.url.search)}`);
    }
    const res = await next();
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex');
    return res;
  }
  return next();
});
