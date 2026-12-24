import type { APIRoute } from 'astro';
import { moveLesson } from '../../../lib/store';
import { handle, json } from './_util';

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const { course, slug, dir } = await request.json();
    await moveLesson(String(course), String(slug), dir < 0 ? -1 : 1);
    return json({ ok: true });
  });
