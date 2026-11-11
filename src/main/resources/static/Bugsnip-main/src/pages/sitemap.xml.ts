import type { APIRoute } from 'astro';
import { toolsConfig } from '../config/tools';

export const GET: APIRoute = async () => {
  const siteUrl = 'https://bugsnip.com';
  const currentDate = new Date().toISOString().split('T')[0];

  const staticRoutes = [
    '',
    '/dev',
    '/student',
    '/media',
    '/ai',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/docs',
  ];

  const toolRoutes = toolsConfig.map((t) => t.href || `/${t.category}/${t.slug}`);

  // Deduplicate routes
  const allRoutes = Array.from(new Set([...staticRoutes, ...toolRoutes]));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes
  .map((route) => {
    const isRoot = route === '';
    const isCategory = ['/dev', '/student', '/media', '/ai'].includes(route);
    const priority = isRoot ? '1.0' : isCategory ? '0.9' : '0.8';
    const changefreq = isRoot ? 'daily' : isCategory ? 'daily' : 'weekly';

    return `  <url>
    <loc>${siteUrl}${route}</loc>
    <lastmod>${currentDate}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  })
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
