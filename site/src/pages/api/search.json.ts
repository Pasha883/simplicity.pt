import type { APIRoute } from 'astro';
import { getSearchIndex } from '../../lib/search-index';

export const GET: APIRoute = async () => {
  const items = await getSearchIndex();
  return new Response(JSON.stringify({ items }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
