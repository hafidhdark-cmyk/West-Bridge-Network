import { isAdSenseSafeStory } from './contentSafety';

export interface NewsFeedSource {
  name: string;
  url: string;
  defaultCategory: string;
  region: 'Nigeria' | 'Africa' | 'Global';
  tier: 'viral' | 'election' | 'sports' | 'business';
}

export interface RawFeedItem {
  title: string;
  link: string;
  description: string;
  fullText: string;
  publishedAt: string;
  publishedAtMs?: number;
  isStalePage?: boolean;
  sourceName: string;
  defaultCategory: string;
  imageUrls: string[];
  tier?: 'viral' | 'election' | 'sports' | 'business';
}

export const FRESH_WINDOW_HOURS = 24;
export const FALLBACK_WINDOW_HOURS = 48;
const FUTURE_SKEW_MS = 2 * 60 * 60 * 1000;
const MIN_VALID_TIMESTAMP_MS = Date.UTC(2020, 0, 1);

export const DEFAULT_WATCHLIST_TOPICS = [
  'VeryDarkMan Nigeria',
  'Yul Edochie Nigeria',
  'Davido Wizkid Burna Boy Nigeria',
  'Nollywood new movie Nigeria',
  'Nigeria 2027 election Tinubu Atiku Peter Obi',
  'Super Eagles Osimhen Nigeria',
];

export const NEWS_FEED_SOURCES: NewsFeedSource[] = [
  // Tier 1: Nigerian Youth Viral Gist, Celebrity Sagas, Nollywood & Pop Culture
  {
    name: 'GistReel',
    url: 'https://www.gistreel.com/feed/',
    defaultCategory: 'Entertainment',
    region: 'Nigeria',
    tier: 'viral',
  },
  {
    name: 'YabaleftOnline',
    url: 'https://www.yabaleftonline.ng/feed/',
    defaultCategory: 'Entertainment',
    region: 'Nigeria',
    tier: 'viral',
  },
  {
    name: 'Legit.ng',
    url: 'https://www.legit.ng/rss/all.rss',
    defaultCategory: 'National',
    region: 'Nigeria',
    tier: 'viral',
  },
  {
    name: 'BellaNaija',
    url: 'https://www.bellanaija.com/feed/',
    defaultCategory: 'Entertainment',
    region: 'Nigeria',
    tier: 'viral',
  },
  {
    name: 'NotJustOk',
    url: 'https://notjustok.com/feed/',
    defaultCategory: 'Entertainment',
    region: 'Nigeria',
    tier: 'viral',
  },
  // Tier 2: 2027 Election Heat & Major Nigerian Breaking News
  {
    name: 'Daily Post',
    url: 'https://dailypost.ng/feed/',
    defaultCategory: 'Politics',
    region: 'Nigeria',
    tier: 'election',
  },
  {
    name: 'Channels TV',
    url: 'https://www.channelstv.com/feed/',
    defaultCategory: 'Politics',
    region: 'Nigeria',
    tier: 'election',
  },
  {
    name: 'Premium Times',
    url: 'https://www.premiumtimesng.com/feed',
    defaultCategory: 'Politics',
    region: 'Nigeria',
    tier: 'election',
  },
  {
    name: 'Punch Nigeria',
    url: 'https://punchng.com/feed/',
    defaultCategory: 'National',
    region: 'Nigeria',
    tier: 'election',
  },
  // Tier 3: High-Engagement Football & Youth Economy
  {
    name: 'BBC Sport',
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
    defaultCategory: 'Sports',
    region: 'Global',
    tier: 'sports',
  },
  {
    name: 'Nairametrics',
    url: 'https://nairametrics.com/feed/',
    defaultCategory: 'Business',
    region: 'Nigeria',
    tier: 'business',
  },
];

const FEED_TIMEOUT_MS = 9500;
const ARTICLE_PAGE_TIMEOUT_MS = 7000;
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const GENERIC_TOPIC_STOP_WORDS = new Set([
  'nigeria', 'nigerian', 'news', 'latest', 'today', 'breaking', 'new', 'the',
  'and', 'for', 'with', 'from', 'about', 'update', 'updates', 'story', 'stories',
  'boy', 'girl', 'man', 'woman', 'super', 'peter', 'john', 'david', 'paul',
  'james', 'mary', 'movie', 'film', 'drama', 'saga', 'clash', 'fight', 'video',
]);

function extractTopicMatchTokens(query: string): string[] {
  const rawTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const distinctive = rawTokens.filter((t) => !GENERIC_TOPIC_STOP_WORDS.has(t));
  return distinctive.length > 0 ? distinctive : rawTokens;
}

function matchesTopicQuery(text: string, query: string): boolean {
  const tokens = extractTopicMatchTokens(query);
  if (tokens.length === 0) return true;

  const lower = text.toLowerCase();
  const compact = lower.replace(/[^a-z0-9]/g, '');

  return tokens.some((tok) => {
    const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) return true;
    // Handle compound names/handles written with or without spaces (e.g. "Very Dark Man" vs "VeryDarkMan")
    if (tok.length >= 6 && compact.includes(tok)) return true;
    return false;
  });
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&mdash;|&ndash;/g, '—');
}

function stripHtmlTags(html: string): string {
  return decodeHtmlEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n\n')
    .trim();
}

function extractTagContent(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(regex);
  return match ? match[1].trim() : '';
}

export function parsePublishedTimestampMs(dateStr?: string, nowMs = Date.now()): number | null {
  if (!dateStr) return null;
  const cleaned = decodeHtmlEntities(dateStr).trim();
  if (!cleaned) return null;
  const ms = Date.parse(cleaned);
  if (!Number.isFinite(ms)) return null;
  if (ms < MIN_VALID_TIMESTAMP_MS) return null;
  if (ms > nowMs + FUTURE_SKEW_MS) return null;
  return ms;
}

export function getAgeHours(dateMs: number, nowMs = Date.now()): number {
  return Math.max(0, (nowMs - dateMs) / (1000 * 60 * 60));
}

export function formatAgeLabel(dateStr?: string, nowMs = Date.now()): string {
  const ms = parsePublishedTimestampMs(dateStr, nowMs);
  if (ms === null) return 'recent';
  const diffMin = Math.max(1, Math.round((nowMs - ms) / (1000 * 60)));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 48) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function isThrowbackOrRecapTitle(title: string): boolean {
  return /\b(year in review|moments of 20\d{2}|recap of 20\d{2}|looking back at 20\d{2}|throwback|flashback|on this day|\d+ years ago today)\b/i.test(
    title
  );
}

function extractPagePublishedTimestamp(
  html: string,
  nowMs = Date.now()
): { ms: number; hasExplicitTimezone: boolean } | null {
  const headSlice = html.slice(0, 80000);
  const metaPatterns = [
    /<meta[^>]+(?:property|name|itemprop)=["'](?:article:published_time|datePublished|pubdate|publishdate|DC\.date\.issued)["'][^>]+content=["']([^"']{8,45})["']/i,
    /<meta[^>]+content=["']([^"']{8,45})["'][^>]+(?:property|name|itemprop)=["'](?:article:published_time|datePublished|pubdate|publishdate|DC\.date\.issued)["']/i,
  ];

  for (const pattern of metaPatterns) {
    const match = headSlice.match(pattern);
    if (!match?.[1]) continue;
    const raw = decodeHtmlEntities(match[1]).trim();
    const ms = parsePublishedTimestampMs(raw, nowMs);
    if (ms !== null) {
      const hasExplicitTimezone = /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(raw);
      return { ms, hasExplicitTimezone };
    }
  }

  // Fallback: inspect JSON-LD script blocks anywhere in the document
  const jsonLdMatches = Array.from(
    html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
  );
  for (const block of jsonLdMatches) {
    const match = block[1].match(/"datePublished"\s*:\s*"([^"]{8,45})"/i);
    if (!match?.[1]) continue;
    const raw = decodeHtmlEntities(match[1]).trim();
    const ms = parsePublishedTimestampMs(raw, nowMs);
    if (ms !== null) {
      const hasExplicitTimezone = /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(raw);
      return { ms, hasExplicitTimezone };
    }
  }

  return null;
}

function interleaveBucketsByWindow(
  buckets: RawFeedItem[][],
  maxAgeHours: number,
  nowMs: number
): RawFeedItem[] {
  const freshBuckets = buckets
    .map((bucket) =>
      bucket
        .filter((item) => {
          const ms = item.publishedAtMs ?? parsePublishedTimestampMs(item.publishedAt, nowMs);
          if (ms === null) return false;
          if (isThrowbackOrRecapTitle(item.title)) return false;
          return getAgeHours(ms, nowMs) <= maxAgeHours;
        })
        .sort((a, b) => (b.publishedAtMs || 0) - (a.publishedAtMs || 0))
    )
    .filter((bucket) => bucket.length > 0);

  const interleaved: RawFeedItem[] = [];
  const seenLinks = new Set<string>();
  const maxDepth = Math.max(0, ...freshBuckets.map((b) => b.length));

  for (let depth = 0; depth < maxDepth; depth++) {
    for (const bucket of freshBuckets) {
      const item = bucket[depth];
      if (!item) continue;
      const normalizedLink = item.link.replace(/\/+$/, '');
      if (seenLinks.has(normalizedLink)) continue;
      seenLinks.add(normalizedLink);
      interleaved.push(item);
    }
  }

  return interleaved;
}

function isUsableImageUrl(url: string): boolean {
  if (!url || !url.startsWith('https://')) return false;
  const lower = url.toLowerCase();
  // Skip tiny icons, avatars, badges, tracking pixels, small WordPress thumbnails, and SVG logos
  const blockedPatterns = [
    '.svg',
    '.gif',
    'gravatar.com',
    'pixel',
    'tracker',
    '1x1',
    'favicon',
    'logo',
    'emoji',
    'icon',
    'avatar',
    'author',
    'badge',
    'banner-ad',
    'doubleclick',
    'ads.',
    'feeds.feedburner.com',
    '-150x150.',
    '-100x100.',
    '-300x',
    '-218x',
    'w=100',
    'w=150',
  ];
  return !blockedPatterns.some((pattern) => lower.includes(pattern));
}

function extractImageUrls(block: string, htmlBodies: string[]): string[] {
  const found = new Set<string>();

  const addCandidate = (raw?: string) => {
    if (!raw) return;
    const cleaned = decodeHtmlEntities(raw).trim();
    if (isUsableImageUrl(cleaned)) {
      found.add(cleaned);
    }
  };

  // <media:content url="..."> and <media:thumbnail url="...">
  const mediaMatches = Array.from(
    block.matchAll(/<media:(?:content|thumbnail)[^>]*\burl=["']([^"']+)["'][^>]*>/gi)
  );
  for (const m of mediaMatches) {
    addCandidate(m[1]);
  }

  // <enclosure url="..." type="image/...">
  const enclosureMatches = Array.from(block.matchAll(/<enclosure[^>]*>/gi));
  for (const m of enclosureMatches) {
    const tag = m[0];
    if (/type=["']image\//i.test(tag) || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(tag)) {
      const urlMatch = tag.match(/\burl=["']([^"']+)["']/i);
      addCandidate(urlMatch?.[1]);
    }
  }

  // Inline <img src="..."> inside description or content:encoded
  for (const html of htmlBodies) {
    const decoded = decodeHtmlEntities(html);
    const imgMatches = Array.from(decoded.matchAll(/<img[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi));
    for (const m of imgMatches) {
      addCandidate(m[1]);
    }
  }

  return Array.from(found).slice(0, 4);
}

function parseRssXml(xml: string, source: NewsFeedSource, maxPerFeed = 8): RawFeedItem[] {
  const itemMatches = Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi));
  const items: RawFeedItem[] = [];
  const nowMs = Date.now();

  for (const match of itemMatches) {
    if (items.length >= maxPerFeed) break;
    const block = match[1];

    const rawTitle = extractTagContent(block, 'title');
    const rawLink = extractTagContent(block, 'link');
    const rawDesc = extractTagContent(block, 'description');
    const rawContent = extractTagContent(block, 'content:encoded');
    const rawPubDate =
      extractTagContent(block, 'pubDate') ||
      extractTagContent(block, 'dc:date') ||
      extractTagContent(block, 'published') ||
      extractTagContent(block, 'updated');

    const title = stripHtmlTags(rawTitle);
    const link = decodeHtmlEntities(rawLink).trim();
    if (!title || !link || !link.startsWith('http')) continue;
    if (isThrowbackOrRecapTitle(title)) continue;

    // Require a valid publish timestamp and drop anything older than the 48h hard ceiling
    const publishedAtMs = parsePublishedTimestampMs(rawPubDate, nowMs);
    if (publishedAtMs === null) continue;
    if (getAgeHours(publishedAtMs, nowMs) > FALLBACK_WINDOW_HOURS) continue;

    const description = stripHtmlTags(rawDesc);
    if (!isAdSenseSafeStory(title, description)) continue;

    const fullText = stripHtmlTags(rawContent || rawDesc);
    const imageUrls = extractImageUrls(block, [rawContent, rawDesc]);

    items.push({
      title,
      link,
      description: description.slice(0, 600),
      fullText: fullText.slice(0, 4500),
      publishedAt: new Date(publishedAtMs).toISOString(),
      publishedAtMs,
      sourceName: source.name,
      defaultCategory: source.defaultCategory,
      imageUrls,
      tier: source.tier,
    });
  }

  items.sort((a, b) => (b.publishedAtMs || 0) - (a.publishedAtMs || 0));
  return items;
}

async function fetchSingleFeed(source: NewsFeedSource, maxPerFeed = 8): Promise<RawFeedItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

  try {
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WestBridgeNewsBot/1.0 (+https://westbridgenews.com)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return [];
    }

    const xml = await res.text();
    return parseRssXml(xml, source, maxPerFeed);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches the actual source article webpage to extract the real og:image lead photo,
 * additional embedded editorial images, verified article publish timestamp, and full
 * multi-paragraph article text. Flags `isStalePage` if the real webpage publish date
 * exceeds the active freshness window (prevents recycled/re-indexed old posts).
 */
export async function enrichFeedItemFromSourcePage(
  item: RawFeedItem,
  maxAgeHours = FRESH_WINDOW_HOURS
): Promise<RawFeedItem> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ARTICLE_PAGE_TIMEOUT_MS);

  try {
    const res = await fetch(item.link, {
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
      cache: 'no-store',
    });

    if (!res.ok) return item;
    const html = await res.text();
    const nowMs = Date.now();

    // Verify true publication date on the actual article webpage
    let verifiedPublishedAt = item.publishedAt;
    let verifiedPublishedAtMs = item.publishedAtMs;
    let isStalePage = false;

    const pageDate = extractPagePublishedTimestamp(html, nowMs);
    if (pageDate) {
      const toleranceHours = pageDate.hasExplicitTimezone ? 1 : 2;
      if (getAgeHours(pageDate.ms, nowMs) > maxAgeHours + toleranceHours) {
        isStalePage = true;
      }
      if (!verifiedPublishedAtMs || pageDate.ms < verifiedPublishedAtMs) {
        verifiedPublishedAtMs = pageDate.ms;
        verifiedPublishedAt = new Date(pageDate.ms).toISOString();
      }
    }

    const collectedImages: string[] = [];
    const seenImgs = new Set<string>();
    const addImg = (raw?: string) => {
      if (!raw) return;
      const cleaned = decodeHtmlEntities(raw).trim();
      const key = cleaned.split('?')[0];
      if (isUsableImageUrl(cleaned) && !seenImgs.has(key)) {
        seenImgs.add(key);
        collectedImages.push(cleaned);
      }
    };

    // 1. Primary lead photo from OpenGraph / Twitter Card meta tags
    const metaImgPatterns = [
      /<meta[^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image)["'][^>]+content=["'](https?:\/\/[^"']+)["']/gi,
      /<meta[^>]+content=["'](https?:\/\/[^"']+)["'][^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image)["']/gi,
    ];
    for (const pattern of metaImgPatterns) {
      for (const m of Array.from(html.matchAll(pattern))) {
        addImg(m[1]);
      }
    }

    // 2. Focus on <article> or <main> body and strip sidebars, related-post blocks, and linked thumbnails
    const articleBlockMatch =
      html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) ||
      html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);

    const bodyHtml = (articleBlockMatch ? articleBlockMatch[1] : html)
      .replace(/<(script|style|noscript|aside|nav|footer|form|header)\b[\s\S]*?<\/\1>/gi, ' ')
      // Strip common related-articles / trending / recommended widgets so their thumbnails never leak in
      .replace(
        /<(?:div|section|ul)\b[^>]*(?:class|id)=["'][^"']*(?:related|trending|recommended|popular|more-stories|read-also|also-read|sidebar|widget|author-box|comments?|share|social|jp-relatedposts|yarpp)[^"']*["'][^>]*>[\s\S]*?<\/(?:div|section|ul)>/gi,
        ' '
      );

    // Only accept images inside prose/figures that are NOT wrapped in <a> links to other articles
    const bodyWithoutLinkedImgs = bodyHtml.replace(/<a\b[^>]*>[\s\S]*?<img\b[^>]*>[\s\S]*?<\/a>/gi, ' ');
    const figureMatches = Array.from(bodyWithoutLinkedImgs.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/gi));
    for (const fig of figureMatches) {
      const imgMatch = fig[1].match(/<img[^>]+(?:data-lazy-src|data-src|src)=["'](https?:\/\/[^"']+)["'][^>]*>/i);
      if (imgMatch?.[1]) {
        addImg(imgMatch[1]);
      }
      if (collectedImages.length >= 4) break;
    }

    // Preserve any RSS media images as backup only if page og:image wasn't found
    if (collectedImages.length === 0) {
      for (const rssImg of item.imageUrls) {
        addImg(rssImg);
      }
    }

    // 3. Extract full body paragraphs
    const pMatches = Array.from(bodyHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi));
    const meaningfulParagraphs: string[] = [];
    for (const m of pMatches) {
      const text = stripHtmlTags(m[1]).replace(/\s+/g, ' ').trim();
      if (text.length < 45) continue;
      // Skip common boilerplate footers / newsletter prompts
      if (/^(read also|also read|subscribe|follow us|copyright|all rights reserved|share this|leave a comment)/i.test(text)) {
        continue;
      }
      meaningfulParagraphs.push(text);
    }

    const scrapedText = meaningfulParagraphs.join('\n\n').slice(0, 10000);

    return {
      ...item,
      publishedAt: verifiedPublishedAt,
      publishedAtMs: verifiedPublishedAtMs,
      isStalePage,
      fullText: scrapedText.length > item.fullText.length ? scrapedText : item.fullText,
      imageUrls: collectedImages.length > 0 ? collectedImages.slice(0, 6) : item.imageUrls,
    };
  } catch {
    return item;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Queries Bing News RSS for live breaking stories matching a specific celebrity,
 * viral saga, or 2027 election keyword, strictly bounded by freshness interval
 * (`interval="7"` = Past 24 Hours, `interval="8"` = Past 7 Days filtered to 48h).
 */
export async function fetchTopicRadarCandidates(
  topicQuery: string,
  maxItems = 8,
  options?: { interval?: '7' | '8'; maxAgeHours?: number }
): Promise<RawFeedItem[]> {
  const cleanQuery = topicQuery.trim();
  if (!cleanQuery) return [];

  const interval = options?.interval ?? '7';
  const maxAgeHours =
    options?.maxAgeHours ?? (interval === '7' ? FRESH_WINDOW_HOURS : FALLBACK_WINDOW_HOURS);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

  try {
    const searchStr = /nigeria/i.test(cleanQuery) ? cleanQuery : `${cleanQuery} Nigeria`;
    const rssUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(
      searchStr
    )}&qft=interval%3d%22${interval}%22&format=rss`;

    const res = await fetch(rssUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      cache: 'no-store',
    });

    if (!res.ok) return [];
    const xml = await res.text();
    const itemMatches = Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi));
    const items: RawFeedItem[] = [];
    const seenUrls = new Set<string>();
    const nowMs = Date.now();

    const inferredCategory = /election|tinubu|atiku|obi|wike|inec|senate|governor|pdp|apc|adc/i.test(
      cleanQuery
    )
      ? 'Politics'
      : /osimhen|super eagles|football|premier league|npfl|afcon|caf/i.test(cleanQuery)
        ? 'Sports'
        : 'Entertainment';

    const inferredTier: RawFeedItem['tier'] =
      inferredCategory === 'Politics'
        ? 'election'
        : inferredCategory === 'Sports'
          ? 'sports'
          : 'viral';

    for (const match of itemMatches) {
      if (items.length >= maxItems) break;
      const block = match[1];
      const title = stripHtmlTags(extractTagContent(block, 'title'));
      const rawLink = decodeHtmlEntities(extractTagContent(block, 'link')).trim();
      const description = stripHtmlTags(extractTagContent(block, 'description'));
      const rawPubDate = extractTagContent(block, 'pubDate') || extractTagContent(block, 'dc:date');
      const sourceName =
        stripHtmlTags(extractTagContent(block, 'News:Source')) || 'Nigeria News Wire';

      if (!title || !rawLink) continue;
      if (isThrowbackOrRecapTitle(title)) continue;
      if (!isAdSenseSafeStory(title, description)) continue;
      if (!matchesTopicQuery(`${title} ${description}`, cleanQuery)) continue;

      const publishedAtMs = parsePublishedTimestampMs(rawPubDate, nowMs);
      if (publishedAtMs === null) continue;
      if (getAgeHours(publishedAtMs, nowMs) > maxAgeHours) continue;

      let directUrl = rawLink;
      try {
        const parsed = new URL(rawLink);
        const unwrapped = parsed.searchParams.get('url');
        if (unwrapped && unwrapped.startsWith('https://')) {
          directUrl = unwrapped;
        }
      } catch {
        continue;
      }

      if (!directUrl.startsWith('https://')) continue;
      if (/youtube\.com|youtu\.be|tiktok\.com|headtopics\.com|msn\.com/i.test(directUrl)) continue;

      const normUrl = directUrl.replace(/\/+$/, '');
      if (seenUrls.has(normUrl)) continue;
      seenUrls.add(normUrl);

      items.push({
        title,
        link: directUrl,
        description: description.slice(0, 600),
        fullText: description.slice(0, 4500),
        publishedAt: new Date(publishedAtMs).toISOString(),
        publishedAtMs,
        sourceName,
        defaultCategory: inferredCategory,
        imageUrls: [],
        tier: inferredTier,
      });
    }

    items.sort((a, b) => (b.publishedAtMs || 0) - (a.publishedAtMs || 0));
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches all configured Nigerian viral, 2027 election, and sports RSS feeds in parallel
 * alongside rotating hot-watchlist radar searches, enforcing a strict 24-hour freshness
 * window and falling back to 48 hours ONLY when zero fresh items exist within 24 hours.
 */
export async function fetchDiverseFeedCandidates(focusTopic?: string): Promise<{
  feedsSucceeded: number;
  items: RawFeedItem[];
  freshnessWindowHours: 24 | 48;
}> {
  const nowMs = Date.now();

  // Focused Topic Hunt mode (e.g. "VeryDarkMan", "Yul Edochie", "2027 Election")
  if (focusTopic && focusTopic.trim().length > 0) {
    const query = focusTopic.trim();
    const [radar24, feedBuckets] = await Promise.all([
      fetchTopicRadarCandidates(query, 10, {
        interval: '7',
        maxAgeHours: FRESH_WINDOW_HOURS,
      }),
      Promise.all(NEWS_FEED_SOURCES.map((source) => fetchSingleFeed(source, 10))),
    ]);

    const matchingFromRss = feedBuckets
      .flat()
      .filter((item) => matchesTopicQuery(`${item.title} ${item.description}`, query));

    const rssActiveCount = feedBuckets.filter((b) => b.length > 0).length;

    // Primary window: strictly last 24 hours
    const items24 = interleaveBucketsByWindow(
      [radar24, matchingFromRss],
      FRESH_WINDOW_HOURS,
      nowMs
    );
    if (items24.length > 0) {
      return {
        feedsSucceeded: rssActiveCount + (radar24.length > 0 ? 1 : 0),
        items: items24,
        freshnessWindowHours: 24,
      };
    }

    // Fallback window: ONLY when nothing was found in the last 24 hours -> check up to 48 hours
    const radar48 = await fetchTopicRadarCandidates(query, 10, {
      interval: '8',
      maxAgeHours: FALLBACK_WINDOW_HOURS,
    });
    const items48 = interleaveBucketsByWindow(
      [radar48, matchingFromRss],
      FALLBACK_WINDOW_HOURS,
      nowMs
    );

    return {
      feedsSucceeded: rssActiveCount + (radar48.length > 0 ? 1 : 0),
      items: items48,
      freshnessWindowHours: 48,
    };
  }

  // Standard priority run: all 11 RSS feeds + 2 rotating watchlist radar queries (24h first)
  const hourSlot = Math.floor(nowMs / (1000 * 60 * 60 * 3));
  const radarTopicA = DEFAULT_WATCHLIST_TOPICS[hourSlot % DEFAULT_WATCHLIST_TOPICS.length];
  const radarTopicB = DEFAULT_WATCHLIST_TOPICS[(hourSlot + 2) % DEFAULT_WATCHLIST_TOPICS.length];

  const [rssResults, radarA24, radarB24] = await Promise.all([
    Promise.all(
      NEWS_FEED_SOURCES.map(async (source) => {
        const items = await fetchSingleFeed(source, 8);
        return { source, items };
      })
    ),
    fetchTopicRadarCandidates(radarTopicA, 5, {
      interval: '7',
      maxAgeHours: FRESH_WINDOW_HOURS,
    }),
    fetchTopicRadarCandidates(radarTopicB, 5, {
      interval: '7',
      maxAgeHours: FRESH_WINDOW_HOURS,
    }),
  ]);

  const primaryBuckets: RawFeedItem[][] = [];
  if (radarA24.length > 0) primaryBuckets.push(radarA24);
  if (radarB24.length > 0) primaryBuckets.push(radarB24);
  for (const r of rssResults) {
    if (r.items.length > 0) primaryBuckets.push(r.items);
  }

  // Primary window: strictly last 24 hours
  const within24h = interleaveBucketsByWindow(primaryBuckets, FRESH_WINDOW_HOURS, nowMs);
  if (within24h.length > 0) {
    return {
      feedsSucceeded: primaryBuckets.length,
      items: within24h,
      freshnessWindowHours: 24,
    };
  }

  // Fallback window: ONLY when zero items exist across all feeds within 24 hours -> widen to 48h
  const [radarA48, radarB48] = await Promise.all([
    fetchTopicRadarCandidates(radarTopicA, 5, {
      interval: '8',
      maxAgeHours: FALLBACK_WINDOW_HOURS,
    }),
    fetchTopicRadarCandidates(radarTopicB, 5, {
      interval: '8',
      maxAgeHours: FALLBACK_WINDOW_HOURS,
    }),
  ]);

  const fallbackBuckets: RawFeedItem[][] = [];
  if (radarA48.length > 0) fallbackBuckets.push(radarA48);
  if (radarB48.length > 0) fallbackBuckets.push(radarB48);
  for (const r of rssResults) {
    if (r.items.length > 0) fallbackBuckets.push(r.items);
  }

  const within48h = interleaveBucketsByWindow(fallbackBuckets, FALLBACK_WINDOW_HOURS, nowMs);

  return {
    feedsSucceeded: fallbackBuckets.length,
    items: within48h,
    freshnessWindowHours: 48,
  };
}
