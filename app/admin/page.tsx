'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import AdminHeaderBar from '@/components/admin/AdminHeaderBar';
import ImageUploadField from '@/components/admin/ImageUploadField';
import GalleryPhotosSection from '@/components/admin/GalleryPhotosSection';
import VideoUploadSection from '@/components/admin/VideoUploadSection';
import ConfirmDeleteModal from '@/components/admin/ConfirmDeleteModal';
import { CATEGORIES } from '@/lib/categories';
import { DEFAULT_ARTICLE_IMAGE, SITE_NAME, SITE_URL } from '@/lib/siteConfig';
import { saveArticleToSupabase, Article, GalleryImage } from '@/lib/newsData';
import { buildWhatsAppShareMessage, buildWhatsAppShareUrl } from '@/lib/draftsData';
import { useAdminArticles } from '@/lib/useAdminArticles';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import {
  PlusCircle,
  FileText,
  CheckCircle2,
  Lock,
  Radio,
  Star,
  Send,
  Trash2,
  ImageIcon,
  Loader2,
  AlertCircle,
  Share2,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';

export default function AdminPage() {
  const {
    articles,
    setArticles,
    isLoading: isLoadingArticles,
    deletingId,
    loadArticles,
    toggleTopStory,
    deleteArticle,
    logout,
  } = useAdminArticles(20);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Politics');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');

  const [imageUrl, setImageUrl] = useState('');
  const [enableSecondImage, setEnableSecondImage] = useState(false);
  const [secondImageUrl, setSecondImageUrl] = useState('');
  const [additionalImages, setAdditionalImages] = useState<GalleryImage[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [xPostUrl, setXPostUrl] = useState('');
  const [autoVideoCue, setAutoVideoCue] = useState(true);

  const [isTopStory, setIsTopStory] = useState(false);
  const [isBreaking, setIsBreaking] = useState(false);
  const [publishedArticle, setPublishedArticle] = useState<Article | null>(null);
  const [copiedWaText, setCopiedWaText] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [busyCount, setBusyCount] = useState(0);
  const [pendingDeleteArticle, setPendingDeleteArticle] = useState<Article | null>(null);

  const handleBusyChange = (busy: boolean) => {
    setBusyCount((prev) => Math.max(0, prev + (busy ? 1 : -1)));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setPublishError(null);
    setIsPublishing(true);

    try {
      const generatedSlug =
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '') || `story-${Date.now()}`;

      const validGalleryImages = additionalImages.filter((img) => img.url && img.url.trim().length > 0);

      let finalContent = content.trim();
      if (videoUrl.trim() && autoVideoCue) {
        const contentParagraphs = finalContent.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
        const lastParagraph = contentParagraphs[contentParagraphs.length - 1] || '';
        if (!/\bvideo\b[\s\S]*\bbelow\b/i.test(lastParagraph)) {
          const separator = /[.!?]$/.test(lastParagraph) ? ' ' : '. ';
          contentParagraphs[contentParagraphs.length - 1] = `${lastParagraph}${separator}Watch the video down below.`;
          finalContent = contentParagraphs.join('\n\n');
        }
      }

      const newArticle: Article = {
        id: `wbn-${Date.now()}`,
        title: title.trim(),
        slug: generatedSlug,
        category,
        summary: summary.trim() || title.trim(),
        content: finalContent,
        imageUrl: imageUrl.trim() || DEFAULT_ARTICLE_IMAGE,
        secondImageUrl: enableSecondImage && secondImageUrl.trim() ? secondImageUrl.trim() : undefined,
        additionalImages: validGalleryImages.length > 0 ? validGalleryImages : undefined,
        videoUrl: videoUrl.trim() || undefined,
        xPostUrl: xPostUrl.trim() || undefined,
        createdAtRaw: new Date().toISOString(),
        publishedAt: 'Just now',
        readTime: `${Math.max(2, Math.ceil(content.split(' ').length / 200))} min read`,
        author: SITE_NAME,
        authorAvatar: '/logo.png',
        isTopStory,
        isBreaking,
        views: 1,
        likes: 0,
        commentsCount: 0,
      };

      // Verify Supabase persistence before clearing editor inputs so failed saves never discard user drafts
      const result = await saveArticleToSupabase(newArticle);
      if (!result.success) {
        setPublishError(result.error || 'Failed to save to database. Please check your connection and try again.');
        return;
      }

      setPublishedArticle(newArticle);
      setArticles((prev) => [newArticle, ...prev.filter((a) => a.slug !== newArticle.slug)]);

      setTitle('');
      setSummary('');
      setContent('');
      setImageUrl('');
      setSecondImageUrl('');
      setEnableSecondImage(false);
      setAdditionalImages([]);
      setVideoUrl('');
      setXPostUrl('');
      setAutoVideoCue(true);
      setIsTopStory(false);
      setIsBreaking(false);

      await loadArticles();
    } catch (err: any) {
      console.error('Publishing error:', err);
      setPublishError(err.message || 'Error occurred while publishing.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-wbn-bg">
      <Header isAdminView />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <AdminHeaderBar
          eyebrowIcon={<Lock className="w-4 h-4 text-blue-400" />}
          eyebrowText="West Bridge News Editorial Suite"
          title="Publisher Admin Studio"
          subtitle="Publish, upload multi-photos, manage WhatsApp dual previews, and optional video reports live"
          primaryAction={{
            href: '/admin/drafts',
            label: 'AI Draft Queue',
            icon: <Sparkles className="w-4 h-4" />,
          }}
          onLogout={logout}
        />

        {publishedArticle && (
          <div className="bg-[#08241E] text-white p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md animate-fade-in border border-emerald-900">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="font-extrabold text-sm">Article Published Live!</h4>
                <p className="text-xs text-emerald-200 line-clamp-1">{publishedArticle.title}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href={buildWhatsAppShareUrl(publishedArticle)}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs px-4 py-2.5 rounded-xl transition-colors inline-flex items-center gap-2"
              >
                <WhatsAppIcon className="w-4 h-4 fill-current" />
                <span>Send to WhatsApp Group</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(buildWhatsAppShareMessage(publishedArticle));
                    setCopiedWaText(true);
                    setTimeout(() => setCopiedWaText(false), 2500);
                  }
                }}
                className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-colors inline-flex items-center gap-1.5"
              >
                {copiedWaText ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedWaText ? 'Copied!' : 'Copy WA Text'}</span>
              </button>
            </div>
          </div>
        )}

        {publishError && (
          <div className="bg-red-600 text-white p-4 rounded-2xl flex items-center gap-3 shadow-md animate-fade-in">
            <AlertCircle className="w-6 h-6 flex-shrink-0" />
            <div>
              <h4 className="font-extrabold text-sm">Publishing Notice</h4>
              <p className="text-xs text-red-100">{publishError}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <PlusCircle className="w-5 h-5 text-wbn-blue" />
              <h2 className="font-extrabold text-lg text-wbn-navy">Create &amp; Publish News Article</h2>
            </div>

            <form onSubmit={handlePublish} className="space-y-6">
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider">
                  Article Title / Headline <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Federal Government Approves ₦2.5 Trillion Clean Energy Initiative"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider">
                  Select Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                >
                  {CATEGORIES.filter((cat) => cat.name.toLowerCase() !== 'discover').map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider">
                  Executive Summary / Subdeck
                </label>
                <textarea
                  rows={2}
                  placeholder="A concise 1-2 sentence overview of the story..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider">
                  Full Article Body Text <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={10}
                  placeholder="Write or paste your news report body here (separate paragraphs with blank lines)..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-wbn-navy focus:outline-none focus:ring-2 focus:ring-wbn-blue leading-relaxed"
                  required
                />
              </div>

              <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold text-wbn-navy uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-wbn-blue" />
                    <span>Primary Cover Photo (Main 1)</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-200 px-2 py-0.5 rounded">
                    No caption (Article Header)
                  </span>
                </div>

                <ImageUploadField
                  buttonLabel="Upload Photo 1"
                  buttonClassName="bg-wbn-navy hover:bg-wbn-blue"
                  urlPlaceholder="https://images.unsplash.com/photo-..."
                  value={imageUrl}
                  previewAlt="Primary Preview"
                  onChange={setImageUrl}
                  onBusyChange={handleBusyChange}
                />
              </div>

              <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={enableSecondImage}
                      onChange={(e) => setEnableSecondImage(e.target.checked)}
                      className="w-4 h-4 text-wbn-blue rounded focus:ring-wbn-blue"
                    />
                    <span className="text-xs font-extrabold text-wbn-navy uppercase tracking-wider flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-wbn-blue" />
                      Add Second Main Photo (Dual-Photo WhatsApp Link Preview)
                    </span>
                  </label>
                  <span className="text-[10px] font-bold text-wbn-blue bg-blue-100 px-2 py-0.5 rounded">Optional</span>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed">
                  When enabled, WhatsApp and social links will render both photos side-by-side on the chat preview card! Both photos also appear prominently at the top of the article without captions.
                </p>

                {enableSecondImage && (
                  <div className="pt-2 border-t border-blue-200">
                    <ImageUploadField
                      buttonLabel="Upload Photo 2"
                      buttonClassName="bg-wbn-blue hover:bg-blue-600"
                      urlPlaceholder="https://images.unsplash.com/photo-2..."
                      value={secondImageUrl}
                      previewAlt="Secondary Preview"
                      onChange={setSecondImageUrl}
                      onBusyChange={handleBusyChange}
                    />
                  </div>
                )}
              </div>

              <GalleryPhotosSection
                images={additionalImages}
                paragraphs={content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)}
                onChange={setAdditionalImages}
                onBusyChange={handleBusyChange}
              />

              <VideoUploadSection
                videoUrl={videoUrl}
                xPostUrl={xPostUrl}
                autoVideoCue={autoVideoCue}
                onVideoUrlChange={setVideoUrl}
                onXPostUrlChange={setXPostUrl}
                onAutoVideoCueChange={setAutoVideoCue}
                onBusyChange={handleBusyChange}
              />

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl cursor-pointer hover:bg-blue-100/60 transition-colors">
                  <input
                    type="checkbox"
                    checked={isTopStory}
                    onChange={(e) => setIsTopStory(e.target.checked)}
                    className="w-4 h-4 text-wbn-blue rounded focus:ring-wbn-blue"
                  />
                  <div className="flex items-center gap-1.5 text-xs font-bold text-wbn-navy">
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    <span>Set as Top Story of the Day (Auto-overrides previous top story)</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl cursor-pointer hover:bg-red-100/60 transition-colors">
                  <input
                    type="checkbox"
                    checked={isBreaking}
                    onChange={(e) => setIsBreaking(e.target.checked)}
                    className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                  />
                  <div className="flex items-center gap-1.5 text-xs font-bold text-red-950">
                    <Radio className="w-4 h-4 text-red-600 animate-pulse" />
                    <span>Push to Live Breaking Marquee (Expires after 24h)</span>
                  </div>
                </label>
              </div>

              <button
                type="submit"
                disabled={isPublishing || busyCount > 0}
                className="w-full bg-wbn-navy hover:bg-wbn-blue text-white font-extrabold text-sm py-4 rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isPublishing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Publishing Live to Supabase...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    <span>Publish Article Live</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-base text-wbn-navy flex items-center gap-2">
                  <FileText className="w-4 h-4 text-wbn-blue" />
                  Live Published Articles ({articles.length})
                </h3>
                <Link
                  href="/admin/articles"
                  className="text-xs font-bold text-wbn-blue hover:underline flex items-center gap-1"
                >
                  <span>View All Archive →</span>
                </Link>
              </div>

              <div className="space-y-3 max-h-[750px] overflow-y-auto pr-1 no-scrollbar">
                {isLoadingArticles && articles.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <Loader2 className="w-6 h-6 animate-spin text-wbn-blue mx-auto" />
                    <p className="text-xs text-slate-400">Fetching Articles...</p>
                  </div>
                ) : articles.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-6">No articles currently published.</p>
                ) : (
                  articles.map((art) => (
                    <div
                      key={art.id}
                      className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 group hover:bg-blue-50/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-wbn-navy text-white rounded">
                          {art.category}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <button
                            onClick={() => toggleTopStory(art)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border transition-colors ${
                              art.isTopStory
                                ? 'bg-amber-100 text-amber-800 border-amber-300'
                                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-amber-50'
                            }`}
                          >
                            {art.isTopStory ? '★ Top Story' : '+ Top Story'}
                          </button>

                          <button
                            onClick={() => setPendingDeleteArticle(art)}
                            disabled={deletingId === art.id}
                            className="text-slate-400 hover:text-red-600 p-1 transition-colors ml-1"
                            title="Delete Article"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <a href={`${SITE_URL}/news/${art.slug}`} target="_blank" rel="noopener noreferrer">
                        <h4 className="font-bold text-xs text-wbn-navy group-hover:text-wbn-blue line-clamp-2 leading-snug">
                          {art.title}
                        </h4>
                      </a>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                        <span>{art.publishedAt}</span>
                        <span>{art.views} Reads</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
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
