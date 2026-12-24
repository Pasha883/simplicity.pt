import type { APIRoute } from 'astro';
import { renderMarkdown, inlineTitle } from '../../../lib/markdown';
import { handle, json } from './_util';

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const { body, title } = await request.json();
    const { html } = await renderMarkdown(String(body ?? ''));
    return json({ html, titleHtml: inlineTitle(String(title ?? '')) });
  });
