'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import AdBanner from '@/components/AdBanner';
import Footer from '@/components/Footer';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { fetchArticleCardsFromSupabase, Article } from '@/lib/newsData';
import { CATEGORIES, categoryToSlug } from '@/lib/categories';
import { OFFICIAL_WHATSAPP_LINK } from '@/lib/siteConfig';
import {
  Clock,
  Eye,
  ChevronRight,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';

interface HomePageClientProps {
  initialArticles: Article[];
}

export default function HomePageClient({ initialArticles }: HomePageClientProps) {
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [activeCategory, setActiveCategory] = useState<string>('Home');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(7);
  const [isLoading, setIsLoading] = useState<boolean>(initialArticles.length === 0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('category');
      const qParam = params.get('q');
      if (catParam) {
        setActiveCategory(catParam);
      }
      if (qParam) {
        setSearchQuery(qParam);
      }
    }

    let isMounted = true;

    const loadArticles = async () => {
      try {
        if (initialArticles.length === 0) {
          setIsLoading(true);
          const initialData = await fetchArticleCardsFromSupabase(24);
          if (isMounted && initialData && initialData.length > 0) {
            setArticles(initialData);
            setIsLoading(false);
          }
        }

        const fullData = await fetchArticleCardsFromSupabase(60);
        if (isMounted && fullData && fullData.length > 0) {
          setArticles(fullData);
        }
      } catch (err) {
        console.error('Failed to load articles:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadArticles();

    return () => {
      isMounted = false;
    };
  }, [initialArticles.length]);

  const filteredArticles = useMemo(() => {
    const normCategory = activeCategory.trim().toLowerCase();
    const normSearch = searchQuery.trim().toLowerCase();

    return articles.filter((a) => {
      const matchesCategory =
        normCategory === 'home' || normCategory === 'all' || normCategory === 'discover'
          ? true
          : a.category.trim().toLowerCase() === normCategory;

      const matchesSearch = !normSearch
        ? true
        : a.title.toLowerCase().includes(normSearch) ||
          a.summary.toLowerCase().includes(normSearch) ||
          a.category.toLowerCase().includes(normSearch);

      return matchesCategory && matchesSearch;
    });
  }, [articles, activeCategory, searchQuery]);

  const isHomeView =
    activeCategory === 'Home' || activeCategory === 'Discover' || activeCategory === 'All';
  const showFrontPageBands = isHomeView && !searchQuery.trim();

  // Front-page curation
  const mainLeadStory = articles.find((a) => a.isTopStory === true) || articles[0];
  const afterLead = articles.filter((a) => a.id !== mainLeadStory?.id);
  const secondaryLead = afterLead[0];
  const latestWire = afterLead.slice(1, 4);

  const heroIds = new Set(
    showFrontPageBands
      ? [mainLeadStory?.id, secondaryLead?.id, ...latestWire.map((s) => s.id)].filter(Boolean)
      : []
  );

  const mainFeedPool = showFrontPageBands
    ? filteredArticles.filter((a) => !heroIds.has(a.id))
    : filteredArticles;

  const displayedNews = mainFeedPool.slice(0, visibleCount);
  const leadFeedStory = showFrontPageBands ? displayedNews[0] : undefined;
  const gridFeedStories = leadFeedStory ? displayedNews.slice(1) : displayedNews;

  const mostReadStories = useMemo(
    () => [...articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5),
    [articles]
  );

  // Automatic 2-Column Section Desks (top 2 populated categories)
  const sectionDesks = useMemo(() => {
    if (!showFrontPageBands || articles.length < 8) return [];
    const preferred = ['National', 'Politics', 'Security', 'Business', 'Sports', 'World', 'Entertainment'];
    const desks: Array<{ name: string; items: Article[] }> = [];

    for (const catName of preferred) {
      const matches = articles.filter(
        (a) => a.category.trim().toLowerCase() === catName.toLowerCase()
      );
      if (matches.length >= 3) {
        desks.push({ name: catName, items: matches.slice(0, 3) });
      }
      if (desks.length === 2) break;
    }
    return desks;
  }, [articles, showFrontPageBands]);

  const handleSelectCategory = (cat: string) => {
    setActiveCategory(cat);
    setSearchQuery('');
    setVisibleCount(7);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F0]" suppressHydrationWarning>
      <Header
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        searchQuery={searchQuery}
        onSearchChange={(q) => setSearchQuery(q)}
        articles={articles}
      />

      <main className="flex-1 w-full">
        {/* SECTION ARCHIVE / SEARCH CONTEXT BAR */}
        {(!isHomeView || searchQuery) && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            {!isHomeView && (
              <div className="editorial-double-rule py-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <span className="font-editorial-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#1D4ED8]">
                    Section Desk
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-bold text-[#0B1120] font-editorial-heading mt-1 tracking-tight">
                    {activeCategory}
                  </h1>
                </div>
                <button
                  onClick={() => handleSelectCategory('Home')}
                  className="self-start sm:self-auto bg-[#0B1120] hover:bg-[#1D4ED8] text-white text-xs font-bold px-4 py-2.5 rounded-lg transition-colors"
                >
                  ← Back to Front Page
                </button>
              </div>
            )}

            {searchQuery && (
              <div className="mt-4 bg-white border border-stone-300/80 text-[#0B1120] px-4 py-3 rounded-xl flex items-center justify-between">
                <span className="text-xs font-medium">
                  Results for{' '}
                  <span className="font-bold text-[#1D4ED8]">&ldquo;{searchQuery}&rdquo;</span>{' '}
                  <span className="font-editorial-mono text-[11px] text-stone-500">
                    ({filteredArticles.length})
                  </span>
                </span>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-[#C81E1E] font-bold hover:underline"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            BAND 1: BROADSHEET FRONT-PAGE HERO
            ============================================================ */}
        {showFrontPageBands && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-8 sm:pb-12">
            {isLoading && !mainLeadStory ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
                <div className="lg:col-span-7 space-y-4">
                  <div className="aspect-[16/10] bg-stone-300/70 rounded-xl w-full" />
                  <div className="h-8 bg-stone-300/70 rounded w-5/6" />
                  <div className="h-4 bg-stone-300/70 rounded w-3/4" />
                </div>
                <div className="lg:col-span-5 space-y-5">
                  <div className="aspect-[16/9] bg-stone-300/70 rounded-xl w-full" />
                  <div className="h-5 bg-stone-300/70 rounded w-full" />
                  <div className="h-5 bg-stone-300/70 rounded w-4/5" />
                </div>
              </div>
            ) : mainLeadStory ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0">
                {/* LEFT 7 COLS: Commanding Lead Story */}
                <article className="lg:col-span-7 lg:pr-8 flex flex-col">
                  <Link href={`/news/${mainLeadStory.slug}`} className="group block space-y-4">
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-stone-200 border border-stone-300/70">
                      <Image
                        src={mainLeadStory.imageUrl}
                        alt={mainLeadStory.title}
                        fill
                        className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        priority
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="bg-[#C81E1E] text-white text-[10px] font-extrabold uppercase tracking-[0.14em] px-2.5 py-1 rounded-sm shadow-sm">
                          Lead Story
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-1">
                      <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.12em]">
                        <span className="text-[#1D4ED8]">{mainLeadStory.category}</span>
                        <span className="text-stone-300">•</span>
                        <span className="font-editorial-mono text-[11px] font-normal text-stone-500 normal-case">
                          {mainLeadStory.publishedAt}
                        </span>
                      </div>

                      <h1 className="text-[26px] sm:text-4xl xl:text-[42px] font-bold text-[#0B1120] font-editorial-heading leading-[1.09] tracking-[-0.02em] group-hover:text-[#1D4ED8] transition-colors">
                        {mainLeadStory.title}
                      </h1>

                      <p className="text-stone-600 text-sm sm:text-[15px] leading-relaxed line-clamp-3 max-w-2xl">
                        {mainLeadStory.summary}
                      </p>

                      <div className="flex items-center justify-between pt-3 border-t border-stone-300/70 text-xs text-stone-500">
                        <div className="flex items-center gap-3 font-editorial-mono text-[11px]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {mainLeadStory.readTime}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            {mainLeadStory.views} reads
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 font-bold text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors">
                          <span>Read Full Report</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>

                {/* RIGHT 5 COLS: Secondary Feature + Numbered Live Dispatch Wire */}
                <div className="lg:col-span-5 lg:border-l lg:border-stone-300/80 lg:pl-8 flex flex-col justify-between space-y-6">
                  {/* Secondary Lead Story */}
                  {secondaryLead && (
                    <article className="pb-6 border-b border-stone-300/80">
                      <Link href={`/news/${secondaryLead.slug}`} className="group block space-y-3">
                        <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-stone-200 border border-stone-300/60">
                          <Image
                            src={secondaryLead.imageUrl}
                            alt={secondaryLead.title}
                            fill
                            className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em]">
                            <span className="text-[#1D4ED8]">{secondaryLead.category}</span>
                            <span className="text-stone-300">•</span>
                            <span className="font-editorial-mono text-stone-500 font-normal normal-case">
                              {secondaryLead.publishedAt}
                            </span>
                          </div>
                          <h2 className="text-lg sm:text-[21px] font-bold text-[#0B1120] font-editorial-heading leading-[1.2] group-hover:text-[#1D4ED8] transition-colors">
                            {secondaryLead.title}
                          </h2>
                          <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                            {secondaryLead.summary}
                          </p>
                        </div>
                      </Link>
                    </article>
                  )}

                  {/* The Latest Wire (Rapid-Scan Numbered Dispatches) */}
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#0B1120] flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#C81E1E] animate-pulse" />
                        <span>The Latest Wire</span>
                      </h2>
                      <span className="font-editorial-mono text-[10px] text-stone-500 uppercase">
                        Live Desk
                      </span>
                    </div>

                    <div className="divide-y divide-stone-300/70">
                      {latestWire.map((story, idx) => (
                        <Link
                          key={story.id}
                          href={`/news/${story.slug}`}
                          className="group py-3.5 first:pt-1 last:pb-0 flex items-start gap-3.5"
                        >
                          <span className="font-editorial-mono text-xs font-semibold text-stone-400 group-hover:text-[#1D4ED8] pt-0.5 tabular-nums transition-colors">
                            0{idx + 1}
                          </span>
                          <div className="flex-1 min-w-0 space-y-1">
                            <h3 className="font-bold text-sm text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors leading-snug line-clamp-2 font-editorial-heading">
                              {story.title}
                            </h3>
                            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                              <span className="text-[#1D4ED8]">{story.category}</span>
                              <span>•</span>
                              <span className="font-editorial-mono font-normal normal-case">
                                {story.publishedAt}
                              </span>
                            </div>
                          </div>
                          <div className="relative w-16 h-14 rounded-lg overflow-hidden flex-shrink-0 border border-stone-300/70 bg-stone-200">
                            <Image
                              src={story.imageUrl}
                              alt={story.title}
                              fill
                              className="object-cover object-top group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        )}

        {/* ============================================================
            BAND 2: MAIN DISPATCHES + STICKY RIGHT RAIL
            ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-10 sm:pt-4 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* MAIN FEED (8 Cols) */}
            <div className="lg:col-span-8 space-y-7">
              <div className="editorial-double-rule py-3 flex items-center justify-between">
                <h2 className="font-bold text-lg sm:text-xl text-[#0B1120] font-editorial-heading">
                  {isHomeView
                    ? 'Latest Dispatches & Investigations'
                    : `All ${activeCategory} Reports`}
                </h2>
                <span className="font-editorial-mono text-[11px] text-stone-500">
                  {mainFeedPool.length} {mainFeedPool.length === 1 ? 'report' : 'reports'}
                </span>
              </div>

              {isLoading && articles.length === 0 ? (
                <div className="space-y-5">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex gap-4 py-4 border-b border-stone-200 animate-pulse">
                      <div className="flex-1 space-y-2.5">
                        <div className="h-3 bg-stone-300/70 rounded w-1/4" />
                        <div className="h-5 bg-stone-300/70 rounded w-full" />
                        <div className="h-4 bg-stone-300/70 rounded w-3/4" />
                      </div>
                      <div className="w-28 h-24 bg-stone-300/70 rounded-lg flex-shrink-0" />
                    </div>
                  ))}
                </div>
              ) : displayedNews.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
                  <p className="text-stone-600 font-medium text-sm">
                    No stories found matching your criteria.
                  </p>
                  <button
                    onClick={() => handleSelectCategory('Home')}
                    className="bg-[#0B1120] hover:bg-[#1D4ED8] text-white text-xs font-bold px-5 py-2.5 rounded-lg transition-colors"
                  >
                    Reset News Feed
                  </button>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Wide Horizontal Feature Story (Desktop & Mobile) */}
                  {leadFeedStory && (
                    <article className="bg-white rounded-2xl border border-stone-200/90 overflow-hidden editorial-lift">
                      <Link
                        href={`/news/${leadFeedStory.slug}`}
                        className="grid grid-cols-1 sm:grid-cols-12 group"
                      >
                        <div className="relative aspect-[16/10] sm:aspect-auto sm:min-h-[250px] sm:col-span-6 overflow-hidden bg-stone-200">
                          <Image
                            src={leadFeedStory.imageUrl}
                            alt={leadFeedStory.title}
                            fill
                            className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="p-5 sm:p-6 sm:col-span-6 flex flex-col justify-between space-y-4">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
                              <span className="text-[#1D4ED8]">{leadFeedStory.category}</span>
                              <span className="text-stone-300">•</span>
                              <span className="font-editorial-mono font-normal text-stone-500 normal-case">
                                {leadFeedStory.publishedAt}
                              </span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-bold text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors leading-[1.18] font-editorial-heading">
                              {leadFeedStory.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-stone-600 line-clamp-3 leading-relaxed">
                              {leadFeedStory.summary}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                            <span className="font-editorial-mono text-[11px] inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" />
                              {leadFeedStory.views} reads
                            </span>
                            <span className="text-[#1D4ED8] font-bold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                              Read Report
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  )}

                  {/* MOBILE FEED (< sm): Compact High-Scannability Apple News / BBC Rows */}
                  <div className="sm:hidden divide-y divide-stone-300/80 border-t border-stone-300/80">
                    {gridFeedStories.map((article) => (
                      <article key={article.id} className="py-4">
                        <Link
                          href={`/news/${article.slug}`}
                          className="group flex items-start gap-3.5"
                        >
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em]">
                              <span className="text-[#1D4ED8]">{article.category}</span>
                              <span className="text-stone-300">•</span>
                              <span className="font-editorial-mono font-normal text-stone-500 normal-case">
                                {article.publishedAt}
                              </span>
                            </div>
                            <h3 className="font-bold text-[15px] text-[#0B1120] group-active:text-[#1D4ED8] leading-[1.25] line-clamp-3 font-editorial-heading">
                              {article.title}
                            </h3>
                            <div className="flex items-center gap-2 font-editorial-mono text-[10px] text-stone-500 pt-0.5">
                              <span>{article.readTime}</span>
                              <span>•</span>
                              <span>{article.views} reads</span>
                            </div>
                          </div>

                          <div className="relative w-24 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-stone-200 border border-stone-300/60 mt-0.5">
                            <Image
                              src={article.imageUrl}
                              alt={article.title}
                              fill
                              className="object-cover object-top"
                            />
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>

                  {/* DESKTOP & TABLET FEED (sm+): Clean 2-Column Editorial Broadsheet Grid */}
                  <div className="hidden sm:grid sm:grid-cols-2 gap-x-7 gap-y-8">
                    {gridFeedStories.map((article) => (
                      <article
                        key={article.id}
                        className="group flex flex-col justify-between pt-5 border-t border-stone-300/80"
                      >
                        <div className="space-y-3">
                          <Link
                            href={`/news/${article.slug}`}
                            className="relative aspect-[16/10] w-full rounded-xl overflow-hidden block bg-stone-200 border border-stone-300/60"
                          >
                            <Image
                              src={article.imageUrl}
                              alt={article.title}
                              fill
                              className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                            />
                          </Link>

                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em]">
                              <span className="text-[#1D4ED8]">{article.category}</span>
                              <span className="text-stone-300">•</span>
                              <span className="font-editorial-mono font-normal text-stone-500 normal-case">
                                {article.publishedAt}
                              </span>
                            </div>

                            <Link href={`/news/${article.slug}`}>
                              <h3 className="font-bold text-lg text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-[1.22] font-editorial-heading">
                                {article.title}
                              </h3>
                            </Link>

                            <p className="text-stone-600 text-xs line-clamp-2 leading-relaxed">
                              {article.summary}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 mt-3 border-t border-stone-200/80 flex items-center justify-between text-[11px] text-stone-500">
                          <span className="font-editorial-mono inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" />
                            {article.views}
                          </span>
                          <Link
                            href={`/news/${article.slug}`}
                            className="text-[#0B1120] group-hover:text-[#1D4ED8] font-bold inline-flex items-center gap-0.5 transition-colors"
                          >
                            <span>Read Story</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Load More Button */}
              {displayedNews.length < mainFeedPool.length && (
                <div className="pt-4 text-center">
                  <button
                    onClick={() => setVisibleCount((prev) => prev + 6)}
                    className="bg-[#0B1120] hover:bg-[#1D4ED8] text-white font-bold text-xs px-8 py-3.5 rounded-xl transition-colors inline-flex items-center gap-2 shadow-xs"
                  >
                    <span>Load More Reports</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* STICKY RIGHT RAIL (4 Cols) */}
            <aside className="lg:col-span-4 space-y-7 lg:sticky lg:top-28">
              {/* Most Read Ranked List */}
              {mostReadStories.length > 0 && (
                <div className="bg-white rounded-2xl border border-stone-200/90 p-5 sm:p-6">
                  <div className="flex items-center justify-between border-b-2 border-[#0B1120] pb-3 mb-4">
                    <h3 className="font-extrabold text-[11px] uppercase tracking-[0.16em] text-[#0B1120] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#C81E1E]" />
                      <span>Most Read</span>
                    </h3>
                    <span className="font-editorial-mono text-[10px] text-stone-400 uppercase">
                      Top 5
                    </span>
                  </div>

                  <div className="divide-y divide-stone-200/70">
                    {mostReadStories.map((story, idx) => (
                      <Link
                        key={story.id}
                        href={`/news/${story.slug}`}
                        className="group py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5"
                      >
                        <span className="text-2xl font-bold text-stone-300 group-hover:text-[#1D4ED8] font-editorial-heading leading-none tabular-nums pt-0.5 transition-colors">
                          {idx + 1}
                        </span>
                        <div className="space-y-1 min-w-0">
                          <h4 className="font-bold text-[13px] text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug font-editorial-heading">
                            {story.title}
                          </h4>
                          <span className="block font-editorial-mono text-[10px] text-stone-500">
                            {story.category} • {story.views} reads
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* WBN WhatsApp Dispatch Card */}
              <div className="bg-[#08241E] text-white rounded-2xl p-6 border border-emerald-900/70 space-y-4 relative overflow-hidden">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center flex-shrink-0">
                    <WhatsAppIcon className="w-5 h-5 text-emerald-300 fill-current" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-editorial-mono text-[10px] uppercase tracking-widest text-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Instant Alerts
                    </span>
                    <h3 className="font-bold text-lg font-editorial-heading leading-tight">
                      WBN WhatsApp Group
                    </h3>
                  </div>
                </div>

                <p className="text-xs text-emerald-100/85 leading-relaxed">
                  Receive breaking headlines, exclusive investigative briefs, and real-time West Africa dispatches straight to your phone.
                </p>

                <a
                  href={OFFICIAL_WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white text-emerald-950 hover:bg-emerald-50 font-extrabold text-xs px-4 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 w-full"
                >
                  <WhatsAppIcon className="w-4 h-4 text-emerald-700 fill-current" />
                  <span>Join Official WhatsApp Group</span>
                </a>
              </div>

              {/* Editorial Desks Directory (Desktop only — crawlable links to dedicated section archives) */}
              <div className="hidden lg:block bg-white rounded-2xl border border-stone-200/90 p-5">
                <h3 className="font-extrabold text-[11px] uppercase tracking-[0.16em] text-[#0B1120] mb-3.5">
                  Browse Editorial Desks
                </h3>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.filter((cat) => !cat.hidden && cat.name !== 'Discover').map((cat) => (
                    <Link
                      key={cat.name}
                      href={`/category/${cat.slug}`}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        activeCategory.toLowerCase() === cat.name.toLowerCase()
                          ? 'bg-[#0B1120] text-white border-[#0B1120]'
                          : 'bg-[#F7F5F0] text-[#0B1120] border-stone-300/70 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                      }`}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>

              <AdBanner />
            </aside>
          </div>
        </section>

        {/* ============================================================
            BAND 4: TWO-COLUMN SECTION DESK SPLIT (Newspaper Classic)
            ============================================================ */}
        {sectionDesks.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-2">
              {sectionDesks.map((desk) => {
                const [lead, ...others] = desk.items;
                return (
                  <div key={desk.name} className="space-y-4">
                    <div className="editorial-double-rule py-2.5 flex items-center justify-between">
                      <h2 className="font-bold text-lg text-[#0B1120] font-editorial-heading">
                        {desk.name} Desk
                      </h2>
                      <Link
                        href={`/category/${categoryToSlug(desk.name)}`}
                        className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5"
                      >
                        <span>All {desk.name}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {lead && (
                      <Link href={`/news/${lead.slug}`} className="group block space-y-2.5">
                        <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-stone-200 border border-stone-300/60">
                          <Image
                            src={lead.imageUrl}
                            alt={lead.title}
                            fill
                            className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <h3 className="font-bold text-lg text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors leading-snug font-editorial-heading">
                          {lead.title}
                        </h3>
                        <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                          {lead.summary}
                        </p>
                      </Link>
                    )}

                    <div className="divide-y divide-stone-300/70 border-t border-stone-300/70">
                      {others.map((item) => (
                        <Link
                          key={item.id}
                          href={`/news/${item.slug}`}
                          className="group py-3 block"
                        >
                          <h4 className="font-bold text-sm text-[#0B1120] group-hover:text-[#1D4ED8] transition-colors leading-snug font-editorial-heading">
                            {item.title}
                          </h4>
                          <span className="font-editorial-mono text-[10px] text-stone-500 mt-1 block">
                            {item.publishedAt} • {item.readTime}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <Footer onSelectCategory={handleSelectCategory} />
    </div>
  );
}
