import { supabase } from './supabase';
import {
  Article,
  GalleryImage,
  parseArticleMedia,
  saveArticleToSupabase,
  serializeArticleMedia,
} from './newsData';
import { DEFAULT_ARTICLE_IMAGE, SITE_NAME, SITE_URL } from './siteConfig';
import type { RewrittenDraftPayload } from './geminiRewriter';

export interface ArticleDraft {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  rawContent: string;
  imageUrl: string;
  additionalImages: GalleryImage[];
  videoUrl?: string;
  xPostUrl?: string;
  readTime: string;
  sourceUrl: string;
  sourceName: string;
  status: 'pending' | 'approved' | 'shared' | 'discarded';
  createdAt: string;
}

export interface FetchDraftsResult {
  drafts: ArticleDraft[];
  tableMissing?: boolean;
  error?: string;
}

function mapRowToDraft(row: any): ArticleDraft {
  const rawContent = row.content || '';
  const { content, additionalImages, videoUrl, xPostUrl } = parseArticleMedia(rawContent);

  return {
    id: row.id,
    title: row.title || '',
    slug: row.slug || '',
    category: row.category || 'National',
    summary: row.summary || '',
    content,
    rawContent,
    imageUrl: row.image_url || DEFAULT_ARTICLE_IMAGE,
    additionalImages,
    videoUrl,
    xPostUrl,
    readTime: row.read_time || '3 min read',
    sourceUrl: row.source_url || '',
    sourceName: row.source_name || 'News Wire',
    status: row.status || 'pending',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export function isMissingDraftsTableError(error: any): boolean {
  const code = String(error?.code || '');
  const message = String(error?.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    message.includes('article_drafts') && (message.includes('does not exist') || message.includes('schema cache'))
  );
}

export async function fetchPendingDraftsFromSupabase(limit = 50): Promise<FetchDraftsResult> {
  if (!supabase) return { drafts: [], error: 'Database connection unavailable.' };

  try {
    const { data, error } = await supabase
      .from('article_drafts')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      if (isMissingDraftsTableError(error)) {
        return { drafts: [], tableMissing: true };
      }
      return { drafts: [], error: error.message };
    }

    return { drafts: (data || []).map(mapRowToDraft) };
  } catch (err: any) {
    return { drafts: [], error: err?.message || 'Failed to load drafts.' };
  }
}

export async function fetchApprovedDraftsForWhatsApp(limit = 20): Promise<ArticleDraft[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('article_drafts')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data.map(mapRowToDraft);
  } catch {
    return [];
  }
}

export async function markDraftSharedInSupabase(draftId: string): Promise<boolean> {
  if (!supabase || !draftId) return false;
  const { error } = await supabase
    .from('article_drafts')
    .update({ status: 'shared' })
    .eq('id', draftId);
  return !error;
}

export async function markAllApprovedDraftsSharedInSupabase(): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('article_drafts')
    .update({ status: 'shared' })
    .eq('status', 'approved');
  return !error;
}

export async function fetchExistingDraftSourceUrls(urls: string[]): Promise<{
  existingUrls: Set<string>;
  tableMissing?: boolean;
  error?: string;
}> {
  const existingUrls = new Set<string>();
  if (!supabase || urls.length === 0) return { existingUrls };

  try {
    const { data, error } = await supabase
      .from('article_drafts')
      .select('source_url')
      .in('source_url', urls);

    if (error) {
      if (isMissingDraftsTableError(error)) {
        return { existingUrls, tableMissing: true };
      }
      return { existingUrls, error: error.message };
    }

    for (const row of data || []) {
      if (row.source_url) existingUrls.add(row.source_url);
    }
    return { existingUrls };
  } catch (err: any) {
    return { existingUrls, error: err?.message };
  }
}

/**
 * Fetches headlines from BOTH `article_drafts` (pending/approved/shared/discarded)
 * and live `articles` over the last N hours so the No-Duplicate Shield blocks covering
 * the exact same news event twice even when reported by different blogs.
 */
export async function fetchRecentCoveredHeadlines(hours = 72): Promise<string[]> {
  if (!supabase) return [];
  const cutoffIso = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

  try {
    const [draftsRes, articlesRes] = await Promise.all([
      supabase
        .from('article_drafts')
        .select('title')
        .gte('created_at', cutoffIso)
        .order('created_at', { ascending: false })
        .limit(150),
      supabase
        .from('articles')
        .select('title')
        .gte('published_at', cutoffIso)
        .order('published_at', { ascending: false })
        .limit(150),
    ]);

    const seen = new Set<string>();
    const titles: string[] = [];
    for (const row of [...(draftsRes.data || []), ...(articlesRes.data || [])]) {
      const t = String(row?.title || '').trim();
      if (!t) continue;
      const key = t.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      titles.push(t);
    }
    return titles;
  } catch {
    return [];
  }
}

export async function insertDraftToSupabase(
  draft: RewrittenDraftPayload
): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!supabase) return { success: false, error: 'Database connection unavailable.' };

  try {
    const { data, error } = await supabase
      .from('article_drafts')
      .insert([
        {
          title: draft.title,
          slug: draft.slug,
          category: draft.category,
          summary: draft.summary,
          content: draft.content,
          image_url: draft.imageUrl,
          read_time: draft.readTime,
          source_url: draft.sourceUrl,
          source_name: draft.sourceName,
          status: 'pending',
        },
      ])
      .select('id')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, id: data?.id };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to save draft.' };
  }
}

export async function updateDraftInSupabase(
  draft: ArticleDraft
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Database connection unavailable.' };

  const serializedContent = serializeArticleMedia({
    content: draft.content,
    additionalImages: draft.additionalImages.length > 0 ? draft.additionalImages : undefined,
    videoUrl: draft.videoUrl,
    xPostUrl: draft.xPostUrl,
  });

  const slug =
    draft.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
      .slice(0, 80) || draft.slug;

  const wordCount = draft.content.split(/\s+/).filter(Boolean).length;
  const readTime = `${Math.max(2, Math.ceil(wordCount / 190))} min read`;

  const { error } = await supabase
    .from('article_drafts')
    .update({
      title: draft.title.trim(),
      slug,
      category: draft.category,
      summary: draft.summary.trim(),
      content: serializedContent,
      image_url: draft.imageUrl.trim() || DEFAULT_ARTICLE_IMAGE,
      read_time: readTime,
    })
    .eq('id', draft.id);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function approveDraftAndPublish(
  draft: ArticleDraft,
  options?: { isTopStory?: boolean; isBreaking?: boolean }
): Promise<{ success: boolean; article?: Article; error?: string }> {
  const cleanTitle = draft.title.trim();
  const cleanSlug =
    cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
      .slice(0, 80) ||
    draft.slug ||
    `wbn-${Date.now()}`;

  const wordCount = draft.content.split(/\s+/).filter(Boolean).length;

  const liveArticle: Article = {
    id: `wbn-${Date.now()}`,
    title: cleanTitle,
    slug: cleanSlug,
    category: draft.category || 'National',
    summary: draft.summary.trim() || cleanTitle,
    content: draft.content.trim(),
    imageUrl: draft.imageUrl.trim() || DEFAULT_ARTICLE_IMAGE,
    additionalImages: draft.additionalImages.length > 0 ? draft.additionalImages : undefined,
    videoUrl: draft.videoUrl || undefined,
    xPostUrl: draft.xPostUrl || undefined,
    createdAtRaw: new Date().toISOString(),
    publishedAt: 'Just now',
    readTime: `${Math.max(2, Math.ceil(wordCount / 190))} min read`,
    author: SITE_NAME,
    authorAvatar: '/logo.png',
    isTopStory: Boolean(options?.isTopStory),
    isBreaking: Boolean(options?.isBreaking),
    views: 1,
    likes: 0,
    commentsCount: 0,
  };

  const publishRes = await saveArticleToSupabase(liveArticle);
  if (!publishRes.success) {
    return {
      success: false,
      error: publishRes.error || 'Could not publish article to live database.',
    };
  }

  // Mark draft approved & sync any final edits so the persistent WhatsApp Share tray always matches live
  await supabase
    .from('article_drafts')
    .update({
      status: 'approved',
      title: liveArticle.title,
      summary: liveArticle.summary,
      category: liveArticle.category,
      slug: cleanSlug,
    })
    .eq('id', draft.id);

  return { success: true, article: liveArticle };
}

export async function discardDraftInSupabase(
  draftId: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Database connection unavailable.' };

  // Keep the row as `discarded` so the automated fetcher skips this source_url on future runs
  const { error } = await supabase
    .from('article_drafts')
    .update({ status: 'discarded' })
    .eq('id', draftId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Formats a clean, ready-to-forward WhatsApp Group post that triggers WBN's
 * custom /api/og-image.jpg link preview automatically.
 */
export function buildWhatsAppShareMessage(article: {
  title: string;
  summary?: string;
  slug: string;
  category?: string;
}): string {
  const articleUrl = `${SITE_URL}/news/${article.slug}`;
  const headline = article.title.trim();
  const hook = article.summary?.trim();
  const lines = [`📰 *${headline}*`];

  if (hook && hook.toLowerCase() !== headline.toLowerCase()) {
    lines.push('', hook);
  }

  lines.push('', `Read full report on ${SITE_NAME}:`, articleUrl);
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(article: {
  title: string;
  summary?: string;
  slug: string;
  category?: string;
}): string {
  const message = buildWhatsAppShareMessage(article);
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
