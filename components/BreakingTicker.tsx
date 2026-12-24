'use client';

import React from 'react';
import Link from 'next/link';
import { Article } from '@/lib/newsData';

interface BreakingTickerProps {
  articles: Article[];
}

export default function BreakingTicker({ articles }: BreakingTickerProps) {
  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
  const now = Date.now();

  // Filter breaking news so items automatically expire and leave header ticker after 24 hours
  const breakingNews = articles.filter((a) => {
    if (!a.isBreaking) return false;
    const pubTime = new Date(a.createdAtRaw || a.publishedAt).getTime();
    if (isNaN(pubTime)) return true;
    return now - pubTime <= TWENTY_FOUR_HOURS_MS;
  });

  if (!breakingNews || breakingNews.length === 0) {
    return null;
  }

  const tickerItems = [...breakingNews, ...breakingNews, ...breakingNews];

  return (
    <div className="w-full bg-[#0B1120] text-white border-b border-stone-800">
      <div className="max-w-7xl mx-auto flex items-center h-9 px-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1.5 bg-[#C81E1E] text-white px-2.5 py-0.5 rounded-sm font-bold text-[10px] uppercase tracking-[0.14em] flex-shrink-0 z-10 mr-3">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          <span>Breaking</span>
        </div>

        <div className="relative flex-1 overflow-hidden py-1">
          <div className="animate-marquee whitespace-nowrap flex items-center gap-8">
            {tickerItems.map((art, idx) => (
              <Link
                key={`${art.id}-${idx}`}
                href={`/news/${art.slug}`}
                className="inline-flex items-center gap-2.5 text-xs font-medium text-stone-200 hover:text-white transition-colors"
              >
                <span className="w-1 h-1 bg-[#C81E1E] rounded-full" />
                <span>{art.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
