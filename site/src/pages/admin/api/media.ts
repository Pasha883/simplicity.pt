import type { APIRoute } from 'astro';
import { saveMedia } from '../../../lib/store';
import { handle, json } from './_util';

// Загрузка картинок (из редактора: вставка Ctrl+V или перетаскивание).
export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const form = await request.formData();
    const names: string[] = [];
    for (const f of form.getAll('file')) if (f instanceof File) names.push(await saveMedia(f));
    return json({ names });
  });
