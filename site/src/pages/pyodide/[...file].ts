import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { CONTENT_DIR } from '../../lib/content';

const PYODIDE_DIR = path.resolve(path.join(CONTENT_DIR, 'pyodide'));

const MIME_TYPES: Record<string, string> = {
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.zip': 'application/zip',
  '.whl': 'application/octet-stream',
};

export const GET: APIRoute = async ({ params, request }) => {
  const raw = decodeURIComponent(String(params.file ?? '')).trim();
  if (!raw || raw.includes('\0') || raw.includes('\\') || raw.includes('..') || raw.startsWith('/')) {
    return new Response('Not found', { status: 404 });
  }

  const resolved = path.resolve(PYODIDE_DIR, raw);
  if (!resolved.startsWith(PYODIDE_DIR + path.sep) || !fs.existsSync(resolved)) {
    return new Response('Not found', { status: 404 });
  }

  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    return new Response('Not found', { status: 404 });
  }

  const etag = `"py-${stat.size}-${Math.trunc(stat.mtimeMs)}"`;
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Cross-Origin-Resource-Policy': 'same-origin',
      },
    });
  }

  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const stream = Readable.toWeb(
    fs.createReadStream(resolved, { highWaterMark: 1024 * 1024 }),
  ) as unknown as ReadableStream;

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Length': String(stat.size),
      ETag: etag,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
  });
};
