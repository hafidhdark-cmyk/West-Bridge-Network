'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Header from '@/components/Header';
import AdminHeaderBar from '@/components/admin/AdminHeaderBar';
import ConfirmDeleteModal from '@/components/admin/ConfirmDeleteModal';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { useAdminArticles } from '@/lib/useAdminArticles';
import type { Article } from '@/lib/newsData';
import { buildWhatsAppShareMessage, buildWhatsAppShareUrl } from '@/lib/draftsData';
import { SITE_URL } from '@/lib/siteConfig';
import {
  FileText,
  Search,
  Trash2,
  Eye,
  ExternalLink,
  PlusCircle,
  Loader2,
  Star,
  Layers,
  Filter,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';

export default function AdminAllArticlesPage() {
  const {
    articles,
    isLoading,
    deletingId,
    toggleTopStory,
    deleteArticle,
    logout,
  } = useAdminArticles(500, true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [pendingDeleteArticle, setPendingDeleteArticle] = useState<Article | null>(null);

  const categories = ['All', ...Array.from(new Set(articles.map((a) => a.category).filter(Boolean)))];

  const filteredArticles = articles.filter((art) => {
    const matchesCategory =
      selectedCategory === 'All' || art.category.toLowerCase() === selectedCategory.toLowerCase();
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      art.title.toLowerCase().includes(query) ||
      art.summary.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  const totalReads = articles.reduce((acc, curr) => acc + (curr.views || 0), 0);

  return (
    <div className="min-h-screen flex flex-col bg-wbn-bg">
      <Header isAdminView />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <AdminHeaderBar
          eyebrowIcon={<Layers className="w-4 h-4 text-blue-400" />}
          eyebrowText="Newsroom Content Archive"
          title="All Published News"
          subtitle="Manage, search, review metrics, and moderate all live articles across West Bridge News."
          primaryAction={{
            href: '/admin',
            label: '+ Create New Article',
            icon: <PlusCircle className="w-4 h-4" />,
          }}
          secondaryAction={{
            href: '/admin/drafts',
            label: 'AI Draft Queue',
            icon: <Sparkles className="w-4 h-4" />,
          }}
          liveSiteLabel="Live Site"
          onLogout={logout}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-wbn-blue flex items-center justify-center font-black">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-bold uppercase">Total Articles</span>
              <h3 className="text-2xl font-black text-wbn-navy">{articles.length}</h3>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
              <Eye className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-bold uppercase">Total Reads</span>
              <h3 className="text-2xl font-black text-wbn-navy">{totalReads.toLocaleString()}</h3>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-black">
              <Star className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-bold uppercase">Top Stories</span>
              <h3 className="text-2xl font-black text-wbn-navy">
                {articles.filter((a) => a.isTopStory).length}
              </h3>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by headline or summary keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-48 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
          {isLoading ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-wbn-blue mx-auto" />
              <p className="text-xs text-slate-400 font-bold">Loading full news archive...</p>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm text-slate-500 font-semibold">No articles match your search criteria.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="text-xs text-wbn-blue font-bold hover:underline"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredArticles.map((art) => (
                <div
                  key={art.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1">
                    {art.imageUrl && (
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 border border-slate-200">
                        <Image src={art.imageUrl} alt={art.title} fill className="object-cover" />
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-wbn-navy text-white rounded">
                          {art.category}
                        </span>
                        {art.isTopStory && (
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-amber-100 text-amber-800 rounded border border-amber-200">
                            ★ Top Story
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400 font-medium">{art.publishedAt}</span>
                      </div>
                      <a
                        href={`${SITE_URL}/news/${art.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-sm text-wbn-navy hover:text-wbn-blue transition-colors line-clamp-1"
                      >
                        {art.title}
                      </a>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span>{art.views || 0} Reads</span>
                        <span>•</span>
                        <span>{art.likes || 0} Loves</span>
                        <span>•</span>
                        <span>{art.commentsCount || 0} Comments</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-2 sm:pt-0">
                    <a
                      href={buildWhatsAppShareUrl(art)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 rounded-xl transition-colors"
                      title="Send to WhatsApp Group"
                    >
                      <WhatsAppIcon className="w-4 h-4 fill-current" />
                    </a>

                    <button
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(buildWhatsAppShareMessage(art));
                          setCopiedSlug(art.slug);
                          setTimeout(() => setCopiedSlug(null), 2000);
                        }
                      }}
                      className="p-2 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
                      title="Copy WhatsApp Share Message"
                    >
                      {copiedSlug === art.slug ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      onClick={() => toggleTopStory(art)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-colors ${
                        art.isTopStory
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-amber-50'
                      }`}
                    >
                      {art.isTopStory ? '★ Lead Story' : '+ Make Top'}
                    </button>

                    <a
                      href={`${SITE_URL}/news/${art.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-slate-400 hover:text-wbn-blue hover:bg-blue-50 rounded-xl transition-colors"
                      title="Open Live Article"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      onClick={() => setPendingDeleteArticle(art)}
                      disabled={deletingId === art.id}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                      title="Delete Article"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteArticle)}
        title="Delete Published Article?"
        itemHeadline={pendingDeleteArticle?.title}
        itemCategory={pendingDeleteArticle?.category}
        description="This story will be permanently removed from westbridgenews.com and your Supabase database. This action cannot be undone."
        confirmLabel="Delete Permanently"
        isBusy={Boolean(pendingDeleteArticle && deletingId === pendingDeleteArticle.id)}
        onCancel={() => setPendingDeleteArticle(null)}
        onConfirm={async () => {
          if (!pendingDeleteArticle) return;
          await deleteArticle(pendingDeleteArticle.id, pendingDeleteArticle.slug);
          setPendingDeleteArticle(null);
        }}
      />
    </div>
  );
}
