import { CATEGORIES } from './categories';
import { DEFAULT_ARTICLE_IMAGE } from './siteConfig';
import { GalleryImage, serializeArticleMedia } from './newsData';
import { gatherRelevantPhotoCandidates, PhotoCandidate } from './editorialImages';
import type { RawFeedItem } from './newsFeeds';

export interface RewrittenDraftPayload {
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  imageUrl: string;
  readTime: string;
  sourceUrl: string;
  sourceName: string;
  modelUsed: string;
  wordCount: number;
  inlinePhotoCount: number;
}

interface GeminiArticleDraftJson {
  title?: string;
  category?: string;
  summary?: string;
  paragraphs?: string[];
  sameStoryQuery?: string;
  entityQueries?: string[];
}

interface GeminiVisionAuditJson {
  results?: Array<{
    index?: number;
    approved?: boolean;
    caption?: string;
    afterParagraph?: number;
    reason?: string;
  }>;
}

interface DownloadedImage {
  candidate: PhotoCandidate;
  mimeType: string;
  base64: string;
}

const VALID_CATEGORIES = CATEGORIES.map((c) => c.name).filter(
  (name) => name.toLowerCase() !== 'discover'
);

const DEFAULT_GEMINI_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.1-flash-lite-preview',
  'gemini-3.8-flash',
];

const GEMINI_REQUEST_TIMEOUT_MS = 35000;
const IMAGE_DOWNLOAD_TIMEOUT_MS = 5000;
const MAX_INLINE_PHOTOS = 3;

const IMAGE_FETCH_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function getModelPriorityList(): string[] {
  const preferred = process.env.GEMINI_MODEL?.trim();
  if (!preferred) return DEFAULT_GEMINI_MODELS;
  return [preferred, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== preferred)];
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 80);
  return base || `wbn-report-${Date.now()}`;
}

function normalizeCategory(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const match = VALID_CATEGORIES.find(
    (cat) => cat.toLowerCase() === raw.trim().toLowerCase()
  );
  return match || fallback;
}

function parseJsonSafely<T>(text: string): T | null {
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callGeminiPartsJson<T>(
  parts: Array<Record<string, any>>,
  apiKey: string,
  options?: { temperature?: number; maxOutputTokens?: number }
): Promise<{ data: T; modelUsed: string }> {
  let lastError = 'Gemini API returned no valid response';
  const modelsToTry = getModelPriorityList();

  for (const model of modelsToTry) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), GEMINI_REQUEST_TIMEOUT_MS);

    const generationConfig: Record<string, any> = {
      temperature: options?.temperature ?? 0.45,
      maxOutputTokens: options?.maxOutputTokens ?? 6144,
      responseMimeType: 'application/json',
    };

    if (model.includes('gemini-4')) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig,
        }),
      });
    } catch (err: any) {
      lastError = `${model}: ${err?.name === 'AbortError' ? 'request timed out' : err?.message || 'network error'}`;
      continue;
    } finally {
      clearTimeout(timeout);
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      lastError = `${model} HTTP ${res.status}: ${errText.slice(0, 180)}`;
      if (
        res.status === 400 ||
        res.status === 403 ||
        res.status === 404 ||
        res.status === 429 ||
        res.status >= 500
      ) {
        continue;
      }
      throw new Error(lastError);
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      lastError = `${model} returned empty candidate text`;
      continue;
    }

    const parsed = parseJsonSafely<T>(rawText);
    if (parsed) {
      return { data: parsed, modelUsed: model };
    }
    lastError = `${model} returned malformed JSON`;
  }

  throw new Error(lastError);
}

async function downloadImageForVision(
  url: string
): Promise<{ mimeType: string; base64: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), IMAGE_DOWNLOAD_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': IMAGE_FETCH_UA,
        Accept: 'image/jpeg,image/png,image/webp,image/*;q=0.8',
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const rawType = (res.headers.get('content-type') || '').toLowerCase();
    const mimeType = rawType.includes('png')
      ? 'image/png'
      : rawType.includes('webp')
        ? 'image/webp'
        : rawType.includes('jpeg') || rawType.includes('jpg')
          ? 'image/jpeg'
          : '';

    if (!mimeType) return null;

    const buffer = Buffer.from(await res.arrayBuffer());
    // Reject tiny placeholder icons (<8KB) or oversized multi-MB payloads (>3.5MB)
    if (buffer.byteLength < 8000 || buffer.byteLength > 3_500_000) return null;

    return {
      mimeType,
      base64: buffer.toString('base64'),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Uses Gemini Vision to visually inspect every candidate photo against the article
 * AND the Cover Photo reference. Rejects unrelated people/events, logos, text cards,
 * and visual duplicates, and writes strictly truthful captions from what is visible.
 */
async function verifyAndPlaceInlinePhotosWithVision(params: {
  title: string;
  category: string;
  paragraphs: string[];
  coverImageUrl: string;
  candidates: PhotoCandidate[];
  apiKey: string;
}): Promise<GalleryImage[]> {
  if (params.candidates.length === 0) return [];

  // Download Cover reference + candidate images in parallel (auto-drops broken/403 URLs too)
  const [coverBin, downloadedCandidates] = await Promise.all([
    params.coverImageUrl ? downloadImageForVision(params.coverImageUrl) : Promise.resolve(null),
    Promise.all(
      params.candidates.map(async (candidate): Promise<DownloadedImage | null> => {
        const bin = await downloadImageForVision(candidate.url);
        if (!bin) return null;
        return { candidate, mimeType: bin.mimeType, base64: bin.base64 };
      })
    ),
  ]);

  const validDownloads = downloadedCandidates.filter(
    (d): d is DownloadedImage => Boolean(d)
  );
  if (validDownloads.length === 0) return [];

  const paragraphOutline = params.paragraphs
    .map((p, idx) => `Paragraph ${idx + 1}: ${p.slice(0, 150)}...`)
    .join('\n');

  const candidateHints = validDownloads
    .map((d, idx) => `Candidate ${idx + 1} (from ${d.candidate.sourceLabel}): ${d.candidate.contextHint}`)
    .join('\n');

  const parts: Array<Record<string, any>> = [
    {
      text: [
        'You are a strict Photo Editor at West Bridge News performing a visual verification check.',
        'Treat the article below as VERIFIED CURRENT 2026 BREAKING NEWS (do NOT reject a real person just because their role, team, or office changed recently).',
        '',
        `Article Title: ${params.title}`,
        `Category: ${params.category}`,
        '',
        'Paragraph Outline:',
        paragraphOutline,
        '',
        'Candidate Metadata Hints:',
        candidateHints,
        '',
        'STRICT VISUAL APPROVAL RULES:',
        '1. Approve (`approved: true`) ONLY if the candidate image is a genuine, clear photograph directly relevant to this specific article (showing a key person, club/team, stadium/venue, government institution, city, or event directly discussed in the story).',
        '2. REJECT (`approved: false`) if the image shows:',
        '   - An unrelated person, politician, or celebrity not connected to this story (e.g., a Nigerian politician in a football article, or vice versa).',
        '   - A visual duplicate or near-identical crop of the Cover Photo reference.',
        '   - A news channel logo, TV graphic, social media screenshot, text-only banner, blurry/corrupted image, flag, or map.',
        '3. HONEST CAPTIONING: For every approved photo, write a crisp 1-sentence factual caption describing ONLY what is actually visible in the photograph (never invent actions not pictured).',
        `4. PLACEMENT: Assign each approved photo an "afterParagraph" integer (1 to ${params.paragraphs.length}) matching the paragraph whose topic best fits the photo. Spread approved photos cleanly across different paragraphs (never put two on the same paragraph).`,
        `5. Approve at most ${MAX_INLINE_PHOTOS} strongest distinct photos. If fewer than ${MAX_INLINE_PHOTOS} genuinely match, approve ONLY the genuine matches — NEVER force an unrelated photo!`,
        '',
        'Return ONLY valid JSON matching this schema:',
        '{"results":[{"index":1,"approved":true,"caption":"string","afterParagraph":3,"reason":"short note"}]}',
      ].join('\n'),
    },
  ];

  if (coverBin) {
    parts.push({ text: '--- COVER PHOTO REFERENCE (reject any candidate that is visually identical to this cover photo) ---' });
    parts.push({ inlineData: { mimeType: coverBin.mimeType, data: coverBin.base64 } });
  }

  validDownloads.forEach((item, idx) => {
    parts.push({ text: `--- CANDIDATE ${idx + 1} ---` });
    parts.push({ inlineData: { mimeType: item.mimeType, data: item.base64 } });
  });

  try {
    const { data } = await callGeminiPartsJson<GeminiVisionAuditJson>(parts, params.apiKey, {
      temperature: 0.15,
      maxOutputTokens: 1500,
    });

    const approvedList: GalleryImage[] = [];
    const usedParagraphs = new Set<number>();

    for (const entry of data.results || []) {
      if (!entry?.approved) continue;
      if (approvedList.length >= MAX_INLINE_PHOTOS) break;

      const idx = Number(entry.index) - 1;
      if (idx < 0 || idx >= validDownloads.length) continue;

      const downloaded = validDownloads[idx];
      let targetParagraph = Math.max(
        1,
        Math.min(Number(entry.afterParagraph) || 3, params.paragraphs.length)
      );

      while (usedParagraphs.has(targetParagraph) && targetParagraph < params.paragraphs.length) {
        targetParagraph++;
      }
      usedParagraphs.add(targetParagraph);

      approvedList.push({
        url: downloaded.candidate.url,
        caption: (entry.caption || '').trim(),
        afterParagraph: targetParagraph,
      });
    }

    approvedList.sort((a, b) => (a.afterParagraph || 1) - (b.afterParagraph || 1));
    return approvedList;
  } catch (err) {
    console.warn('Gemini Vision photo verification skipped due to error:', err);
    return [];
  }
}

/**
 * Full 3-stage editorial pipeline:
 * 1) Rewrites the enriched source report into a 12–16 paragraph (~1,000–1,300 word) WBN feature
 *    and extracts exact search queries for the story's key real-world entities.
 * 2) Discovers high-precision candidate photos from same-article prose figures, other newsrooms
 *    covering the exact same story (Bing News), and verified Wikipedia entity pages.
 * 3) Runs every candidate through Gemini Vision against the article & Cover Photo so ONLY
 *    genuinely relevant, non-duplicate, honestly captioned photos are placed inline (Option A).
 */
export async function rewriteStoryWithGemini(
  item: RawFeedItem,
  apiKey: string
): Promise<RewrittenDraftPayload> {
  const prompt = [
    'You are a Senior Correspondent and Investigative Editor at West Bridge News (WBN), an authoritative flagship digital newspaper covering Nigeria, West Africa, and global affairs.',
    'Write a comprehensive, deeply reported, publication-grade long-form news report based on the source reporting below.',
    '',
    'STRICT EDITORIAL REQUIREMENTS:',
    '1. LENGTH & DEPTH: Write between 12 and 16 substantial, rich journalistic paragraphs (approximately 950 to 1,300 words total). Each paragraph should be 3 to 5 full, well-crafted sentences — NEVER a short summary.',
    '2. STRUCTURE OF THE REPORT:',
    '   - Paragraphs 1–2: Authoritative breaking lead covering the core event, key figures, dates, numbers, and immediate significance.',
    '   - Paragraphs 3–6: Detailed breakdown of official statements, specific facts, chronology, and key stakeholders mentioned in the source material.',
    '   - Paragraphs 7–10: Broader regional, historical, political, sporting, or economic context explaining why this development matters.',
    '   - Paragraphs 11–13: On-the-ground implications, citizen/fan/market impact, reactions, and challenges ahead.',
    '   - Paragraphs 14–16: Forward-looking outlook, next milestones, and what readers should watch next.',
    '3. ORIGINALITY & INTEGRITY: Rewrite 100% in fresh West Bridge News prose (never copy sentences verbatim). Do NOT fabricate direct quotes or fake statistics.',
    '4. HEADLINE & SUMMARY: Title must be sharp, authoritative, title-case (no ALL CAPS). Summary must be 2 compelling editorial sentences (140–240 characters).',
    `5. CATEGORY: Pick the single best category strictly from this list: ${VALID_CATEGORIES.join(', ')}.`,
    '6. PHOTO DISCOVERY QUERIES (CRITICAL):',
    '   - "sameStoryQuery": A concise 4 to 6 word news search query for THIS EXACT breaking story (e.g., "Sone Aluko Ipswich Town Brentford" or "Atiku Abubakar ADC 2027").',
    '   - "entityQueries": An array of 3 to 4 exact Wikipedia-searchable real-world people, stadiums/venues, institutions, or cities directly named in this story (e.g., ["Sone Aluko", "Portman Road", "Brentford Community Stadium"] or ["Atiku Abubakar", "National Assembly of Nigeria", "Abuja"]). Never include generic words like "news" or "politics".',
    '',
    'Return ONLY valid JSON matching this exact schema:',
    '{"title":"string","category":"string","summary":"string","paragraphs":["string"],"sameStoryQuery":"string","entityQueries":["string"]}',
    '',
    `Source Publication: ${item.sourceName}`,
    `Suggested Category: ${item.defaultCategory}`,
    `Source Headline: ${item.title}`,
    `Source Lead: ${item.description}`,
    `Full Source Reporting:\n${(item.fullText || item.description).slice(0, 9000)}`,
  ].join('\n');

  const { data: generated, modelUsed } = await callGeminiPartsJson<GeminiArticleDraftJson>(
    [{ text: prompt }],
    apiKey,
    { temperature: 0.45, maxOutputTokens: 6144 }
  );

  const paragraphs = (generated.paragraphs || [])
    .map((p) => String(p || '').trim())
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) {
    throw new Error('Gemini produced zero paragraphs');
  }

  const cleanTitle = (generated.title || item.title).trim();
  const cleanCategory = normalizeCategory(generated.category, item.defaultCategory);
  const cleanSummary = (generated.summary || paragraphs[0]).trim().slice(0, 280);

  const initialCoverUrl = item.imageUrls[0] || '';
  const extraSourceImages = item.imageUrls.slice(1, 4);

  const photoCandidates = await gatherRelevantPhotoCandidates({
    storyTitle: item.title,
    sourceUrl: item.link,
    coverImageUrl: initialCoverUrl,
    extraSourceImages,
    sameStoryQuery: generated.sameStoryQuery || item.title,
    entityQueries: Array.isArray(generated.entityQueries) ? generated.entityQueries : [],
  });

  const verifiedInlinePhotos = await verifyAndPlaceInlinePhotosWithVision({
    title: cleanTitle,
    category: cleanCategory,
    paragraphs,
    coverImageUrl: initialCoverUrl,
    candidates: photoCandidates,
    apiKey,
  });

  // If the source page had no og:image at all, promote the first Vision-verified photo to cover
  let finalCoverImageUrl = initialCoverUrl;
  let finalInlinePhotos = verifiedInlinePhotos;
  if (!finalCoverImageUrl) {
    if (verifiedInlinePhotos.length > 0) {
      finalCoverImageUrl = verifiedInlinePhotos[0].url;
      finalInlinePhotos = verifiedInlinePhotos.slice(1);
    } else {
      finalCoverImageUrl = DEFAULT_ARTICLE_IMAGE;
    }
  }

  const bodyText = paragraphs.join('\n\n');
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

  const serializedContent = serializeArticleMedia({
    content: bodyText,
    additionalImages: finalInlinePhotos.length > 0 ? finalInlinePhotos : undefined,
  });

  return {
    title: cleanTitle,
    slug: slugifyTitle(cleanTitle),
    category: cleanCategory,
    summary: cleanSummary,
    content: serializedContent,
    imageUrl: finalCoverImageUrl,
    readTime: `${Math.max(3, Math.ceil(wordCount / 190))} min read`,
    sourceUrl: item.link,
    sourceName: item.sourceName,
    modelUsed,
    wordCount,
    inlinePhotoCount: finalInlinePhotos.length,
  };
}
