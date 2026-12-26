import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/admin/', '/api/auto-news'],
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'OAI-SearchBot',
          'ClaudeBot',
          'anthropic-ai',
          'PerplexityBot',
          'Google-Extended',
          'Googlebot',
          'Googlebot-News',
          'Mediapartners-Google',
          'Applebot',
          'Applebot-Extended',
          'Bingbot',
          'cohere-ai',
          'Meta-ExternalAgent',
        ],
        allow: '/',
        disallow: ['/admin/', '/api/admin/', '/api/auto-news'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
