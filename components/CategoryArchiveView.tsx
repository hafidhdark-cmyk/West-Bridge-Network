import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdBanner from '@/components/AdBanner';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { CATEGORIES, CategoryItem } from '@/lib/categories';
import { fetchArticlesByCategoryFromSupabase } from '@/lib/newsData';
import { OFFICIAL_WHATSAPP_LINK, SITE_NAME, SITE_URL } from '@/lib/siteConfig';
import { ChevronLeft, ChevronRight, Clock, ArrowRight } from 'lucide-react';

export const CATEGORY_PAGE_SIZE = 24;

export function buildCategoryMetadata(category: CategoryItem, page = 1): Metadata {
  const safePage = Math.max(1, page);
  const pageSuffix = safePage > 1 ? ` — Page ${safePage}` : '';
  const canonicalUrl =
    safePage > 1
      ? `${SITE_URL}/category/${category.slug}/page/${safePage}`
      : `${SITE_URL}/category/${category.slug}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: `${category.name} News${pageSuffix}`,
    description: category.description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: `${category.name} News${pageSuffix} | ${SITE_NAME}`,
      description: category.description,
      images: [
        {
          url: `${SITE_URL}/icon.png`,
          width: 512,
          height: 512,
          alt: `${category.name} — ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${category.name} News${pageSuffix} | ${SITE_NAME}`,
      description: category.description,
    },
  };
}

export default async function CategoryArchiveView({
  category,
  currentPage = 1,
}: {
  category: CategoryItem;
  currentPage?: number;
}) {
  const safePage = Math.max(1, currentPage);
  const { articles, totalCount } = await fetchArticlesByCategoryFromSupabase(
    category.name,
    safePage,
    CATEGORY_PAGE_SIZE
  );

  const totalPages = Math.max(1, Math.ceil(totalCount / CATEGORY_PAGE_SIZE));
  const leadArticle = safePage === 1 ? articles[0] : undefined;
  const gridArticles = leadArticle ? articles.slice(1) : articles;
  const visibleSections = CATEGORIES.filter((c) => !c.hidden && c.slug !== 'discover');

  const sectionUrl = `${SITE_URL}/category/${category.slug}`;
  const pageUrl = safePage > 1 ? `${sectionUrl}/page/${safePage}` : sectionUrl;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name: `${category.name} News${safePage > 1 ? ` — Page ${safePage}` : ''} | ${SITE_NAME}`,
        description: category.description,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: articles.length,
          itemListElement: articles.slice(0, CATEGORY_PAGE_SIZE).map((art, index) => ({
            '@type': 'ListItem',
            position: (safePage - 1) * CATEGORY_PAGE_SIZE + index + 1,
            url: `${SITE_URL}/news/${art.slug}`,
            name: art.title,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: category.name,
            item: sectionUrl,
          },
        ],
      },
    ],
  };

  const buildPageHref = (pageNum: number) =>
    pageNum <= 1 ? `/category/${category.slug}` : `/category/${category.slug}/page/${pageNum}`;

  const pageNumbers: number[] = [];
  const startPage = Math.max(1, safePage - 2);
  const endPage = Math.min(totalPages, safePage + 2);
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header />

      {/* Section Navigation Strip — crawlable links to all editorial desks */}
      <nav aria-label="Editorial sections" className="bg-white border-b border-stone-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ul className="flex items-center gap-1 sm:gap-5 overflow-x-auto no-scrollbar py-2">
            <li>
              <Link
                href="/"
                className="inline-block px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-stone-500 hover:text-[#0B1120] whitespace-nowrap transition-colors"
              >
                Front Page
              </Link>
            </li>
            {visibleSections.map((sec) => {
              const isCurrent = sec.slug === category.slug;
              return (
                <li key={sec.slug}>
                  <Link
                    href={`/category/${sec.slug}`}
                    className={`inline-block px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] whitespace-nowrap transition-colors rounded-md ${
                      isCurrent
                        ? 'bg-[#0B1120] text-white'
                        : 'text-stone-600 hover:text-[#1D4ED8]'
                    }`}
                  >
                    {sec.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-8">
        {/* Breadcrumb + Desk Masthead */}
        <header className="space-y-4 pb-6 border-b-2 border-[#0B1120]">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-stone-500"
          >
            <Link href="/" className="hover:text-[#1D4ED8] transition-colors">
              Front Page
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <Link href={`/category/${category.slug}`} className="text-[#1D4ED8] hover:underline">
              {category.name}
            </Link>
            {safePage > 1 && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
                <span className="text-stone-500">Page {safePage}</span>
              </>
            )}
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <h1 className="text-3xl sm:text-4xl font-bold text-[#0B1120] font-editorial-heading tracking-tight">
                {category.name} Desk
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">{category.description}</p>
            </div>
            <div className="font-editorial-mono text-xs text-stone-500 flex-shrink-0">
              {totalCount.toLocaleString()} published {totalCount === 1 ? 'report' : 'reports'}
              {totalPages > 1 ? ` • Page ${safePage} of ${totalPages}` : ''}
            </div>
          </div>
        </header>

        {articles.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-4">
            <h2 className="text-xl font-bold text-[#0B1120] font-editorial-heading">
              No dispatches on this page
            </h2>
            <p className="text-sm text-stone-600 max-w-md mx-auto">
              Browse the latest reports in {category.name} or return to the Front Page.
            </p>
            <Link
              href={safePage > 1 ? `/category/${category.slug}` : '/'}
              className="inline-flex items-center gap-2 bg-[#0B1120] hover:bg-[#1D4ED8] text-white text-xs font-bold px-6 py-3 rounded-xl transition-colors"
            >
              <span>{safePage > 1 ? `Back to ${category.name} Page 1` : 'Return to Front Page'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <>
            {/* Page 1 Lead Feature Card */}
            {leadArticle && (
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-8 border-b border-stone-300/80">
                <Link
                  href={`/news/${leadArticle.slug}`}
                  className="lg:col-span-7 group block relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-stone-200 border border-stone-300/70"
                >
                  <Image
                    src={leadArticle.imageUrl}
                    alt={leadArticle.title}
                    fill
                    unoptimized={leadArticle.imageUrl.includes('/api/og-image.jpg')}
                    className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    priority
                  />
                </Link>

                <div className="lg:col-span-5 flex flex-col justify-center space-y-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] px-2.5 py-1 rounded bg-[#0B1120] text-white">
                      Lead {category.name}
                    </span>
                    <span className="font-editorial-mono text-[11px] text-stone-500 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {leadArticle.publishedAt}
                    </span>
                  </div>

                  <Link href={`/news/${leadArticle.slug}`} className="group block space-y-2.5">
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors font-editorial-heading leading-tight">
                      {leadArticle.title}
                    </h2>
                    <p className="text-sm text-stone-600 leading-relaxed line-clamp-4">
                      {leadArticle.summary}
                    </p>
                  </Link>

                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="font-editorial-mono text-stone-500">
                      {leadArticle.readTime}
                    </span>
                    <Link
                      href={`/news/${leadArticle.slug}`}
                      className="font-bold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Read Full Report</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {/* Main Archive Grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {gridArticles.map((art) => (
                <article
                  key={art.id}
                  className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden flex flex-col hover:border-stone-300 transition-colors"
                >
                  <Link
                    href={`/news/${art.slug}`}
                    className="group block relative aspect-[16/10] w-full bg-stone-200 overflow-hidden"
                  >
                    <Image
                      src={art.imageUrl}
                      alt={art.title}
                      fill
                      unoptimized={art.imageUrl.includes('/api/og-image.jpg')}
                      className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#1D4ED8]">
                        {art.category}
                      </span>
                      <Link href={`/news/${art.slug}`} className="group block">
                        <h2 className="font-bold text-lg text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors font-editorial-heading leading-snug line-clamp-3">
                          {art.title}
                        </h2>
                      </Link>
                      {art.summary && (
                        <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                          {art.summary}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between font-editorial-mono text-[10px] text-stone-500">
                      <span>{art.publishedAt}</span>
                      <span>{art.readTime}</span>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            {/* SEO-Friendly Crawlable Path Pagination (/category/slug/page/2) */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="pt-6 border-t border-stone-300/80 flex items-center justify-center gap-2 flex-wrap"
              >
                {safePage > 1 && (
                  <Link
                    href={buildPageHref(safePage - 1)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-bold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </Link>
                )}

                {startPage > 1 && (
                  <>
                    <Link
                      href={buildPageHref(1)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-bold text-[#0B1120] hover:border-[#1D4ED8]"
                    >
                      1
                    </Link>
                    {startPage > 2 && <span className="px-1 text-stone-400 text-xs">…</span>}
                  </>
                )}

                {pageNumbers.map((pageNum) => (
                  <Link
                    key={pageNum}
                    href={buildPageHref(pageNum)}
                    aria-current={pageNum === safePage ? 'page' : undefined}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      pageNum === safePage
                        ? 'bg-[#0B1120] text-white border-[#0B1120]'
                        : 'bg-white text-[#0B1120] border-stone-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                    }`}
                  >
                    {pageNum}
                  </Link>
                ))}

                {endPage < totalPages && (
                  <>
                    {endPage < totalPages - 1 && (
                      <span className="px-1 text-stone-400 text-xs">…</span>
                    )}
                    <Link
                      href={buildPageHref(totalPages)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-bold text-[#0B1120] hover:border-[#1D4ED8]"
                    >
                      {totalPages}
                    </Link>
                  </>
                )}

                {safePage < totalPages && (
                  <Link
                    href={buildPageHref(safePage + 1)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-bold text-[#0B1120] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </nav>
            )}
          </>
        )}

        {/* Bottom WhatsApp Dispatch + Ad Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">
          <div className="lg:col-span-8 bg-[#08241E] text-white rounded-2xl p-6 border border-emerald-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="font-editorial-mono text-[10px] uppercase tracking-widest text-emerald-300">
                Real-Time {category.name} Alerts
              </span>
              <h2 className="font-bold text-lg font-editorial-heading">
                Get Breaking {category.name} Stories on WhatsApp
              </h2>
              <p className="text-xs text-emerald-100/80">
                Join the official West Bridge News WhatsApp Group for verified daily dispatches.
              </p>
            </div>
            <a
              href={OFFICIAL_WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-emerald-950 hover:bg-emerald-50 font-extrabold text-xs px-5 py-3 rounded-xl transition-colors inline-flex items-center justify-center gap-2 flex-shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4 text-emerald-700 fill-current" />
              <span>Join WhatsApp Group</span>
            </a>
          </div>
          <div className="lg:col-span-4">
            <AdBanner />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
