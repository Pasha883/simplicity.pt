import type { APIRoute } from 'astro';
import { normalizePublishAt } from '../../../lib/content';
import { saveLesson, trashLesson } from '../../../lib/store';
import { handle, json } from './_util';

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const d = await request.json();
    const input = {
      course: String(d.course ?? ''),
      slug: String(d.slug ?? '').trim(),
      title: String(d.title ?? ''),
      label: String(d.label ?? ''),
      order: Number(d.order),
      date: d.date ? String(d.date) : undefined,
      publishAt: normalizePublishAt(d.publishAt),
      draft: Boolean(d.draft),
      description: d.description ? String(d.description) : undefined,
      source: d.source ? String(d.source) : undefined,
      body: String(d.body ?? ''),
    };
    saveLesson(input, d.originalSlug ? String(d.originalSlug) : undefined);
    return json({ ok: true, url: `/courses/${input.course}/${input.slug}` });
  });

export const DELETE: APIRoute = ({ url }) =>
  handle(() => {
    trashLesson(url.searchParams.get('course') ?? '', url.searchParams.get('lesson') ?? '');
    return json({ ok: true });
  });
