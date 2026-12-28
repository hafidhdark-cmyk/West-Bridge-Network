import type { MetadataRoute } from 'next';
import { fetchAdminArticleSummariesFromSupabase } from '@/lib/newsData';
import { getIndexableCategories } from '@/lib/categories';
import { SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Uses lightweight metadata-only query (omitting heavy `content` & base64 images)
  // so Postgres never times out when Googlebot / Bingbot crawl all published article URLs.
  const articles = await fetchAdminArticleSummariesFromSupabase(1000);
  const now = new Date();

  const categoryUrls: MetadataRoute.Sitemap = getIndexableCategories().map((cat) => ({
    url: `${SITE_URL}/category/${cat.slug}`,
    lastModified: now,
    changeFrequency: 'hourly',
    priority: 0.85,
  }));

  const articleUrls: MetadataRoute.Sitemap = articles.map((art) => ({
    url: `${SITE_URL}/news/${art.slug}`,
    lastModified: art.createdAtRaw ? new Date(art.createdAtRaw) : now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1.0,
    },
    ...categoryUrls,
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/disclaimer`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    ...articleUrls,
  ];
}
