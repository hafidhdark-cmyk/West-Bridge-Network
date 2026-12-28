import { NextResponse } from 'next/server';
import { fetchRecentArticlesForNewsSitemap } from '@/lib/newsData';
import { SITE_NAME, SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  // Google News Sitemap specification requires articles published within the last 48 hours
  const recentArticles = await fetchRecentArticlesForNewsSitemap(48);

  const urlEntries = recentArticles
    .map((art) => {
      const loc = `${SITE_URL}/news/${art.slug}`;
      const pubDate = art.createdAtRaw
        ? new Date(art.createdAtRaw).toISOString()
        : new Date().toISOString();
      const title = escapeXml(art.title || SITE_NAME);

      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${title}</news:title>
    </news:news>
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urlEntries}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
