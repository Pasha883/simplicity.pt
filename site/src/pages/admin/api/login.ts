import type { APIRoute } from 'astro';
import { clientIp } from '../../../lib/ip';
import { SESSION_COOKIE, createSession, loginBlocked, loginFailed, loginSucceeded, verifyPassword } from '../../../lib/auth';

export const POST: APIRoute = async ({ request, cookies, redirect, clientAddress, url }) => {
  const form = await request.formData();
  const password = String(form.get('password') ?? '');
  let next = String(form.get('next') ?? '/admin');
  if (!next.startsWith('/admin') || next.startsWith('//')) next = '/admin';
  const ip = clientIp(request, clientAddress);

  if (loginBlocked(ip)) return redirect('/admin/login?error=blocked', 303);
  if (!verifyPassword(password)) {
    loginFailed(ip);
    await new Promise((r) => setTimeout(r, 600)); // замедляем перебор
    return redirect(`/admin/login?error=wrong&next=${encodeURIComponent(next)}`, 303);
  }
  loginSucceeded(ip);
  const s = createSession();
  cookies.set(SESSION_COOKIE, s.value, {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: url.protocol === 'https:',
    maxAge: s.maxAge,
  });
  return redirect(next, 303);
};
