// Картинки уроков: отдаём уменьшенную webp-версию нужной ширины и кешируем её на диске.
// Оригиналы из Obsidian бывают по 1+ МБ, так что это заметно ускоряет загрузку.
import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import sharp from 'sharp';
import { CONTENT_DIR, MEDIA_DIR } from '../../lib/content';

const WIDTHS = [480, 720, 960, 1440];
const CACHE_DIR = path.join(CONTENT_DIR, '.cache', 'media');
const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const stream = (file: string, start?: number, end?: number) =>
  Readable.toWeb(fs.createReadStream(file, { start, end })) as unknown as ReadableStream;

export const GET: APIRoute = async ({ params, url, request }) => {
  const name = decodeURIComponent(params.file ?? '');
  const file = path.resolve(MEDIA_DIR, name);
  if (!file.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(file)) {
    return new Response('Not found', { status: 404 });
  }
  const ext = path.extname(file).toLowerCase();
  const headers = { 'Cache-Control': 'public, max-age=604800' };

  // Видео: отдаём кусками по запросу браузера (перемотка, iPhone без этого не играет).
  if (ext === '.mp4' || ext === '.webm') {
    const size = fs.statSync(file).size;
    const base = { ...headers, 'Content-Type': TYPES[ext], 'Accept-Ranges': 'bytes' };
    const m = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
    if (m && (m[1] || m[2])) {
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
      const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
      }
      return new Response(stream(file, start, end), {
        status: 206,
        headers: { ...base, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) },
      });
    }
    return new Response(stream(file), { headers: { ...base, 'Content-Length': String(size) } });
  }

  const w = Number(url.searchParams.get('w'));
  // GIF и SVG отдаём как есть: анимацию и вектор не трогаем.
  if (!WIDTHS.includes(w) || ext === '.gif' || ext === '.svg') {
    return new Response(fs.readFileSync(file), {
      headers: { ...headers, 'Content-Type': TYPES[ext] ?? 'application/octet-stream' },
    });
  }

  const stat = fs.statSync(file);
  const key = `${Buffer.from(name).toString('base64url')}-${stat.mtimeMs}-${w}.webp`;
  const out = path.join(CACHE_DIR, key);
  if (!fs.existsSync(out)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    await sharp(file).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
  }
  return new Response(fs.readFileSync(out), { headers: { ...headers, 'Content-Type': 'image/webp' } });
};
