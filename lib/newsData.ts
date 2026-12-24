import { supabase } from './supabase';
import { DEFAULT_ARTICLE_IMAGE, SITE_NAME } from './siteConfig';

export interface CommentItem {
  id: string;
  name: string;
  avatar: string;
  text: string;
  createdAt: string;
}

export interface GalleryImage {
  url: string;
  caption?: string;
  afterParagraph?: number;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  imageUrl: string;
  secondImageUrl?: string;
  additionalImages?: GalleryImage[];
  videoUrl?: string;
  xPostUrl?: string;
  publishedAt: string;
  createdAtRaw?: string;
  readTime: string;
  author: string;
  authorAvatar: string;
  isTopStory?: boolean;
  isBreaking?: boolean;
  isTrending?: boolean;
  views: number;
  likes: number;
  commentsCount: number;
  commentsList?: CommentItem[];
}

export function formatTimeAgo(dateInput: string | Date | undefined): string {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return typeof dateInput === 'string' ? dateInput : 'Recently';

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'Just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;

  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;

  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ago`;
}

const WBN_MEDIA_PATTERN = /<!--WBN_MEDIA:([\s\S]*?)-->/;

// Extra media fields are embedded in `content` because the Supabase `articles` table lacks dedicated columns for them.
export function parseArticleMedia(rawContent: string): {
  content: string;
  secondImageUrl?: string;
  additionalImages: GalleryImage[];
  videoUrl?: string;
  xPostUrl?: string;
} {
  if (!rawContent) return { content: '', additionalImages: [] };

  const match = rawContent.match(WBN_MEDIA_PATTERN);
  if (match) {
    try {
      const parsed = JSON.parse(match[1]);
      const cleanContent = rawContent.replace(WBN_MEDIA_PATTERN, '').trim();
      return {
        content: cleanContent,
        secondImageUrl: parsed.secondImageUrl || undefined,
        additionalImages: Array.isArray(parsed.additionalImages) ? parsed.additionalImages : [],
        videoUrl: parsed.videoUrl || undefined,
        xPostUrl: parsed.xPostUrl || undefined,
      };
    } catch (e) {
      console.error('Error parsing WBN_MEDIA metadata:', e);
    }
  }

  return {
    content: rawContent,
    additionalImages: [],
  };
}

export function serializeArticleMedia(article: Partial<Article>): string {
  const baseContent = (article.content || '').replace(WBN_MEDIA_PATTERN, '').trim();
  const hasMediaMeta = Boolean(
    article.secondImageUrl ||
    (article.additionalImages && article.additionalImages.length > 0) ||
    article.videoUrl ||
    article.xPostUrl
  );

  if (!hasMediaMeta) {
    return baseContent;
  }

  const meta = {
    secondImageUrl: article.secondImageUrl || undefined,
    additionalImages:
      article.additionalImages && article.additionalImages.length > 0 ? article.additionalImages : undefined,
    videoUrl: article.videoUrl || undefined,
    xPostUrl: article.xPostUrl || undefined,
  };

  return `${baseContent}\n\n<!--WBN_MEDIA:${JSON.stringify(meta)}-->`;
}

function mapRowToArticle(item: any): Article {
  const rawDate = item.published_at || item.created_at || new Date().toISOString();
  const { content: cleanContent, secondImageUrl, additionalImages, videoUrl, xPostUrl } = parseArticleMedia(
    item.content || ''
  );

  return {
    id: item.id || item.slug,
    title: item.title,
    slug: item.slug,
    category: item.category || 'General',
    summary: item.summary || '',
    content: cleanContent,
    imageUrl: item.image_url || DEFAULT_ARTICLE_IMAGE,
    secondImageUrl,
    additionalImages,
    videoUrl,
    xPostUrl,
    createdAtRaw: rawDate,
    publishedAt: formatTimeAgo(rawDate),
    readTime: item.read_time || '3 min read',
    author: SITE_NAME,
    authorAvatar: '/logo.png',
    isTopStory: item.is_top_story || false,
    isBreaking: item.is_breaking || false,
    isTrending: item.is_trending || false,
    views: item.views || 1,
    likes: item.likes || 0,
    commentsCount: item.comments_count || 0,
    commentsList: item.comments_list || [],
  };
}

export async function fetchArticlesFromSupabase(limitCount = 20): Promise<Article[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(limitCount);

    if (error || !data) {
      console.error('Supabase fetch error:', error);
      return [];
    }

    return data
      .map(mapRowToArticle)
      .sort((a, b) => {
        const da = new Date(a.createdAtRaw || a.publishedAt).getTime();
        const db = new Date(b.createdAtRaw || b.publishedAt).getTime();
        return db - da;
      });
  } catch (e) {
    console.error('Supabase exception:', e);
    return [];
  }
}

// Omits heavy `content` (which may embed inline media/videos) so homepage feeds and Continue Reading load rapidly
export async function fetchArticleCardsFromSupabase(limitCount = 24): Promise<Article[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('articles')
      .select(
        'id, title, slug, category, summary, image_url, published_at, created_at, read_time, is_top_story, is_breaking, views, likes, comments_count'
      )
      .order('published_at', { ascending: false })
      .limit(limitCount);

    if (error || !data) {
      console.error('Supabase card fetch error:', error);
      return [];
    }

    return data
      .map((item: any) =>
        mapRowToArticle({
          ...item,
          content: '',
        })
      )
      .sort((a, b) => {
        const da = new Date(a.createdAtRaw || a.publishedAt).getTime();
        const db = new Date(b.createdAtRaw || b.publishedAt).getTime();
        return db - da;
      });
  } catch (e) {
    console.error('Supabase card fetch exception:', e);
    return [];
  }
}

// Omits heavy `content` and base64 `image_url` payloads so large admin archives never hit Postgres statement timeouts
export async function fetchAdminArticleSummariesFromSupabase(limitCount = 500): Promise<Article[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('articles')
      .select(
        'id, title, slug, category, summary, published_at, created_at, read_time, is_top_story, is_breaking, views, likes, comments_count'
      )
      .order('published_at', { ascending: false })
      .limit(limitCount);

    if (error || !data) {
      console.error('Supabase admin summary fetch error:', error);
      return [];
    }

    return data
      .map((item: any) =>
        mapRowToArticle({
          ...item,
          content: '',
          image_url: '',
        })
      )
      .map((art) => ({ ...art, imageUrl: '' }))
      .sort((a, b) => {
        const da = new Date(a.createdAtRaw || a.publishedAt).getTime();
        const db = new Date(b.createdAtRaw || b.publishedAt).getTime();
        return db - da;
      });
  } catch (e) {
    console.error('Supabase admin summary exception:', e);
    return [];
  }
}

export async function toggleTopStoryInSupabase(slug: string, makeTopStory: boolean): Promise<boolean> {
  if (!supabase || !slug) return false;
  try {
    if (makeTopStory) {
      await supabase.from('articles').update({ is_top_story: false }).neq('slug', slug);
    }
    const { error } = await supabase
      .from('articles')
      .update({ is_top_story: makeTopStory })
      .eq('slug', slug);
    if (error) {
      console.error('Error toggling top story:', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('toggleTopStoryInSupabase exception:', e);
    return false;
  }
}

export async function getArticleBySlug(slug: string): Promise<Article | undefined> {
  if (!slug || !supabase) return undefined;
  const decodedSlug = decodeURIComponent(slug).trim().toLowerCase();

  try {
    let { data, error } = await supabase.from('articles').select('*').eq('slug', decodedSlug).maybeSingle();

    // Prefix fallback recovers articles whose URL slug was truncated when shared on messaging apps
    if (!data) {
      const { data: ilikeList } = await supabase
        .from('articles')
        .select('*')
        .ilike('slug', `${decodedSlug}%`)
        .limit(1);
      if (ilikeList && ilikeList.length > 0) {
        data = ilikeList[0];
      }
    }

    if (data && !error) {
      return mapRowToArticle(data);
    }
  } catch (e) {
    console.error('getArticleBySlug exception:', e);
  }

  return undefined;
}

export async function saveArticleToSupabase(article: Article): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Database connection unavailable' };

  try {
    if (article.isTopStory) {
      await supabase.from('articles').update({ is_top_story: false }).neq('slug', article.slug);
    }

    const payload = {
      title: article.title,
      slug: article.slug,
      category: article.category,
      summary: article.summary,
      content: serializeArticleMedia(article),
      image_url: article.imageUrl,
      published_at: article.createdAtRaw || new Date().toISOString(),
      read_time: article.readTime,
      is_top_story: article.isTopStory || false,
      is_breaking: article.isBreaking || false,
      views: article.views || 1,
      likes: article.likes || 0,
      comments_count: article.commentsCount || 0,
    };

    const { data: existing } = await supabase.from('articles').select('id').eq('slug', article.slug).maybeSingle();

    const { error: dbErr } = existing
      ? await supabase.from('articles').update(payload).eq('slug', article.slug)
      : await supabase.from('articles').insert([payload]);

    if (dbErr) {
      console.error('Supabase save error:', dbErr);
      return { success: false, error: dbErr.message };
    }

    return { success: true };
  } catch (e: any) {
    console.error('Supabase save exception:', e);
    return { success: false, error: e?.message || 'Database error occurred while saving article' };
  }
}

export async function deleteArticleFromSupabase(id: string, slug?: string): Promise<boolean> {
  if (!supabase) return false;

  try {
    if (slug) {
      await supabase.from('articles').delete().eq('slug', slug);
    } else {
      await supabase.from('articles').delete().eq('id', id);
    }
    return true;
  } catch (e) {
    console.error('Supabase delete exception:', e);
    return false;
  }
}

export async function incrementArticleViews(slug: string): Promise<number> {
  if (!supabase) return 1;
  try {
    const { data } = await supabase.from('articles').select('views').eq('slug', slug).maybeSingle();
    const newViews = (data?.views || 0) + 1;
    await supabase.from('articles').update({ views: newViews }).eq('slug', slug);
    return newViews;
  } catch {
    return 1;
  }
}

export async function fetchCommentsForArticle(slug: string): Promise<CommentItem[]> {
  if (!supabase) return [];

  try {
    const { data } = await supabase
      .from('articles')
      .select('comments_list')
      .eq('slug', slug)
      .maybeSingle();

    if (data && Array.isArray(data.comments_list)) {
      return data.comments_list;
    }
  } catch {
    // Non-critical read; article props still provide initial comments
  }

  return [];
}

export async function saveCommentToSupabase(slug: string, comment: CommentItem): Promise<boolean> {
  if (!supabase) return false;

  try {
    const { data: art } = await supabase
      .from('articles')
      .select('comments_list, comments_count')
      .eq('slug', slug)
      .maybeSingle();
    const existingList = art?.comments_list || [];
    const newCount = (art?.comments_count || 0) + 1;

    await supabase
      .from('articles')
      .update({
        comments_list: [comment, ...existingList],
        comments_count: newCount,
      })
      .eq('slug', slug);

    return true;
  } catch {
    return false;
  }
}
