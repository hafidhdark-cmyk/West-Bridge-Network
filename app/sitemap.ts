import { MetadataRoute } from 'next';
import { fetchArticlesFromSupabase } from '@/lib/newsData';
import { SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await fetchArticlesFromSupabase(500);

  const articleUrls: MetadataRoute.Sitemap = articles.map((art) => ({
    url: `${SITE_URL}/news/${art.slug}`,
    lastModified: art.createdAtRaw ? new Date(art.createdAtRaw) : new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'always',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    ...articleUrls,
  ];
}
