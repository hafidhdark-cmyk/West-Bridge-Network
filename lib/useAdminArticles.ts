'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Article,
  fetchArticlesFromSupabase,
  fetchAdminArticleSummariesFromSupabase,
  toggleTopStoryInSupabase,
  deleteArticleFromSupabase,
} from './newsData';

export function useAdminArticles(limit = 20, summaryOnly = false) {
  const router = useRouter();
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = summaryOnly
        ? await fetchAdminArticleSummariesFromSupabase(limit)
        : await fetchArticlesFromSupabase(limit);
      setArticles(data || []);
    } catch (err) {
      console.error('Error fetching admin articles:', err);
    } finally {
      setIsLoading(false);
    }
  }, [limit, summaryOnly]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const toggleTopStory = async (art: Article) => {
    const makeTop = !art.isTopStory;
    setArticles((prev) =>
      prev.map((a) => ({
        ...a,
        isTopStory: a.slug === art.slug ? makeTop : makeTop ? false : a.isTopStory,
      }))
    );
    await toggleTopStoryInSupabase(art.slug, makeTop);
    await loadArticles();
  };

  const deleteArticle = async (id: string, slug: string, confirmMessage = 'Are you sure you want to delete this article?') => {
    if (!confirm(confirmMessage)) return;
    setDeletingId(id);
    setArticles((prev) => prev.filter((a) => a.id !== id && a.slug !== slug));
    await deleteArticleFromSupabase(id, slug);
    await loadArticles();
    setDeletingId(null);
  };

  const logout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Clear local session navigation even if network request drops
    }
    router.push('/admin/login');
    router.refresh();
  };

  return {
    articles,
    setArticles,
    isLoading,
    deletingId,
    loadArticles,
    toggleTopStory,
    deleteArticle,
    logout,
  };
}
