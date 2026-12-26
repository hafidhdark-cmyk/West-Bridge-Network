export interface NewsFeedSource {
  name: string;
  url: string;
  defaultCategory: string;
  region: 'Nigeria' | 'Africa' | 'Global';
}

export interface RawFeedItem {
  title: string;
  link: string;
  description: string;
  fullText: string;
  publishedAt: string;
  sourceName: string;
  defaultCategory: string;
  imageUrls: string[];
}

export const NEWS_FEED_SOURCES: NewsFeedSource[] = [
  {
    name: 'Channels TV',
    url: 'https://www.channelstv.com/feed/',
    defaultCategory: 'National',
    region: 'Nigeria',
  },
  {
    name: 'Premium Times',
    url: 'https://www.premiumtimesng.com/feed',
    defaultCategory: 'Politics',
    region: 'Nigeria',
  },
  {
    name: 'Vanguard Nigeria',
    url: 'https://www.vanguardngr.com/feed/',
    defaultCategory: 'National',
    region: 'Nigeria',
  },
  {
    name: 'Daily Trust',
    url: 'https://dailytrust.com/feed/',
    defaultCategory: 'Security',
    region: 'Nigeria',
  },
  {
    name: 'Punch Nigeria',
    url: 'https://punchng.com/feed/',
    defaultCategory: 'National',
    region: 'Nigeria',
  },
  {
    name: 'Nairametrics',
    url: 'https://nairametrics.com/feed/',
    defaultCategory: 'Business',
    region: 'Nigeria',
  },
  {
    name: 'TechCabal',
    url: 'https://techcabal.com/feed/',
    defaultCategory: 'Tech',
    region: 'Africa',
  },
  {
    name: 'BBC Africa',
    url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml',
    defaultCategory: 'World',
    region: 'Africa',
  },
  {
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    defaultCategory: 'World',
    region: 'Global',
  },
  {
    name: 'BBC Sport',
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
    defaultCategory: 'Sports',
    region: 'Global',
  },
  {
    name: 'BBC Entertainment',
    url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml',
    defaultCategory: 'Entertainment',
    region: 'Global',
  },
];

const FEED_TIMEOUT_MS = 6500;
const ARTICLE_PAGE_TIMEOUT_MS = 6500;
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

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

function parseRssXml(xml: string, source: NewsFeedSource, maxPerFeed = 4): RawFeedItem[] {
  const itemMatches = Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi));
  const items: RawFeedItem[] = [];

  for (const match of itemMatches) {
    if (items.length >= maxPerFeed) break;
    const block = match[1];

    const rawTitle = extractTagContent(block, 'title');
    const rawLink = extractTagContent(block, 'link');
    const rawDesc = extractTagContent(block, 'description');
    const rawContent = extractTagContent(block, 'content:encoded');
    const rawPubDate = extractTagContent(block, 'pubDate') || extractTagContent(block, 'dc:date');

    const title = stripHtmlTags(rawTitle);
    const link = decodeHtmlEntities(rawLink).trim();
    if (!title || !link || !link.startsWith('http')) continue;

    const description = stripHtmlTags(rawDesc);
    const fullText = stripHtmlTags(rawContent || rawDesc);
    const imageUrls = extractImageUrls(block, [rawContent, rawDesc]);

    items.push({
      title,
      link,
      description: description.slice(0, 600),
      fullText: fullText.slice(0, 4500),
      publishedAt: rawPubDate || new Date().toISOString(),
      sourceName: source.name,
      defaultCategory: source.defaultCategory,
      imageUrls,
    });
  }

  return items;
}

async function fetchSingleFeed(source: NewsFeedSource): Promise<RawFeedItem[]> {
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
    return parseRssXml(xml, source, 4);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches the actual source article webpage to extract the real og:image lead photo,
 * additional embedded editorial images, and the full multi-paragraph article text
 * (WordPress RSS feeds typically only expose a 2-sentence teaser and omit photos).
 */
export async function enrichFeedItemFromSourcePage(item: RawFeedItem): Promise<RawFeedItem> {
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
 * Fetches all configured RSS feeds in parallel and interleaves stories round-robin
 * so every automated run covers multiple regions and categories evenly.
 */
export async function fetchDiverseFeedCandidates(): Promise<{
  feedsSucceeded: number;
  items: RawFeedItem[];
}> {
  const results = await Promise.all(
    NEWS_FEED_SOURCES.map(async (source) => {
      const items = await fetchSingleFeed(source);
      return { source, items };
    })
  );

  const nonEmptyBuckets = results
    .map((r) => r.items)
    .filter((bucket) => bucket.length > 0);

  // Interleave round-robin so we get 1 top story from each source before taking a 2nd
  const interleaved: RawFeedItem[] = [];
  const seenLinks = new Set<string>();
  const maxDepth = Math.max(0, ...nonEmptyBuckets.map((b) => b.length));

  for (let depth = 0; depth < maxDepth; depth++) {
    for (const bucket of nonEmptyBuckets) {
      const item = bucket[depth];
      if (!item) continue;
      const normalizedLink = item.link.replace(/\/+$/, '');
      if (seenLinks.has(normalizedLink)) continue;
      seenLinks.add(normalizedLink);
      interleaved.push(item);
    }
  }

  return {
    feedsSucceeded: nonEmptyBuckets.length,
    items: interleaved,
  };
}
