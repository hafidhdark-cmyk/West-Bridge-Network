'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import AdBanner from '@/components/AdBanner';
import { Article, CommentItem, incrementArticleViews, formatTimeAgo, fetchCommentsForArticle, saveCommentToSupabase } from '@/lib/newsData';
import { OFFICIAL_WHATSAPP_LINK, OFFICIAL_X_URL } from '@/lib/siteConfig';
import { 
  Heart, MessageSquare, Share2, Eye, Clock, Send, Check, UserCheck, ShieldCheck, 
  RotateCcw, ExternalLink, X, ChevronLeft, ChevronRight 
} from 'lucide-react';

function WBNBadge({ className = '' }: { className?: string }) {
  return (
    <div className={`absolute bottom-3 right-3 z-10 w-9 h-9 sm:w-11 sm:h-11 pointer-events-none select-none drop-shadow-md ${className}`}>
      <Image
        src="/logo.png"
        alt="WBN Logo"
        fill
        className="object-contain"
      />
    </div>
  );
}

interface ArticleClientActionsProps {
  article: Article;
}

export default function ArticleClientActions({ article }: ArticleClientActionsProps) {
  const [likesCount, setLikesCount] = useState<number>(article.likes);
  const [viewsCount, setViewsCount] = useState<number>(article.views);
  const [hasLiked, setHasLiked] = useState<boolean>(false);
  const [comments, setComments] = useState<CommentItem[]>(article.commentsList || []);
  const [newCommentName, setNewCommentName] = useState<string>('');
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [isMounted, setIsMounted] = useState<boolean>(false);

  const [selectedGalleryIndex, setSelectedGalleryIndex] = useState<number | null>(null);
  const [videoEnded, setVideoEnded] = useState<boolean>(false);
  const [readProgress, setReadProgress] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasIncrementedRef = useRef<boolean>(false);

  const officialXUrl = article.xPostUrl || OFFICIAL_X_URL;

  useEffect(() => {
    setIsMounted(true);

    if (article.commentsList && article.commentsList.length > 0) {
      setComments(article.commentsList);
    }

    fetchCommentsForArticle(article.slug).then((fetched) => {
      if (fetched && fetched.length > 0) {
        setComments(fetched);
      }
    });

    if (!hasIncrementedRef.current) {
      hasIncrementedRef.current = true;
      incrementArticleViews(article.slug).then((updatedViews) => {
        if (updatedViews && updatedViews > 0) {
          setViewsCount(updatedViews);
        }
      });
    }

    // Automatically append source attribution when readers copy substantial article text
    const handleCopyEvent = (e: ClipboardEvent) => {
      const selection = window.getSelection()?.toString();
      if (selection && selection.length > 40) {
        e.preventDefault();
        const sourceUrl = window.location.href;
        const attribution = `\n\nRead full report on West Bridge News: ${sourceUrl}\n© 2026 West Bridge News (WBN). All Rights Reserved.`;
        if (e.clipboardData) {
          e.clipboardData.setData('text/plain', selection + attribution);
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedGalleryIndex(null);
      }
    };

    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      const progress = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100));
      setReadProgress(progress);
    };

    document.addEventListener('copy', handleCopyEvent);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      document.removeEventListener('copy', handleCopyEvent);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [article.slug, article.commentsList]);

  const handleLike = () => {
    if (!hasLiked) {
      setLikesCount((prev) => prev + 1);
      setHasLiked(true);
    } else {
      setLikesCount((prev) => prev - 1);
      setHasLiked(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    const authorName = newCommentName.trim() || 'Verified Reader';

    const newC: CommentItem = {
      id: `cmt-${Date.now()}`,
      name: authorName,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(authorName)}`,
      text: newCommentText.trim(),
      createdAt: new Date().toISOString(),
    };

    const updated = [newC, ...comments];
    setComments(updated);
    setNewCommentText('');
    setNewCommentName('');

    await saveCommentToSupabase(article.slug, newC);
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url: window.location.href,
        });
        return;
      } catch {
        // User dismissed native share sheet; fall back silently
      }
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 3000);
    }
  };

  // Video play-once & replay constraint handlers
  const handleVideoEnded = () => {
    setVideoEnded(true);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleVideoPlayAttempt = (e: React.SyntheticEvent) => {
    if (videoEnded) {
      e.preventDefault();
      if (videoRef.current) {
        videoRef.current.pause();
      }
      window.open(officialXUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const paragraphs = article.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const inlinePhotosByParagraph = new Map<number, Array<{ img: NonNullable<Article['additionalImages']>[number]; galleryIdx: number }>>();
  if (article.additionalImages && article.additionalImages.length > 0 && paragraphs.length > 0) {
    article.additionalImages.forEach((img, galleryIdx) => {
      const rawTarget = img.afterParagraph ?? paragraphs.length;
      const clampedTarget = Math.max(1, Math.min(rawTarget, paragraphs.length));
      const existing = inlinePhotosByParagraph.get(clampedTarget) || [];
      existing.push({ img, galleryIdx });
      inlinePhotosByParagraph.set(clampedTarget, existing);
    });
  }

  return (
    <>
      {/* Live Editorial Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[3px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-[#1D4ED8] transition-[width] duration-75 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Floating Left Social Action Dock (Desktop) */}
      <div className="hidden lg:block lg:col-span-1">
        <div className="sticky top-28 flex flex-col items-center gap-4 bg-white border border-stone-200/90 shadow-xs rounded-2xl p-3">
          {/* Love / Like Button */}
          <button
            onClick={handleLike}
            className="group flex flex-col items-center text-slate-600 hover:text-wbn-blue transition-colors"
            title="Love this story"
          >
            <div className={`p-2.5 rounded-xl ${hasLiked ? 'bg-wbn-blue text-white' : 'bg-slate-100 group-hover:bg-blue-50'}`}>
              <Heart className={`w-5 h-5 ${hasLiked ? 'fill-current' : ''}`} />
            </div>
            <span className="text-[10px] font-bold mt-1">{likesCount}</span>
            <span className="text-[9px] text-slate-400">Love</span>
          </button>

          {/* Comment Count */}
          <a
            href="#comments"
            className="group flex flex-col items-center text-slate-600 hover:text-wbn-blue transition-colors"
            title="View Comments"
          >
            <div className="p-2.5 rounded-xl bg-slate-100 group-hover:bg-blue-50">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold mt-1">{comments.length}</span>
            <span className="text-[9px] text-slate-400">Comments</span>
          </a>

          {/* Copy Link Share Button */}
          <button
            onClick={handleShare}
            className="group flex flex-col items-center text-slate-600 hover:text-wbn-cobalt transition-colors"
            title="Share Article Link"
          >
            <div className="p-2.5 rounded-xl bg-slate-100 group-hover:bg-indigo-50">
              {copiedLink ? <Check className="w-5 h-5 text-emerald-600" /> : <Share2 className="w-5 h-5" />}
            </div>
            <span className="text-[10px] font-bold mt-1">{copiedLink ? 'Copied!' : 'Share'}</span>
          </button>

          <a
            href={OFFICIAL_WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col items-center text-emerald-700 hover:text-emerald-800 transition-colors pt-2 border-t border-slate-100"
            title="Join our WhatsApp group chat"
          >
            <div className="p-2.5 rounded-xl bg-emerald-700 text-white shadow-sm hover:bg-emerald-800 transition-colors">
              <WhatsAppIcon className="w-5 h-5 text-white fill-current" />
            </div>
            <span className="text-[9px] font-bold text-center mt-1">WA Group</span>
          </a>
        </div>
      </div>

      {/* Main Article Content Area */}
      <article className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 sm:p-10 shadow-xs space-y-7" suppressHydrationWarning>
        {/* Title, Deck & Metadata */}
        <header className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-wbn-cobalt">
              {article.category}
            </span>
            {article.isBreaking && (
              <span className="bg-red-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider">
                Breaking
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold text-wbn-navy leading-[1.18] font-editorial-heading tracking-tight">
            {article.title}
          </h1>

          {article.summary && article.summary.trim() !== article.title.trim() && (
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium border-l-2 border-wbn-cobalt pl-4">
              {article.summary}
            </p>
          )}

          {/* Reported By West Bridge News Tag */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200 text-xs">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 flex-shrink-0">
                <Image src="/logo.png" alt="West Bridge News" fill className="object-contain" />
              </div>
              <div>
                <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Reported by
                </span>
                <h4 className="font-bold text-wbn-navy text-sm">West Bridge News Bureau</h4>
                <p className="text-[11px] text-wbn-slate font-medium" suppressHydrationWarning>
                  {isMounted ? formatTimeAgo(article.createdAtRaw || article.publishedAt) : article.publishedAt}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-slate-500">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" /> {article.readTime}
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-wbn-navy">
                <Eye className="w-4 h-4 text-wbn-cobalt" /> {viewsCount} Reads
              </span>
            </div>
          </div>

          {/* Mobile Quick Action Row */}
          <div className="flex lg:hidden items-center justify-between gap-2 pb-1">
            <div className="flex items-center gap-2">
              <button
                onClick={handleLike}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  hasLiked
                    ? 'bg-wbn-cobalt text-white border-wbn-cobalt'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current' : ''}`} />
                <span>{likesCount}</span>
              </button>
              <a
                href="#comments"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 text-slate-700 border border-slate-200"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{comments.length}</span>
              </a>
            </div>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-50 text-slate-700 border border-slate-200"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
            </button>
          </div>
        </header>

        {/* Featured Main Image(s) - Without Captions */}
        {article.secondImageUrl ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden shadow-md">
              <Image src={article.imageUrl} alt={article.title} fill className="object-cover" priority />
              <WBNBadge />
            </div>
            <div className="relative h-64 sm:h-80 rounded-2xl overflow-hidden shadow-md">
              <Image src={article.secondImageUrl} alt={`${article.title} - secondary`} fill className="object-cover" priority />
              <WBNBadge />
            </div>
          </div>
        ) : (
          <div className="relative h-64 sm:h-96 rounded-2xl overflow-hidden shadow-md">
            <Image src={article.imageUrl} alt={article.title} fill className="object-cover" priority />
            <WBNBadge />
          </div>
        )}

        {/* Main Article Text Body with Inline Paragraph Photos */}
        <div className="max-w-[68ch] text-slate-800 leading-[1.8] text-[15px] sm:text-[17px] space-y-5">
          {paragraphs.map((paragraph, i) => {
            const paragraphNumber = i + 1;
            const inlinePhotos = inlinePhotosByParagraph.get(paragraphNumber) || [];

            return (
              <React.Fragment key={i}>
                <p className={i === 0 ? 'first-letter:text-4xl first-letter:font-bold first-letter:font-editorial-heading first-letter:text-wbn-navy first-letter:mr-1.5 first-letter:float-left first-letter:leading-none' : ''}>
                  {paragraph}
                </p>

                {inlinePhotos.map(({ img, galleryIdx }) => (
                  <figure
                    key={galleryIdx}
                    className="my-7 group cursor-pointer space-y-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 transition-all hover:shadow-md hover:border-slate-300"
                    onClick={() => setSelectedGalleryIndex(galleryIdx)}
                  >
                    <div className="relative h-60 sm:h-80 w-full rounded-lg overflow-hidden bg-slate-200">
                      <Image
                        src={img.url}
                        alt={img.caption || `Story photo ${galleryIdx + 1}`}
                        fill
                        className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                      <WBNBadge />
                    </div>

                    {img.caption && (
                      <figcaption className="text-xs text-slate-600 font-medium leading-relaxed px-1.5 pt-1 border-t border-slate-200/70">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}

                {i === 1 && (
                  <div className="my-6">
                    <AdBanner />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Play-once constraint: replay attempts redirect to official X post/profile */}
        {article.videoUrl && (
          <div id="article-video" className="my-8 p-4 sm:p-6 bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-red-500">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                <span>Exclusive Video Report</span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">West Bridge News Bureau</span>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                src={article.videoUrl}
                controls
                playsInline
                controlsList="nodownload"
                onEnded={handleVideoEnded}
                onPlay={handleVideoPlayAttempt}
                className="w-full h-full object-contain"
              />

              {/* Play-Once End Screen Overlay */}
              {videoEnded && (
                <div 
                  onClick={() => window.open(officialXUrl, '_blank', 'noopener,noreferrer')}
                  className="absolute inset-0 z-20 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-4 cursor-pointer animate-fade-in"
                >
                  <div className="w-14 h-14 rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400">
                    <RotateCcw className="w-6 h-6" />
                  </div>

                  <div className="space-y-1.5 max-w-md">
                    <h4 className="text-base sm:text-lg font-black text-white">Video Finished Playing</h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      To watch the replay and join the viral discussion, continue on our official X (Twitter) channel.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="bg-white hover:bg-slate-100 text-slate-950 font-black text-xs px-6 py-3 rounded-xl transition-all shadow-lg flex items-center gap-2"
                  >
                    <span>Watch Replay on X (@WestBridgeNet)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-400 text-center">
              West Bridge News Video Coverage • © 2026 West Bridge News
            </p>
          </div>
        )}

        {/* Official Article Copyright Protection Banner */}
        <div className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 space-y-1.5 my-6">
          <div className="font-extrabold text-wbn-navy flex items-center gap-1.5 text-xs">
            <ShieldCheck className="w-4 h-4 text-wbn-blue" />
            <span>© 2026 West Bridge News (WBN). All Rights Reserved.</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            This news report and all digital content on westbridgenews.com may not be reproduced, republished, broadcast, rewritten, or redistributed in whole or in part without express prior written permission from West Bridge News Editorial Bureau.
          </p>
        </div>

        {/* Share Footer */}
        <div className="pt-6 border-t border-slate-100 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={handleLike}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                hasLiked ? 'bg-wbn-blue text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
              <span>{likesCount} Loves</span>
            </button>

            <button
              onClick={handleShare}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
            </button>
          </div>

          <a
            href={OFFICIAL_WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow"
          >
            <WhatsAppIcon className="w-4 h-4 text-white fill-current" />
            <span>Join our WhatsApp group chat</span>
          </a>
        </div>

        {/* Reader Discussion Section */}
        <section id="comments" className="pt-8 border-t border-slate-100 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-lg text-wbn-navy flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-wbn-blue" />
              Reader Discussion ({comments.length})
            </h3>
          </div>

          {/* Direct Clean Comment Input Box */}
          <form onSubmit={handleAddComment} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Your Name (Optional)"
                value={newCommentName}
                onChange={(e) => setNewCommentName(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-wbn-blue"
              />
            </div>

            <textarea
              rows={3}
              placeholder="Share your thoughts on this story..."
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              className="w-full p-3.5 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-wbn-blue"
              required
            ></textarea>

            <button
              type="submit"
              className="bg-wbn-navy hover:bg-wbn-blue text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Post Comment</span>
            </button>
          </form>

          {/* Comments List */}
          <div className="space-y-4 pt-2">
            {comments.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-4">
                Be the first reader to comment on this story!
              </p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 bg-wbn-navy text-white rounded-full flex items-center justify-center font-bold text-xs">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-bold text-xs text-wbn-navy flex items-center gap-1">
                        {c.name}
                        <UserCheck className="w-3 h-3 text-emerald-600" />
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium" suppressHydrationWarning>
                      {formatTimeAgo(c.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed pl-9">{c.text}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </article>

      {/* Native-App Mobile Sticky Bottom Reading Dock */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-stone-200 px-3 py-2 shadow-[0_-4px_16px_rgba(11,17,32,0.06)]">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-2">
          <button
            onClick={handleLike}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              hasLiked
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-[#F7F5F0] text-[#0B1120] active:bg-stone-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>

          <a
            href="#comments"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-[#F7F5F0] text-[#0B1120] active:bg-stone-200"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{comments.length}</span>
          </a>

          <button
            onClick={handleShare}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-[#F7F5F0] text-[#0B1120] active:bg-stone-200"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedLink ? 'Copied' : 'Share'}</span>
          </button>

          <a
            href={OFFICIAL_WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-[#08241E] text-white active:bg-emerald-900"
          >
            <WhatsAppIcon className="w-4 h-4 text-emerald-300 fill-current" />
            <span>Group</span>
          </a>
        </div>
      </div>

      {selectedGalleryIndex !== null && article.additionalImages && article.additionalImages[selectedGalleryIndex] && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8 animate-fade-in"
          onClick={() => setSelectedGalleryIndex(null)}
        >
          {/* Close button */}
          <button
            onClick={() => setSelectedGalleryIndex(null)}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-20"
            title="Close Gallery (Esc)"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Prev Button */}
          {article.additionalImages.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedGalleryIndex((prev) => (prev! > 0 ? prev! - 1 : article.additionalImages!.length - 1));
              }}
              className="absolute left-2 sm:left-6 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors z-20"
              title="Previous Photo"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          {/* Main Image in Lightbox */}
          <div
            className="relative max-w-4xl max-h-[72vh] w-full h-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full h-[65vh] rounded-2xl overflow-hidden shadow-2xl">
              <Image
                src={article.additionalImages[selectedGalleryIndex].url}
                alt={article.additionalImages[selectedGalleryIndex].caption || 'Enlarged photo'}
                fill
                className="object-contain"
              />
              <WBNBadge />
            </div>
          </div>

          {/* Caption & Counter */}
          <div
            className="max-w-2xl text-center space-y-1.5 mt-4 z-20"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-400">
              Photo {selectedGalleryIndex + 1} of {article.additionalImages.length}
            </span>
            {article.additionalImages[selectedGalleryIndex].caption && (
              <p className="text-sm text-slate-200 leading-relaxed font-medium">
                {article.additionalImages[selectedGalleryIndex].caption}
              </p>
            )}
          </div>

          {/* Next Button */}
          {article.additionalImages.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedGalleryIndex((prev) => (prev! < article.additionalImages!.length - 1 ? prev! + 1 : 0));
              }}
              className="absolute right-2 sm:right-6 p-3 rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors z-20"
              title="Next Photo"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
