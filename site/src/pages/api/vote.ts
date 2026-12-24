// Лайк / дизлайк урока. Один голос на браузер (случайный id в localStorage), голос можно поменять или снять.
import type { APIRoute } from 'astro';
import { getLesson } from '../../lib/content';
import { clientIp, sameOrigin } from '../../lib/ip';
import { castVote, rateLimited } from '../../lib/stats';

export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  if (!sameOrigin(request, url)) return new Response('Bad origin', { status: 403 });
  if (rateLimited('vote:' + clientIp(request, clientAddress), 30)) return new Response('Слишком часто', { status: 429 });
  let d: { course?: string; lesson?: string; voter?: string; value?: number };
  try {
    d = await request.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const voter = String(d.voter ?? '');
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(voter)) return new Response('Bad voter', { status: 400 });
  const lesson = await getLesson(String(d.course ?? ''), String(d.lesson ?? ''));
  if (!lesson) return new Response('Not found', { status: 404 });
  const value = d.value;
  if (value !== 1 && value !== -1 && value !== 0) return new Response('Bad value', { status: 400 });
  const counts = castVote(`${lesson.course}/${lesson.slug}`, voter, value);
  return new Response(JSON.stringify(counts), { headers: { 'Content-Type': 'application/json' } });
};
