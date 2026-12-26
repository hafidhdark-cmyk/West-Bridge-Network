import { NextResponse } from 'next/server';
import { fetchArticleCardsFromSupabase } from '@/lib/newsData';
import { SITE_NAME, SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

function escapeXmlAttr(url: string): string {
  return url
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function GET() {
  const articles = await fetchArticleCardsFromSupabase(50);

  const feedItemsXml = articles
    .map((art) => {
      const pubDate = art.createdAtRaw
        ? new Date(art.createdAtRaw).toUTCString()
        : new Date().toUTCString();

      const articleUrl = `${SITE_URL}/news/${art.slug}`;
      const safeImage =
        art.imageUrl && art.imageUrl.startsWith('https://')
          ? `<media:content url="${escapeXmlAttr(art.imageUrl)}" medium="image" />`
          : '';

      return `
    <item>
      <title><![CDATA[${art.title}]]></title>
      <link>${articleUrl}</link>
      <guid isPermaLink="true">${articleUrl}</guid>
      <description><![CDATA[${art.summary}]]></description>
      <category><![CDATA[${art.category}]]></category>
      <pubDate>${pubDate}</pubDate>
      ${safeImage}
    </item>`;
    })
    .join('');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE_NAME} | Live News Feed</title>
    <link>${SITE_URL}</link>
    <description>Independent West Africa and global news bureau delivering breaking headlines, politics, business, security, and sports reports.</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    ${feedItemsXml}
  </channel>
</rss>`;

  return new NextResponse(rssXml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 's-maxage=600, stale-while-revalidate=60',
    },
  });
}
