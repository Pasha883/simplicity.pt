import type { APIRoute } from 'astro';
import { saveSettings } from '../../../lib/store';
import { handle, json } from './_util';

export const POST: APIRoute = ({ request }) =>
  handle(async () => {
    const d = await request.json();
    const items = (Array.isArray(d.items) ? d.items : []).map((s: unknown) => String(s).trim()).filter(Boolean);
    saveSettings({ ticker: { showLatest: Boolean(d.showLatest), items } });
    return json({ ok: true });
  });
