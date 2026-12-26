import React from 'react';
import type { Metadata } from 'next';
import ArticlePageClient from './ArticlePageClient';
import { getArticleBySlug } from '@/lib/newsData';
import { SITE_NAME, SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface ArticleDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: ArticleDetailPageProps): Promise<Metadata> {
  const slug = params?.slug || '';
  const article = await getArticleBySlug(slug);

  const rawTitle = article ? article.title : 'Journalistic Integrity & Speed';
  const fullSocialTitle = article ? `${article.title} | ${SITE_NAME}` : `${SITE_NAME} | Journalistic Integrity & Speed`;
  const pageDescription = article?.summary || 'Read top journalistic reports, breaking news, and investigative coverage across West Africa on West Bridge News.';
  const canonicalUrl = `${SITE_URL}/news/${slug}`;
  const ogImageUrl = `${SITE_URL}/api/og-image.jpg?slug=${slug}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: rawTitle,
    description: pageDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullSocialTitle,
      description: pageDescription,
      url: canonicalUrl,
      siteName: 'West Bridge News',
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          alt: article?.title || 'West Bridge News Report',
          type: 'image/jpeg',
        },
      ],
      locale: 'en_US',
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: fullSocialTitle,
      description: pageDescription,
      images: [ogImageUrl],
      site: '@WestBridgeNet',
    },
    other: {
      'og:image:secure_url': ogImageUrl,
      'og:image:type': 'image/jpeg',
      'og:image:width': '1200',
      'og:image:height': '630',
    },
  };
}

export default async function ArticleDetailPage({ params }: ArticleDetailPageProps) {
  const slug = params?.slug;
  const initialArticle = await getArticleBySlug(slug);

  const jsonLdArticle = initialArticle
    ? {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: initialArticle.title,
        description: initialArticle.summary,
        image: [initialArticle.imageUrl || `${SITE_URL}/logo.png`],
        datePublished: initialArticle.createdAtRaw || new Date().toISOString(),
        dateModified: initialArticle.createdAtRaw || new Date().toISOString(),
        copyrightYear: 2026,
        copyrightNotice: '© 2026 West Bridge News (WBN). All Rights Reserved.',
        copyrightHolder: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
        },
        author: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          logo: {
            '@type': 'ImageObject',
            url: `${SITE_URL}/logo.png`,
          },
        },
        'mainEntityOfPage': {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/news/${initialArticle.slug}`,
        },
      }
    : null;

  return (
    <>
      {jsonLdArticle && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdArticle) }}
        />
      )}
      <ArticlePageClient slug={slug} initialArticle={initialArticle} />
    </>
  );
}
