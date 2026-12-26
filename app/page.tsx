import React from 'react';
import HomePageClient from '@/components/HomePageClient';
import { fetchArticleCardsFromSupabase } from '@/lib/newsData';

// Revalidate every 60 seconds so Googlebot, Bingbot, and AI crawlers always receive
// live, fully server-rendered headlines, summaries, and article links in initial HTML.
export const revalidate = 60;

export default async function HomePage() {
  const initialArticles = await fetchArticleCardsFromSupabase(30);
  return <HomePageClient initialArticles={initialArticles} />;
}
