// Приём событий статистики со страниц: просмотр, «дочитал», время на странице.
import type { APIRoute } from 'astro';
import { clientIp, sameOrigin } from '../../lib/ip';
import { isBot, isVid, rateLimited, recordRead, recordTime, recordView, trackable } from '../../lib/stats';

export const POST: APIRoute = async ({ request, url, clientAddress, locals, cookies }) => {
  const ok = new Response(null, { status: 204 });
  const ua = request.headers.get('user-agent') ?? '';
  // Свои визиты (вошёл в админку) и боты не считаем.
  if (locals.isAdmin || isBot(ua) || !sameOrigin(request, url)) return ok;
  const ip = clientIp(request, clientAddress);
  if (rateLimited(ip)) return ok;
  let d: { t?: string; p?: string; r?: string; s?: number };
  try {
    d = JSON.parse((await request.text()).slice(0, 2000));
  } catch {
    return ok;
  }
  const raw = String(d.p ?? '');
  if (!trackable(raw)) return ok;
  const p = raw;
  // cookie vid есть только на сайте курсов и только после «Принять все»
  const vid = cookies.get('vid')?.value;
  const withVid = locals.site === 'school' && cookies.get('consent')?.value === 'all' && isVid(vid) ? vid : undefined;
  if (d.t === 'view') recordView(p, String(d.r ?? ''), ua, ip, url.host, withVid);
  else if (d.t === 'read') recordRead(p);
  else if (d.t === 'time') recordTime(p, Number(d.s));
  return ok;
};
