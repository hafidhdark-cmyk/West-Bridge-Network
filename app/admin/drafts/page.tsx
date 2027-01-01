'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import AdminHeaderBar from '@/components/admin/AdminHeaderBar';
import GalleryPhotosSection from '@/components/admin/GalleryPhotosSection';
import ConfirmDeleteModal from '@/components/admin/ConfirmDeleteModal';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { CATEGORIES } from '@/lib/categories';
import { SITE_URL } from '@/lib/siteConfig';
import { formatTimeAgo } from '@/lib/newsData';
import {
  ArticleDraft,
  approveDraftAndPublish,
  buildWhatsAppShareMessage,
  buildWhatsAppShareUrl,
  discardDraftInSupabase,
  fetchApprovedDraftsForWhatsApp,
  fetchPendingDraftsFromSupabase,
  markAllApprovedDraftsSharedInSupabase,
  markDraftSharedInSupabase,
  updateDraftInSupabase,
} from '@/lib/draftsData';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Edit3,
  ExternalLink,
  Copy,
  Check,
  PlusCircle,
  Layers,
  Loader2,
  AlertCircle,
  Save,
  Star,
  Radio,
  ImageIcon,
  X,
  Flame,
  Search,
} from 'lucide-react';

const HOT_WATCHLIST_CHIPS = [
  'VeryDarkMan',
  'Yul Edochie',
  'Davido',
  'Wizkid',
  'Burna Boy',
  'Nollywood',
  'BBNaija',
  '2027 Election',
  'Super Eagles',
];

const SETUP_SQL_SNIPPET = `CREATE TABLE IF NOT EXISTS public.article_drafts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'National',
  summary TEXT,
  content TEXT NOT NULL,
  image_url TEXT,
  read_time TEXT DEFAULT '3 min read',
  source_url TEXT UNIQUE NOT NULL,
  source_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_article_drafts_status_created
  ON public.article_drafts (status, created_at DESC);

ALTER TABLE public.article_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow app access to article_drafts" ON public.article_drafts;

CREATE POLICY "Allow app access to article_drafts"
  ON public.article_drafts
  FOR ALL
  USING (true)
  WITH CHECK (true);`;

export default function AdminDraftQueuePage() {
  const router = useRouter();
  const [drafts, setDrafts] = useState<ArticleDraft[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isFetchingNews, setIsFetchingNews] = useState(false);
  const [activeHuntTopic, setActiveHuntTopic] = useState<string | null>(null);
  const [topicInput, setTopicInput] = useState('');
  const [fetchNotice, setFetchNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [editingDraft, setEditingDraft] = useState<ArticleDraft | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [busyEditMedia, setBusyEditMedia] = useState(0);

  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [discardingId, setDiscardingId] = useState<string | null>(null);
  const [pendingDiscardDraft, setPendingDiscardDraft] = useState<ArticleDraft | null>(null);
  const [topStoryFlags, setTopStoryFlags] = useState<Record<string, boolean>>({});
  const [breakingFlags, setBreakingFlags] = useState<Record<string, boolean>>({});

  const [approvedForWhatsApp, setApprovedForWhatsApp] = useState<ArticleDraft[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadDrafts = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const [pendingRes, approvedList] = await Promise.all([
      fetchPendingDraftsFromSupabase(50),
      fetchApprovedDraftsForWhatsApp(25),
    ]);
    setDrafts(pendingRes.drafts);
    setApprovedForWhatsApp(approvedList);
    setTableMissing(Boolean(pendingRes.tableMissing));
    if (pendingRes.error) setLoadError(pendingRes.error);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // Navigate regardless of network response
    }
    router.push('/admin/login');
    router.refresh();
  };

  const handleFetchNow = async (customTopic?: string) => {
    const cleanTopic = (customTopic ?? '').trim();
    setIsFetchingNews(true);
    setActiveHuntTopic(cleanTopic || null);
    setFetchNotice(null);
    try {
      const endpoint = cleanTopic
        ? `/api/auto-news?max=3&topic=${encodeURIComponent(cleanTopic)}`
        : '/api/auto-news?max=5';
      const res = await fetch(endpoint, { method: 'POST' });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (data.code === 'MISSING_DRAFTS_TABLE') {
          setTableMissing(true);
        }
        setFetchNotice({
          type: 'error',
          text: data.error || 'Could not fetch automated news drafts.',
        });
        return;
      }

      const modelsUsed = Array.from(
        new Set<string>(
          (data.createdDrafts || []).map((d: any) => d.modelUsed).filter(Boolean)
        )
      );
      const modelNote = modelsUsed.length > 0 ? ` via ${modelsUsed.join(', ')}` : '';
      const topicLabel = cleanTopic ? ` for "${cleanTopic}"` : '';
      const windowNote =
        data.freshnessWindowHours === 48
          ? ' (48h fallback — none in last 24h)'
          : ' (last 24h)';
      const staleNote =
        data.skippedStalePages > 0 ? `, ${data.skippedStalePages} stale dropped` : '';
      const topicDupNote =
        data.skippedTopicDuplicates > 0
          ? `, ${data.skippedTopicDuplicates} same-event dupes blocked`
          : '';
      const policyNote =
        data.skippedPolicyRisk > 0 ? `, ${data.skippedPolicyRisk} AdSense-risk skipped` : '';

      const summaryText =
        data.createdCount > 0
          ? `Added ${data.createdCount} fresh draft${data.createdCount === 1 ? '' : 's'}${topicLabel}${windowNote}${modelNote} from ${data.feedsSucceeded} sources (${data.skippedDuplicates} seen${topicDupNote}${policyNote}${staleNote}).`
          : cleanTopic
            ? `No brand-new unique stories found for "${cleanTopic}" within the last 24–48 hours (${data.skippedDuplicates} seen${topicDupNote}${policyNote}${staleNote}).`
            : `Checked ${data.feedsSucceeded} feeds${windowNote} — all latest unique stories were already covered (${data.skippedDuplicates} seen${topicDupNote}${policyNote}${staleNote}).`;

      setFetchNotice({ type: 'success', text: summaryText });
      if (cleanTopic) setTopicInput('');
      await loadDrafts();
    } catch (err: any) {
      setFetchNotice({
        type: 'error',
        text: err?.message || 'Network error while fetching news.',
      });
    } finally {
      setIsFetchingNews(false);
      setActiveHuntTopic(null);
    }
  };

  const handleApprove = async (draft: ArticleDraft) => {
    setApprovingId(draft.id);
    setFetchNotice(null);

    const res = await approveDraftAndPublish(draft, {
      isTopStory: Boolean(topStoryFlags[draft.id]),
      isBreaking: Boolean(breakingFlags[draft.id]),
    });

    if (!res.success || !res.article) {
      setFetchNotice({
        type: 'error',
        text: res.error || 'Failed to publish draft.',
      });
      setApprovingId(null);
      return;
    }

    const publishedDraft: ArticleDraft = {
      ...draft,
      title: res.article.title,
      summary: res.article.summary,
      category: res.article.category,
      slug: res.article.slug,
      status: 'approved',
    };
    setApprovedForWhatsApp((prev) => [publishedDraft, ...prev.filter((a) => a.id !== draft.id)]);
    setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
    if (editingDraft?.id === draft.id) {
      setEditingDraft(null);
    }
    setApprovingId(null);
  };

  const handleMarkShared = async (draftId: string) => {
    setApprovedForWhatsApp((prev) => prev.filter((item) => item.id !== draftId));
    await markDraftSharedInSupabase(draftId);
  };

  const handleClearAllShared = async () => {
    setApprovedForWhatsApp([]);
    await markAllApprovedDraftsSharedInSupabase();
  };

  const handleDiscard = (draft: ArticleDraft) => {
    setPendingDiscardDraft(draft);
  };

  const confirmDiscardDraft = async () => {
    if (!pendingDiscardDraft) return;
    const draft = pendingDiscardDraft;
    setDiscardingId(draft.id);
    const res = await discardDraftInSupabase(draft.id);
    if (res.success) {
      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      if (editingDraft?.id === draft.id) setEditingDraft(null);
    } else {
      setFetchNotice({ type: 'error', text: res.error || 'Could not discard draft.' });
    }
    setDiscardingId(null);
    setPendingDiscardDraft(null);
  };

  const handleSaveEdit = async () => {
    if (!editingDraft) return;
    setIsSavingEdit(true);
    const res = await updateDraftInSupabase(editingDraft);
    if (res.success) {
      setDrafts((prev) => prev.map((d) => (d.id === editingDraft.id ? editingDraft : d)));
      setEditingDraft(null);
      setFetchNotice({ type: 'success', text: 'Draft edits saved.' });
    } else {
      setFetchNotice({ type: 'error', text: res.error || 'Failed to save draft changes.' });
    }
    setIsSavingEdit(false);
  };

  const handleQuickCategoryChange = async (draft: ArticleDraft, newCategory: string) => {
    if (draft.category === newCategory) return;
    const updatedDraft: ArticleDraft = { ...draft, category: newCategory };
    setDrafts((prev) => prev.map((d) => (d.id === draft.id ? updatedDraft : d)));
    if (editingDraft?.id === draft.id) {
      setEditingDraft({ ...editingDraft, category: newCategory });
    }
    const res = await updateDraftInSupabase(updatedDraft);
    if (!res.success) {
      setDrafts((prev) => prev.map((d) => (d.id === draft.id ? draft : d)));
      setFetchNotice({ type: 'error', text: res.error || 'Could not update category.' });
    }
  };

  const handleCopyText = (key: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-wbn-bg">
      <Header isAdminView />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AdminHeaderBar
          eyebrowIcon={<Sparkles className="w-4 h-4 text-blue-400" />}
          eyebrowText="Gemini Newsroom Assistant"
          title="AI Draft Queue"
          subtitle="Review incoming AI-rewritten stories, approve to publish live, and 1-tap share to your WhatsApp Group."
          primaryAction={{
            href: '/admin',
            label: '+ Write Manually',
            icon: <PlusCircle className="w-4 h-4" />,
          }}
          secondaryAction={{
            href: '/admin/articles',
            label: 'All Published News',
            icon: <Layers className="w-4 h-4" />,
          }}
          liveSiteLabel="Live Site"
          onLogout={handleLogout}
        />

        {/* Controls Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-0.5">
            <h2 className="font-extrabold text-sm text-wbn-navy flex items-center gap-2">
              <span>Pending Drafts Waiting for Approval</span>
              <span className="bg-blue-100 text-wbn-blue text-xs font-black px-2.5 py-0.5 rounded-full">
                {drafts.length}
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Live news stays untouched until you click <strong>Approve &amp; Publish</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => handleFetchNow()}
              disabled={isFetchingNews}
              className="flex-1 sm:flex-none bg-wbn-navy hover:bg-wbn-blue text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-xs"
            >
              {isFetchingNews && !activeHuntTopic ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Fetching Viral &amp; Election Mix...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-blue-300" />
                  <span>Fetch Fresh News Now</span>
                </>
              )}
            </button>

            <button
              onClick={loadDrafts}
              disabled={isLoading}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
              title="Refresh Draft Queue"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Trending Watchlist & Viral Saga Hunter */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500 flex-shrink-0" />
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-wbn-navy">
                Hunt Viral Saga, Celebrity, or 2027 Election Topic
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              Strict 24h window • 72h No-Duplicate &amp; AdSense Safety Shields Active
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (topicInput.trim()) handleFetchNow(topicInput.trim());
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Type any trending name or saga (e.g. VeryDarkMan, Yul Edochie, BBNaija, Tinubu 2027)..."
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                disabled={isFetchingNews}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
              />
            </div>
            <button
              type="submit"
              disabled={isFetchingNews || !topicInput.trim()}
              className="bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
            >
              {isFetchingNews && activeHuntTopic ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Hunting &ldquo;{activeHuntTopic}&rdquo;...</span>
                </>
              ) : (
                <>
                  <Flame className="w-3.5 h-3.5" />
                  <span>Hunt Topic (3 Drafts)</span>
                </>
              )}
            </button>
          </form>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Quick Radar:
            </span>
            {HOT_WATCHLIST_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isFetchingNews}
                onClick={() => handleFetchNow(chip)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-wbn-navy hover:text-white text-slate-700 text-[11px] font-bold transition-colors disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Status / Error Notice */}
        {fetchNotice && (
          <div
            className={`p-4 rounded-2xl flex items-start justify-between gap-3 text-xs font-semibold shadow-xs ${
              fetchNotice.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-950'
                : 'bg-red-50 border border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {fetchNotice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              )}
              <span>{fetchNotice.text}</span>
            </div>
            <button
              onClick={() => setFetchNotice(null)}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Dismiss notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Persistent Approved Queue — 1-Tap WhatsApp Group Share Tray (Survives reloads & syncs across devices) */}
        {approvedForWhatsApp.length > 0 && (
          <section className="bg-[#08241E] text-white rounded-3xl p-5 sm:p-6 border border-emerald-900 space-y-4 shadow-md">
            <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-extrabold text-sm">
                    Published Live — Ready for WhatsApp Group ({approvedForWhatsApp.length})
                  </h3>
                  <p className="text-[11px] text-emerald-200/80">
                    Saved in database — stays here even if you refresh or switch to your phone until you click Done.
                  </p>
                </div>
              </div>
              <button
                onClick={handleClearAllShared}
                className="text-emerald-300/80 hover:text-white text-xs font-bold"
              >
                Clear All
              </button>
            </div>

            <div className="space-y-3">
              {approvedForWhatsApp.map((art) => (
                <div
                  key={art.id}
                  className="bg-white/10 border border-white/15 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                      {art.category} • Live Now
                    </span>
                    <h4 className="font-bold text-sm text-white line-clamp-1">{art.title}</h4>
                    <a
                      href={`${SITE_URL}/news/${art.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-emerald-200 hover:underline"
                    >
                      <span>{SITE_URL}/news/{art.slug}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                    <a
                      href={buildWhatsAppShareUrl(art)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors inline-flex items-center gap-2 shadow-sm"
                    >
                      <WhatsAppIcon className="w-4 h-4 fill-current" />
                      <span>Send to WhatsApp Group</span>
                    </a>

                    <button
                      onClick={() => handleCopyText(`wa-${art.id}`, buildWhatsAppShareMessage(art))}
                      className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-colors inline-flex items-center gap-1.5"
                    >
                      {copiedKey === `wa-${art.id}` ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Text</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleMarkShared(art.id)}
                      className="bg-white/10 hover:bg-white/20 text-emerald-200 hover:text-white font-bold text-xs px-3 py-2.5 rounded-xl transition-colors inline-flex items-center gap-1"
                      title="Mark as shared and remove from this tray"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* First-Time Supabase Table Setup Card */}
        {tableMissing && (
          <div className="bg-amber-50 border border-amber-300 rounded-3xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-extrabold text-base text-amber-950">
                  One-Time Setup Required: Create the <code className="bg-amber-200/70 px-1.5 py-0.5 rounded text-sm">article_drafts</code> Table
                </h3>
                <p className="text-xs text-amber-900 leading-relaxed">
                  Open your <strong>Supabase Dashboard → SQL Editor → New Query</strong>, paste the SQL below, and click <strong>Run</strong>. Then click refresh above.
                </p>
              </div>
              <button
                onClick={() => handleCopyText('setup-sql', SETUP_SQL_SNIPPET)}
                className="bg-amber-900 hover:bg-amber-950 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 flex-shrink-0"
              >
                {copiedKey === 'setup-sql' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>SQL Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="bg-slate-950 text-slate-100 text-[11px] p-4 rounded-2xl overflow-x-auto leading-relaxed">
              {SETUP_SQL_SNIPPET}
            </pre>
          </div>
        )}

        {loadError && !tableMissing && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs font-semibold text-red-800">
            Error loading drafts: {loadError}
          </div>
        )}

        {/* Draft Queue List */}
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-3xl py-20 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-wbn-blue mx-auto" />
            <p className="text-xs text-slate-500 font-bold">Loading pending AI drafts...</p>
          </div>
        ) : !tableMissing && drafts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl py-16 px-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-wbn-blue flex items-center justify-center mx-auto">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="font-extrabold text-base text-wbn-navy">Your Draft Queue Is Clear</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Click <strong>Fetch Fresh News Now</strong> above to pull diverse stories from Nigeria, Africa, and World feeds and rewrite them with Gemini, or wait for the automatic 3-hour cron job.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {drafts.map((draft) => {
              const isEditingThis = editingDraft?.id === draft.id;
              const paragraphCount = draft.content
                .split(/\n\s*\n/)
                .map((p) => p.trim())
                .filter(Boolean).length;
              const wordCount = draft.content.split(/\s+/).filter(Boolean).length;

              return (
                <article
                  key={draft.id}
                  className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col md:flex-row gap-5">
                    {/* Thumbnail */}
                    <div className="relative w-full md:w-52 h-44 md:h-36 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                      <Image
                        src={draft.imageUrl}
                        alt={draft.title}
                        fill
                        className="object-cover object-[center_20%]"
                      />
                    </div>

                    {/* Draft Content Preview */}
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          aria-label={`Category for ${draft.title}`}
                          value={draft.category}
                          onChange={(e) => handleQuickCategoryChange(draft, e.target.value)}
                          title="Click to switch category before publishing"
                          className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-wbn-navy text-white border border-wbn-navy cursor-pointer focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                        >
                          {CATEGORIES.filter((c) => c.name.toLowerCase() !== 'discover').map((c) => (
                            <option key={c.name} value={c.name} className="bg-white text-wbn-navy font-bold">
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <a
                          href={draft.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold px-2.5 py-0.5 rounded bg-blue-50 text-wbn-blue border border-blue-200 inline-flex items-center gap-1 hover:underline"
                          title="Inspect original source story"
                        >
                          <span>Source: {draft.sourceName}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {formatTimeAgo(draft.createdAt)} • {wordCount.toLocaleString()} words • {paragraphCount} paragraphs • {draft.readTime}
                        </span>
                        {draft.additionalImages.length > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            <span>+{draft.additionalImages.length} inline photo{draft.additionalImages.length === 1 ? '' : 's'}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-lg sm:text-xl text-wbn-navy font-editorial-heading leading-snug">
                        {draft.title}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {draft.summary}
                      </p>

                      {/* Inline Photos Strip Preview */}
                      {draft.additionalImages.length > 0 && (
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
                          {draft.additionalImages.map((img, i) => (
                            <div
                              key={i}
                              className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 pr-2.5 flex-shrink-0 max-w-[200px]"
                            >
                              <div className="relative w-10 h-8 rounded-lg overflow-hidden bg-slate-200 flex-shrink-0">
                                <Image
                                  src={img.url}
                                  alt={img.caption || `Inline ${i + 1}`}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-wbn-blue">
                                  After ¶{img.afterParagraph || 1}
                                </span>
                                <span className="block text-[10px] text-slate-500 truncate">
                                  {img.caption || 'Inline photo'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Optional Flags + Action Buttons */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                        <div className="flex items-center gap-4 text-xs">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-bold text-slate-600">
                            <input
                              type="checkbox"
                              checked={Boolean(topStoryFlags[draft.id])}
                              onChange={(e) =>
                                setTopStoryFlags((prev) => ({
                                  ...prev,
                                  [draft.id]: e.target.checked,
                                }))
                              }
                              className="w-3.5 h-3.5 text-amber-500 rounded"
                            />
                            <Star className="w-3.5 h-3.5 text-amber-500" />
                            <span>Top Story</span>
                          </label>

                          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-bold text-slate-600">
                            <input
                              type="checkbox"
                              checked={Boolean(breakingFlags[draft.id])}
                              onChange={(e) =>
                                setBreakingFlags((prev) => ({
                                  ...prev,
                                  [draft.id]: e.target.checked,
                                }))
                              }
                              className="w-3.5 h-3.5 text-red-600 rounded"
                            />
                            <Radio className="w-3.5 h-3.5 text-red-600" />
                            <span>Breaking</span>
                          </label>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => setEditingDraft(isEditingThis ? null : { ...draft })}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-3.5 py-2 rounded-xl transition-colors inline-flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isEditingThis ? 'Close Editor' : 'Preview & Edit'}</span>
                          </button>

                          <button
                            onClick={() => handleApprove(draft)}
                            disabled={approvingId === draft.id}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                          >
                            {approvingId === draft.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Approve &amp; Publish</span>
                          </button>

                          <button
                            onClick={() => handleDiscard(draft)}
                            disabled={discardingId === draft.id}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                            title="Discard Draft"
                          >
                            {discardingId === draft.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Inline Draft Editor */}
                  {isEditingThis && editingDraft && (
                    <div className="pt-5 border-t border-slate-200 space-y-4 animate-fade-in">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            Headline
                          </label>
                          <input
                            type="text"
                            value={editingDraft.title}
                            onChange={(e) =>
                              setEditingDraft({ ...editingDraft, title: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            Category
                          </label>
                          <select
                            value={editingDraft.category}
                            onChange={(e) =>
                              setEditingDraft({ ...editingDraft, category: e.target.value })
                            }
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                          >
                            {CATEGORIES.filter((c) => c.name.toLowerCase() !== 'discover').map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                          Summary / Subdeck
                        </label>
                        <textarea
                          rows={2}
                          value={editingDraft.summary}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, summary: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                          Cover Photo URL
                        </label>
                        <input
                          type="url"
                          value={editingDraft.imageUrl}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, imageUrl: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                          Article Body (Blank line between paragraphs)
                        </label>
                        <textarea
                          rows={9}
                          value={editingDraft.content}
                          onChange={(e) =>
                            setEditingDraft({ ...editingDraft, content: e.target.value })
                          }
                          className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy leading-relaxed focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                        />
                      </div>

                      <GalleryPhotosSection
                        images={editingDraft.additionalImages}
                        paragraphs={editingDraft.content
                          .split(/\n\s*\n/)
                          .map((p) => p.trim())
                          .filter(Boolean)}
                        onChange={(imgs) =>
                          setEditingDraft({ ...editingDraft, additionalImages: imgs })
                        }
                        onBusyChange={(busy) =>
                          setBusyEditMedia((prev) => Math.max(0, prev + (busy ? 1 : -1)))
                        }
                      />

                      <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingDraft(null)}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          disabled={isSavingEdit || busyEditMedia > 0}
                          className="bg-wbn-navy hover:bg-wbn-blue text-white font-bold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {isSavingEdit ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>Save Draft Changes</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprove(editingDraft)}
                          disabled={approvingId === editingDraft.id || busyEditMedia > 0}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Save &amp; Publish Live</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmDeleteModal
        open={Boolean(pendingDiscardDraft)}
        title="Discard This Draft?"
        itemHeadline={pendingDiscardDraft?.title}
        itemCategory={pendingDiscardDraft?.category}
        description="This draft will be removed from your queue, and the automated fetcher will skip this source link on future runs."
        confirmLabel="Discard Draft"
        isBusy={Boolean(pendingDiscardDraft && discardingId === pendingDiscardDraft.id)}
        onCancel={() => setPendingDiscardDraft(null)}
        onConfirm={confirmDiscardDraft}
      />
    </div>
  );
}
