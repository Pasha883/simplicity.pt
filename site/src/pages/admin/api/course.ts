import type { APIRoute } from 'astro';
import { saveCourse } from '../../../lib/store';
import { handle, json } from './_util';

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const d = await request.json();
    saveCourse(
      { slug: String(d.slug ?? '').trim(), title: String(d.title ?? ''), description: String(d.description ?? ''), order: Number(d.order) },
      Boolean(d.isNew),
    );
    return json({ ok: true });
  });
