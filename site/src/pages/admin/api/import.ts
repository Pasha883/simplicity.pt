import type { APIRoute } from 'astro';
import { importMarkdown, saveMedia, UserError, type ImportResult } from '../../../lib/store';
import { handle, json } from './_util';

// Импорт из Obsidian: сначала сохраняем картинки, потом .md (тогда проверка «не хватает картинок» честная).
export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const form = await request.formData();
    const course = String(form.get('course') ?? '');
    const publish = form.get('publish') === '1';
    const files = form.getAll('file').filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) throw new UserError('Нет файлов');

    const images: string[] = [];
    const errors: string[] = [];
    for (const f of files.filter((f) => !f.name.toLowerCase().endsWith('.md'))) {
      try {
        images.push(await saveMedia(f));
      } catch (e) {
        errors.push(e instanceof UserError ? e.message : `${f.name}: не удалось сохранить`);
      }
    }
    const lessons: ImportResult[] = [];
    for (const f of files.filter((f) => f.name.toLowerCase().endsWith('.md'))) {
      try {
        lessons.push(await importMarkdown(f, course, publish));
      } catch (e) {
        errors.push(e instanceof UserError ? `${f.name}: ${e.message}` : `${f.name}: ошибка импорта`);
      }
    }
    return json({ images, lessons, errors });
  });
