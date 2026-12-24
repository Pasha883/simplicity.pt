import type { APIRoute } from 'astro';
import { SITES } from '../lib/site';

export const GET: APIRoute = ({ locals }) => {
  const site = locals.site;
  const baseUrl = SITES[site].url;

  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /cabinet',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ];

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
