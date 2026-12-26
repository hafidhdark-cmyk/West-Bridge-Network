export interface PhotoCandidate {
  url: string;
  sourceLabel: string;
  contextHint: string;
}

const BING_TIMEOUT_MS = 5000;
const PAGE_OG_TIMEOUT_MS = 4500;
const WIKI_TIMEOUT_MS = 4500;

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'amid', 'among', 'and', 'are', 'been',
  'before', 'being', 'between', 'both', 'but', 'calls', 'claims', 'could',
  'days', 'during', 'each', 'first', 'for', 'from', 'have', 'here', 'into',
  'its', 'just', 'last', 'lives', 'makes', 'making', 'more', 'most', 'much',
  'must', 'new', 'news', 'next', 'not', 'now', 'off', 'one', 'only', 'other',
  'out', 'over', 'report', 'reports', 'says', 'second', 'should', 'some',
  'state', 'still', 'such', 'than', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'those', 'through', 'two', 'under', 'until',
  'very', 'was', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'why', 'will', 'with', 'within', 'without', 'would', 'year', 'years',
]);

function decodeXml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function isCleanPhotoUrl(url: string): boolean {
  if (!url || !url.startsWith('https://')) return false;
  const lower = url.toLowerCase();
  const blocked = [
    '.svg',
    '.gif',
    '.ico',
    '.tif',
    'flag_of_',
    'coat_of_arms',
    'emblem_of_',
    'map_of_',
    'locator_map',
    'location_map',
    'logo',
    'wordmark',
    'favicon',
    'avatar',
    'placeholder',
    'default-image',
    'no-image',
    'gravatar',
    'pixel',
    '1x1',
    'doubleclick',
  ];
  return !blocked.some((b) => lower.includes(b));
}

function tokenizeKeywords(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return new Set(words);
}

function shareEnoughKeywords(storyTitle: string, candidateTitle: string): boolean {
  const base = tokenizeKeywords(storyTitle);
  const cand = tokenizeKeywords(candidateTitle);
  let overlap = 0;
  base.forEach((w) => {
    if (cand.has(w)) overlap++;
  });
  return overlap >= 2;
}

async function extractOgImageFromUrl(pageUrl: string): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PAGE_OG_TIMEOUT_MS);

  try {
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;

    // Only read head / first ~45KB where meta tags live for speed
    const html = (await res.text()).slice(0, 45000);
    const patterns = [
      /<meta[^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image)["'][^>]+content=["'](https:\/\/[^"']+)["']/i,
      /<meta[^>]+content=["'](https:\/\/[^"']+)["'][^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image)["']/i,
    ];
    for (const p of patterns) {
      const m = html.match(p);
      if (m?.[1]) {
        const clean = decodeXml(m[1]);
        if (isCleanPhotoUrl(clean)) return clean;
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Searches Bing News RSS for other news outlets covering the EXACT SAME breaking story,
 * verifies title keyword overlap, and extracts each outlet's og:image lead photo.
 */
async function fetchSameStoryCrossOutletPhotos(
  query: string,
  originalTitle: string,
  originalUrl: string
): Promise<PhotoCandidate[]> {
  if (!query.trim()) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BING_TIMEOUT_MS);

  let originalHost = '';
  try {
    originalHost = new URL(originalUrl).hostname.replace(/^www\./, '');
  } catch {
    originalHost = '';
  }

  try {
    const rssUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(query)}&format=rss`;
    const res = await fetch(rssUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': BROWSER_UA },
      cache: 'no-store',
    });
    if (!res.ok) return [];

    const xml = await res.text();
    const itemMatches = Array.from(xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi));

    const targets: Array<{ url: string; title: string; host: string }> = [];
    const seenHosts = new Set<string>([originalHost]);

    for (const m of itemMatches) {
      if (targets.length >= 5) break;
      const block = m[1];
      const title = decodeXml(block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '');
      const rawLink = decodeXml(block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '');
      if (!title || !rawLink) continue;

      // Require clear keyword overlap with our story so unrelated trending stories are skipped
      if (!shareEnoughKeywords(originalTitle, title)) continue;

      let articleUrl = rawLink;
      try {
        const parsed = new URL(rawLink);
        const unwrapped = parsed.searchParams.get('url');
        if (unwrapped && unwrapped.startsWith('https://')) {
          articleUrl = unwrapped;
        }
      } catch {
        continue;
      }

      if (!articleUrl.startsWith('https://')) continue;
      // Skip video-only pages or aggregators that serve generic cards
      if (/youtube\.com|youtu\.be|tiktok\.com|headtopics\.com|msn\.com/i.test(articleUrl)) continue;

      let host = '';
      try {
        host = new URL(articleUrl).hostname.replace(/^www\./, '');
      } catch {
        continue;
      }
      if (seenHosts.has(host)) continue;
      seenHosts.add(host);

      targets.push({ url: articleUrl, title, host });
    }

    const ogResults = await Promise.all(
      targets.map(async (t) => {
        const ogImg = await extractOgImageFromUrl(t.url);
        if (!ogImg) return null;
        return {
          url: ogImg,
          sourceLabel: t.host,
          contextHint: `Press photo from ${t.host} covering: "${t.title}"`,
        } as PhotoCandidate;
      })
    );

    return ogResults.filter((x): x is PhotoCandidate => Boolean(x));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches verified high-resolution photograph for an exact named entity (person, stadium,
 * institution, city) from Wikipedia's pageimages API.
 */
async function fetchWikipediaEntityPhoto(entityName: string): Promise<PhotoCandidate | null> {
  const cleanName = entityName.trim();
  if (cleanName.length < 3) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WIKI_TIMEOUT_MS);

  try {
    const apiUrl =
      'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&generator=search&gsrlimit=2&gsrsearch=' +
      encodeURIComponent(cleanName) +
      '&prop=pageimages|extracts&exintro=1&exsentences=1&explaintext=1&piprop=thumbnail&pithumbsize=1000';

    const res = await fetch(apiUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'WestBridgeNewsBot/1.0 (+https://westbridgenews.com)' },
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as Array<{
      index?: number;
      title?: string;
      extract?: string;
      thumbnail?: { source?: string; width?: number; height?: number };
    }>;

    pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

    for (const page of pages) {
      const rawThumb = page.thumbnail?.source;
      if (!rawThumb) continue;
      // Strip tracking query param if Wikimedia appends utm_source
      const cleanUrl = rawThumb.split('?utm_source=')[0];
      if (!isCleanPhotoUrl(cleanUrl)) continue;
      const w = page.thumbnail?.width || 0;
      if (w > 0 && w < 400) continue;

      return {
        url: cleanUrl,
        sourceLabel: 'Wikimedia Commons / Wikipedia',
        contextHint: `Wikipedia verified photo of "${page.title || cleanName}" — ${(page.extract || '').slice(0, 140)}`,
      };
    }

    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Collects high-precision, strictly relevant candidate inline photos from:
 * 1) Non-linked prose figures inside the original article page
 * 2) Other news outlets covering the EXACT SAME breaking story (Bing News RSS og:images)
 * 3) Exact Wikipedia entity photos for the key people, venues, and institutions in the story
 *
 * Returns ONLY genuine candidates (zero random keyword spam or generic category fillers);
 * every candidate is subsequently verified visually by Gemini Vision before being attached.
 */
export async function gatherRelevantPhotoCandidates(params: {
  storyTitle: string;
  sourceUrl: string;
  coverImageUrl: string;
  extraSourceImages: string[];
  sameStoryQuery: string;
  entityQueries: string[];
}): Promise<PhotoCandidate[]> {
  const seenBaseUrls = new Set<string>();
  if (params.coverImageUrl) {
    seenBaseUrls.add(params.coverImageUrl.split('?')[0].trim());
  }

  const candidates: PhotoCandidate[] = [];
  const addCandidate = (cand: PhotoCandidate | null) => {
    if (!cand || !isCleanPhotoUrl(cand.url)) return;
    const key = cand.url.split('?')[0].trim();
    if (seenBaseUrls.has(key)) return;
    seenBaseUrls.add(key);
    candidates.push(cand);
  };

  // 1. Clean prose photos directly from the original article (excluding cover image)
  for (const url of params.extraSourceImages) {
    addCandidate({
      url,
      sourceLabel: 'Original report',
      contextHint: `Embedded editorial figure from original article: "${params.storyTitle}"`,
    });
  }

  // 2 & 3. Run cross-outlet same-story search + Wikipedia entity lookups in parallel
  const entityList = params.entityQueries
    .map((e) => e.trim())
    .filter((e) => e.length >= 3)
    .slice(0, 4);

  const [crossOutletPhotos, wikiPhotos] = await Promise.all([
    fetchSameStoryCrossOutletPhotos(
      params.sameStoryQuery || params.storyTitle,
      params.storyTitle,
      params.sourceUrl
    ),
    Promise.all(entityList.map((entity) => fetchWikipediaEntityPhoto(entity))),
  ]);

  for (const photo of crossOutletPhotos) {
    addCandidate(photo);
  }
  for (const photo of wikiPhotos) {
    addCandidate(photo);
  }

  return candidates.slice(0, 6);
}
