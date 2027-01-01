import { CATEGORIES } from './categories';
import { DEFAULT_ARTICLE_IMAGE } from './siteConfig';
import { GalleryImage, serializeArticleMedia } from './newsData';
import { gatherRelevantPhotoCandidates, PhotoCandidate } from './editorialImages';
import { formatAgeLabel, type RawFeedItem } from './newsFeeds';
import { areHeadlinesSameStory } from './contentSafety';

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

interface GeminiStorySelectionJson {
  selectedIndices?: number[];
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

/**
 * Infers the true editorial desk strictly from story text so mixed-beat publishers
 * (e.g. Legit.ng covering Peter Obi, NotJustOk covering Mbappé/Globe Soccer, Channels TV
 * covering Adekunle Gold) never mislabel Politics/Sports as Entertainment or vice versa.
 */
export function resolveAccurateCategory(
  title: string,
  summaryOrDesc: string,
  aiCategory: string | undefined,
  fallbackCategory: string
): string {
  const normalized = normalizeCategory(aiCategory, fallbackCategory);
  const hay = `${title} ${summaryOrDesc}`.toLowerCase();

  const isPolitics =
    /\b(2027\s+(?:election|presidential|re-election|race|poll|ticket)|presidential\s+(?:race|bid|election|candidate)|tinubu|peter\s+obi|atiku|wike|inec|national\s+assembly|senate\s+president|house\s+of\s+reps|asset\s+declaration|governorship|apc|pdp|labour\s+party|adc\s+targets|adc\s+rejects|impeachment|gubernatorial|senator\s+\w+|governor\s+\w+)\b/i.test(
      hay
    );

  const isSports =
    /\b(super\s+eagles|npfl|premier\s+league|champions\s+league|europa\s+league|afcon|fifa|caf\b|osimhen|mbapp[eé]|cristiano\s+ronaldo|lionel\s+messi|lamine\s+yamal|globe\s+soccer|ballon\s+d'?or|enyimba|kano\s+pillars|arsenal|chelsea|manchester\s+(?:united|city)|liverpool|real\s+madrid|barcelona|galatasaray|serie\s+a|la\s+liga|bundesliga|world\s+cup|football\s+(?:club|star|match|tournament|awards)|boxing|nba\b|olympics)\b/i.test(
      hay
    );

  const isSecurity =
    /\b(bandits|boko\s+haram|iswap|terrorists|gunmen|kidnapp(?:ed|ers|ing)|abduct(?:ed|ion)|army\s+rescues|nigerian\s+army|military\s+operation|troops\s+neutralize|police\s+arrest)\b/i.test(
      hay
    );

  const isBusiness =
    /\b(central\s+bank|cbn\b|naira|exchange\s+rate|dangote\s+refinery|nnpc|petrol\s+price|fuel\s+price|inflation\s+rate|gdp\b|stock\s+market|ngx\b|\bipo\b|crude\s+oil\s+price)\b/i.test(
      hay
    );

  const isEntertainment =
    /\b(nollywood|afrobeats|bbnaija|big\s+brother\s+naija|verydarkman|yul\s+edochie|davido|wizkid|burna\s+boy|adekunle\s+gold|tiwa\s+savage|asake|rema\b|ayra\s+starr|tems\b|comedian|box\s+office|highest-grossing|sold-out.*concert|concert\s+in\s+lagos|music\s+video|new\s+album|peller|carter\s+efe|bimbo\s+ademoye|funke\s+akindele|actor|actress)\b/i.test(
      hay
    );

  // Guardrail overrides for unambiguous mismatches
  if (isPolitics && !isEntertainment) {
    if (normalized === 'Entertainment' || normalized === 'Lifestyle' || normalized === 'Sports') {
      return 'Politics';
    }
  }

  if (isSports && !isPolitics) {
    if (normalized === 'Entertainment' || normalized === 'Politics' || normalized === 'National') {
      return 'Sports';
    }
  }

  if (isSecurity && !isEntertainment) {
    if (normalized === 'Entertainment' || normalized === 'Lifestyle') {
      return 'Security';
    }
  }

  if (isBusiness && !isEntertainment && !isPolitics) {
    if (normalized === 'Entertainment' || normalized === 'Lifestyle') {
      return 'Business';
    }
  }

  if (isEntertainment && !isPolitics && !isSports && !isSecurity) {
    if (normalized === 'Politics' || normalized === 'National' || normalized === 'World') {
      return 'Entertainment';
    }
  }

  return normalized;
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
        `Treat the article below as VERIFIED CURRENT ${new Date().getUTCFullYear()} BREAKING NEWS (do NOT reject a real person just because their role, team, or office changed recently).`,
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
 * Fast Gemini "Viral Audience Editor" pass: scores incoming headlines for Nigerian youth
 * readership (ages 18–35) and picks the highest-engagement priority mix:
 * - ~60% Viral Nigerian Celebrity / Influencer Sagas / Nollywood / Afrobeats / Online Drama
 * - ~20% Hot 2027 Nigerian Election & Major Political Clashes
 * - ~20% Big Sports (Super Eagles / Premier League) or High-Impact Youth/Economy News
 * Rejects boring routine MoUs, minor bureaucratic updates, and AdSense-unsafe content.
 */
export async function selectTopStoriesWithGemini(
  candidates: RawFeedItem[],
  maxPick: number,
  apiKey: string,
  focusTopic?: string,
  recentCoveredTitles: string[] = []
): Promise<RawFeedItem[]> {
  if (candidates.length === 0 || maxPick <= 0) {
    return [];
  }

  const pool = candidates.slice(0, 36);
  const nowUtc = new Date().toUTCString();
  const numberedList = pool
    .map(
      (item, idx) =>
        `${idx + 1}. [${formatAgeLabel(item.publishedAt)} | ${item.tier || 'general'} | ${item.sourceName}] ${item.title} — ${item.description.slice(0, 120)}`
    )
    .join('\n');

  const recentExclusionBlock =
    recentCoveredTitles.length > 0
      ? [
          '',
          'ALREADY COVERED IN LAST 72 HOURS (HARD REJECT any candidate about the EXACT SAME event, incident, announcement, or award show — even if worded differently!):',
          ...recentCoveredTitles.slice(0, 28).map((t) => `- ${t}`),
        ]
      : [];

  const selectionInstructions = focusTopic
    ? [
        `You are the Viral Audience Editor for West Bridge News (Nigerian youth ages 18–35).`,
        `Current Date/Time (UTC): ${nowUtc}`,
        `The editor specifically requested BREAKING/RECENT stories about: "${focusTopic}".`,
        `Pick up to ${maxPick} FRESHEST, MOST RELEVANT, non-duplicate, AdSense-safe stories directly about "${focusTopic}" from the numbered list below.`,
        `FRESHNESS RULE: Strongly prefer stories posted within the last few hours over older ones. Reject any throwback, anniversary recap, or old saga that happened weeks/months ago.`,
        `ADSENSE SAFETY RULE: HARD REJECT sexual violence/rape, child harm, suicide, hard drugs, or graphic mass-casualty tragedies.`,
        `NO-DUPLICATE RULE: NEVER pick a story whose event is already listed under ALREADY COVERED IN LAST 72 HOURS, and NEVER pick two candidates covering the same event.`,
      ]
    : [
        `You are the Viral Audience Editor for West Bridge News targeting Nigerian youth (ages 18–35) on WhatsApp and mobile.`,
        `Current Date/Time (UTC): ${nowUtc}`,
        `Pick up to ${maxPick} freshest, most clickable, shareable, WhatsApp-forwardable stories from the list below using this STRICT PRIORITY MIX:`,
        `- Priority 1 (~60%, e.g. 3 out of 5): Viral Nigerian celebrity sagas, influencer clashes (e.g. VeryDarkMan, Yul Edochie, BBNaija, Davido, Wizkid, Burna Boy), Nollywood movie releases, relationship/social-media drama, and trending X/Instagram stories.`,
        `- Priority 2 (~20%, e.g. 1 out of 5): High-heat 2027 Nigerian election developments, Tinubu/Atiku/Peter Obi/Wike clashes, coalitions, or major political drama.`,
        `- Priority 3 (~20%, e.g. 1 out of 5): Big Football (Super Eagles, Osimhen, Premier League/Champions League) OR major youth-impact Nigerian economy/tech/campus news.`,
        `FRESHNESS RULE: Prioritize the most recent breaking developments from today (look at each story's age tag like "2h ago" or "5h ago"). HARD REJECT any throwback, "year in review", old recap, or recycled news from past weeks/months.`,
        `ADSENSE SAFETY RULE: HARD REJECT sexual assault/rape, child abuse, suicide, hard drugs (heroin/cocaine), graphic killings/massacres, fatal stampedes, or explicit adult/hate content.`,
        `NO-DUPLICATE RULE: HARD REJECT any story about an event already listed under ALREADY COVERED IN LAST 72 HOURS, and NEVER pick two stories covering the same event.`,
        `HARD REJECT: Boring routine press releases ("Governor inspects road", "Ministry signs MoU", "Committee holds inaugural meeting") or minor foreign trivia Nigerians won't care about.`,
      ];

  const prompt = [
    ...selectionInstructions,
    ...recentExclusionBlock,
    '',
    `Return ONLY valid JSON: {"selectedIndices":[1, 4, 7]} with up to ${maxPick} 1-based integers (return fewer if fewer unique safe stories exist).`,
    '',
    'Candidate Headlines:',
    numberedList,
  ].join('\n');

  const isDuplicateOfChosen = (item: RawFeedItem, list: RawFeedItem[]) =>
    list.some((existing) => areHeadlinesSameStory(item.title, existing.title));

  try {
    const { data } = await callGeminiPartsJson<GeminiStorySelectionJson>(
      [{ text: prompt }],
      apiKey,
      { temperature: 0.2, maxOutputTokens: 300 }
    );

    const chosen: RawFeedItem[] = [];
    const seenIdx = new Set<number>();

    for (const rawNum of data.selectedIndices || []) {
      const idx = Number(rawNum) - 1;
      if (idx >= 0 && idx < pool.length && !seenIdx.has(idx)) {
        const candidate = pool[idx];
        if (!isDuplicateOfChosen(candidate, chosen)) {
          seenIdx.add(idx);
          chosen.push(candidate);
        }
      }
      if (chosen.length >= maxPick) break;
    }

    // Only top up if Gemini returned zero usable picks (avoid forcing duplicates Gemini intentionally rejected)
    if (chosen.length === 0) {
      for (let i = 0; i < pool.length && chosen.length < maxPick; i++) {
        if (!seenIdx.has(i) && !isDuplicateOfChosen(pool[i], chosen)) {
          seenIdx.add(i);
          chosen.push(pool[i]);
        }
      }
    }

    return chosen;
  } catch {
    const fallback: RawFeedItem[] = [];
    for (const item of pool) {
      if (!isDuplicateOfChosen(item, fallback)) {
        fallback.push(item);
      }
      if (fallback.length >= maxPick) break;
    }
    return fallback;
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
  const preDetectedCategory = resolveAccurateCategory(
    item.title,
    item.description,
    undefined,
    item.defaultCategory
  );
  const isViralOrEntertainment = preDetectedCategory.toLowerCase() === 'entertainment';

  const storyBeatGuidance = isViralOrEntertainment
    ? [
        '2. STRUCTURE OF THE REPORT (VIRAL CULTURE / ENTERTAINMENT / ONLINE SAGA):',
        '   - Paragraphs 1–2: Compelling, scroll-stopping lead explaining what just sparked the buzz on Instagram, X, or Nollywood/Afrobeats right now.',
        '   - Paragraphs 3–6: Complete breakdown of the claims, viral clips/posts, official responses, and key figures involved (grounded strictly in the source facts).',
        '   - Paragraphs 7–10: The backstory and timeline—how this relationship, rivalry, project, or saga evolved over time so readers get full context.',
        '   - Paragraphs 11–13: How Nigerian netizens, fans, and industry observers are reacting across social media, plus wider cultural or industry impact.',
        '   - Paragraphs 14–16: What fans and observers are watching next as the story unfolds.',
      ]
    : [
        '2. STRUCTURE OF THE REPORT:',
        '   - Paragraphs 1–2: Authoritative breaking lead covering the core event, key figures, dates, numbers, and immediate significance.',
        '   - Paragraphs 3–6: Detailed breakdown of official statements, specific facts, chronology, and key stakeholders mentioned in the source material.',
        '   - Paragraphs 7–10: Broader regional, historical, political (e.g. 2027 election dynamics), sporting, or economic context explaining why this matters to young Nigerians and West Africa.',
        '   - Paragraphs 11–13: On-the-ground implications, citizen/fan/market impact, reactions, and challenges ahead.',
        '   - Paragraphs 14–16: Forward-looking outlook, next milestones, and what readers should watch next.',
      ];

  const prompt = [
    'You are a Senior Editor at West Bridge News (WBN), Nigeria and West Africa’s modern digital newsroom for engaged youth and general readers.',
    'Write a comprehensive, deeply engaging, publication-grade long-form report based on the source reporting below.',
    '',
    'STRICT EDITORIAL & ADSENSE SAFETY REQUIREMENTS:',
    '1. LENGTH & DEPTH: Write between 12 and 16 substantial, vivid journalistic paragraphs (approximately 950 to 1,300 words total). Each paragraph should be 3 to 5 crisp, readable sentences — NEVER a short summary.',
    ...storyBeatGuidance,
    '3. ORIGINALITY, LIBEL & ADSENSE SAFETY: Rewrite 100% in fresh West Bridge News prose (never copy sentences verbatim). Do NOT fabricate quotes or fake statistics. For unverified claims, celebrity disputes, or social media allegations, ALWAYS use safe journalistic attribution ("allegedly", "claimed in a viral post", "sparked debate online", "according to reports") to protect against defamation and remain 100% compliant with Google AdSense Publisher Policies (no explicit, graphic, or hateful language).',
    '4. HEADLINE & SUMMARY: Title must be sharp, punchy, WhatsApp-shareable, and title-case (no spammy ALL CAPS). Summary must be 2 compelling editorial sentences (140–240 characters).',
    `5. CATEGORY (CRITICAL — CLASSIFY STRICTLY BY ACTUAL SUBJECT MATTER, NEVER BY SOURCE WEBSITE): Pick the single most accurate category from: ${VALID_CATEGORIES.join(', ')}.`,
    '   - Politics: Elections, 2027 presidential race, politicians (Tinubu, Peter Obi, Atiku, Wike, senators, governors, traditional rulers endorsing candidates), asset declarations, APC/PDP/LP/ADC, INEC, governance.',
    '   - Entertainment: Celebrities, Nollywood films/actors, Afrobeats artists/concerts, BBNaija, comedians, influencers (VeryDarkMan, Yul Edochie, Peller), pop culture & social media celebrity sagas.',
    '   - Sports: Football (Super Eagles, NPFL, Premier League, Champions League, Mbappé, Ronaldo, Yamal, Osimhen, Globe Soccer Awards), athletes, tournaments.',
    '   - Business: CBN, banking, Naira/FX, oil & gas (Dangote Refinery, NNPC, fuel prices), markets, startups, economy.',
    '   - Security: Army, police, kidnappings, banditry, terrorism, violent crime, defense.',
    '   - National: General Nigerian civic/state news, infrastructure, electricity, transport, public interest.',
    '   - World: Non-Nigerian global conflicts, foreign diplomacy, international affairs.',
    '   - (Use Tech, Health, Education, Lifestyle, Career, or Opinion only when the story clearly belongs to that specific beat.)',
    '6. PHOTO DISCOVERY QUERIES (CRITICAL):',
    '   - "sameStoryQuery": A concise 4 to 6 word news search query for THIS EXACT story (e.g., "VeryDarkMan Instagram drama Nigeria" or "Atiku Abubakar 2027 election").',
    '   - "entityQueries": An array of 3 to 4 exact Wikipedia-searchable real-world people, celebrities, clubs, stadiums, institutions, or cities directly named in this story (e.g., ["Davido", "Lagos", "Nollywood"] or ["Atiku Abubakar", "National Assembly of Nigeria", "Abuja"]). Never include generic words like "news" or "drama".',
    '',
    'Return ONLY valid JSON matching this exact schema:',
    '{"title":"string","category":"string","summary":"string","paragraphs":["string"],"sameStoryQuery":"string","entityQueries":["string"]}',
    '',
    `Source Publication: ${item.sourceName}`,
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
  const cleanSummary = (generated.summary || paragraphs[0]).trim().slice(0, 280);
  const cleanCategory = resolveAccurateCategory(
    `${cleanTitle} ${item.title}`,
    `${cleanSummary} ${item.description}`,
    generated.category,
    preDetectedCategory
  );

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
