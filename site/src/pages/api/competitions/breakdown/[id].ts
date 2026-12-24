import type { APIRoute } from 'astro';
import { getCompetitionBreakdown } from '../../../../lib/competitions';

export const GET: APIRoute = async ({ params }) => {
  const rawId = String(params.id ?? '').trim();
  const doc = await getCompetitionBreakdown(rawId);

  if (!doc) {
    return new Response(JSON.stringify({ error: 'Разбор не найден' }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  return new Response(JSON.stringify(doc), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
};
