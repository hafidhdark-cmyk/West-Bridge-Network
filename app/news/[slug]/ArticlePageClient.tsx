'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdBanner from '@/components/AdBanner';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import ArticleClientActions from './ArticleClientActions';
import { getArticleBySlug, fetchArticleCardsFromSupabase, Article } from '@/lib/newsData';
import { categoryToSlug } from '@/lib/categories';
import { OFFICIAL_WHATSAPP_LINK } from '@/lib/siteConfig';
import { ChevronRight, FileX, ArrowRight } from 'lucide-react';

interface ArticlePageClientProps {
  slug: string;
  initialArticle?: Article;
  initialRelatedStories?: Article[];
}

export default function ArticlePageClient({
  slug,
  initialArticle,
  initialRelatedStories = [],
}: ArticlePageClientProps) {
  const [article, setArticle] = useState<Article | undefined>(initialArticle);
  const [relatedStories, setRelatedStories] = useState<Article[]>(initialRelatedStories);
  const [loading, setLoading] = useState<boolean>(!initialArticle);

  useEffect(() => {
    let isMounted = true;

    if (!initialArticle) {
      getArticleBySlug(slug).then((found) => {
        if (isMounted) {
          if (found) setArticle(found);
          setLoading(false);
        }
      });
    }

    if (initialRelatedStories.length === 0) {
      fetchArticleCardsFromSupabase(12).then((all) => {
        if (isMounted && all && all.length > 0) {
          const others = all.filter((item) => item.slug !== slug);
          const sameCategory = initialArticle
            ? others.filter(
                (item) => item.category.toLowerCase() === initialArticle.category.toLowerCase()
              )
            : [];
          const rest = others.filter((item) => !sameCategory.some((s) => s.id === item.id));
          setRelatedStories([...sameCategory, ...rest].slice(0, 6));
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [slug, initialArticle, initialRelatedStories.length]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
        <Header />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-20 space-y-6 animate-pulse">
          <div className="h-4 bg-stone-300/70 rounded w-1/4" />
          <div className="h-10 bg-stone-300/70 rounded w-5/6" />
          <div className="aspect-[16/9] bg-stone-300/70 rounded-xl w-full" />
          <div className="space-y-3">
            <div className="h-4 bg-stone-300/70 rounded w-full" />
            <div className="h-4 bg-stone-300/70 rounded w-11/12" />
            <div className="h-4 bg-stone-300/70 rounded w-4/5" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F7F5F0]">
        <Header />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-24 text-center space-y-6">
          <div className="w-16 h-16 bg-stone-200 text-stone-500 rounded-full flex items-center justify-center mx-auto">
            <FileX className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1120] font-editorial-heading">
              Article Has Been Removed
            </h1>
            <p className="text-stone-600 text-sm max-w-md mx-auto leading-relaxed">
              The news report you are looking for has been deleted by the editorial team or is no longer available on West Bridge News.
            </p>
          </div>
          <Link
            href="/"
            className="inline-block bg-[#0B1120] hover:bg-[#1D4ED8] text-white font-bold text-xs px-8 py-3.5 rounded-xl shadow-xs transition-colors"
          >
            ← Return to Front Page
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0] pb-24 lg:pb-0">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {/* Crisp Editorial Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[11px] text-stone-500 font-semibold mb-5 sm:mb-7 pb-3 border-b border-stone-300/80 overflow-x-auto no-scrollbar"
        >
          <Link
            href="/"
            className="hover:text-[#1D4ED8] flex-shrink-0 uppercase tracking-[0.12em] font-bold"
          >
            Front Page
          </Link>
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-stone-400" />
          <Link
            href={`/category/${categoryToSlug(article.category)}`}
            className="text-[#1D4ED8] hover:underline uppercase tracking-[0.12em] font-bold flex-shrink-0"
          >
            {article.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 flex-shrink-0 text-stone-400" />
          <span className="text-stone-400 line-clamp-1">{article.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative">
          <ArticleClientActions article={article} />

          {/* Desktop Right Rail */}
          <aside className="lg:col-span-3 space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="bg-[#08241E] text-white rounded-2xl p-5 border border-emerald-900/70 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center flex-shrink-0">
                  <WhatsAppIcon className="w-4 h-4 text-emerald-300 fill-current" />
                </div>
                <div>
                  <span className="block font-editorial-mono text-[9px] uppercase tracking-widest text-emerald-300">
                    Live Dispatch
                  </span>
                  <h3 className="font-bold text-sm font-editorial-heading leading-tight">
                    WBN WhatsApp Group
                  </h3>
                </div>
              </div>
              <p className="text-xs text-emerald-100/85 leading-relaxed">
                Get breaking West Africa stories and verified alerts directly on your phone.
              </p>
              <a
                href={OFFICIAL_WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white text-emerald-950 hover:bg-emerald-50 font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 w-full"
              >
                <WhatsAppIcon className="w-4 h-4 text-emerald-700 fill-current" />
                <span>Join WhatsApp Group</span>
              </a>
            </div>

            {relatedStories.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/90 p-5">
                <h3 className="font-extrabold text-[11px] uppercase tracking-[0.16em] text-[#0B1120] border-b-2 border-[#0B1120] pb-2.5 mb-3">
                  More Dispatches
                </h3>
                <div className="divide-y divide-stone-200/70">
                  {relatedStories.slice(0, 3).map((item) => (
                    <Link
                      key={item.id}
                      href={`/news/${item.slug}`}
                      className="group py-3 first:pt-1 last:pb-0 block space-y-1"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-xs text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug font-editorial-heading">
                        {item.title}
                      </h4>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <AdBanner />
          </aside>
        </div>

        {/* Continue Reading Strip (Bottom of Article) */}
        {relatedStories.length > 0 && (
          <section className="mt-12 pt-8 border-t-2 border-[#0B1120] space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B1120] font-editorial-heading">
                Continue Reading
              </h2>
              <Link
                href={`/category/${categoryToSlug(article.category)}`}
                className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
              >
                <span>More {article.category}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedStories.slice(0, 6).map((story) => (
                <Link
                  key={story.id}
                  href={`/news/${story.slug}`}
                  className="group block space-y-2.5"
                >
                  <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-stone-200 border border-stone-300/70">
                    <Image
                      src={story.imageUrl}
                      alt={story.title}
                      fill
                      unoptimized={story.imageUrl.includes('/api/og-image.jpg')}
                      className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#1D4ED8]">
                    {story.category}
                  </span>
                  <h3 className="font-bold text-sm text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug font-editorial-heading">
                    {story.title}
                  </h3>
                  <span className="block font-editorial-mono text-[10px] text-stone-500">
                    {story.publishedAt} • {story.readTime}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
