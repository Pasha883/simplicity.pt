import type { APIRoute } from 'astro';
import { SITES } from '../lib/site';
import { getCourses } from '../lib/content';

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority?: string;
}

const escXml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const GET: APIRoute = async ({ locals }) => {
  const site = locals.site;
  const origin = SITES[site].url;
  const courses = await getCourses({ publishedOnly: true });
  const allDates = courses.flatMap((c) => c.lessons.map((l) => l.date).filter((d): d is string => Boolean(d))).sort();
  const latestContentDate = allDates.at(-1);

  const entries: SitemapEntry[] = [];

  entries.push(
    {
      loc: `${origin}/`,
      lastmod: latestContentDate,
      changefreq: 'weekly',
      priority: '1.0',
    },
    {
      loc: `${origin}/courses`,
      lastmod: latestContentDate,
      changefreq: 'weekly',
      priority: '0.9',
    },
    {
      loc: `${origin}/tasks`,
      lastmod: latestContentDate,
      changefreq: 'weekly',
      priority: '0.9',
    },
  );

  for (const course of courses) {
    const courseDates = course.lessons.map((l) => l.date).filter((d): d is string => Boolean(d)).sort();
    const courseLastmod = courseDates.at(-1) ?? latestContentDate;
    entries.push({
      loc: `${origin}/courses/${course.slug}`,
      lastmod: courseLastmod,
      changefreq: 'weekly',
      priority: '0.85',
    });

    for (const lesson of course.lessons) {
      entries.push({
        loc: `${origin}/courses/${course.slug}/${lesson.slug}`,
        lastmod: lesson.date ?? courseLastmod,
        changefreq: 'monthly',
        priority: '0.8',
      });
    }
  }

  entries.push({
    loc: `${origin}/privacy`,
    changefreq: 'yearly',
    priority: '0.3',
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((e) => {
      const parts = [`    <loc>${escXml(e.loc)}</loc>`];
      if (e.lastmod) parts.push(`    <lastmod>${escXml(e.lastmod)}</lastmod>`);
      if (e.changefreq) parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
      if (e.priority) parts.push(`    <priority>${e.priority}</priority>`);
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    }),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
    },
  });
};
