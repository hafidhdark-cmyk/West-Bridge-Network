/**
 * Shared Google AdSense Publisher Policy safety filter & 72-hour story-level
 * topic deduplication utilities for the West Bridge News automated pipeline.
 */

const ADSENSE_RISK_RULES: Array<{ reason: string; pattern: RegExp }> = [
  {
    reason: 'sexual violence / explicit content',
    pattern:
      /\b(rape|raped|raping|rapist|sexual\s+(?:assault|offence|offense|abuse|harassment|violence)|defile(?:d|ment)?|molest(?:ed|ation)?|pedophil|paedophil|child\s+(?:abuse|molest|traffick)|incest|sex\s+tape|pornograph|nude\s+(?:video|photo|leak))\b/i,
  },
  {
    reason: 'suicide / self-harm',
    pattern:
      /\b(commit(?:ted|s)?\s+suicide|took\s+(?:his|her|their)\s+own\s+life|self-harm|hang(?:ed|s)\s+(?:himself|herself)|jumps?\s+into\s+lagoon)\b/i,
  },
  {
    reason: 'illicit hard drugs',
    pattern:
      /\b(heroin|cocaine|methamphetamine|fentanyl|crystal\s+meth|hard\s+drugs?|drug\s+(?:baron|cartel|traffick(?:ing|er)))\b/i,
  },
  {
    reason: 'graphic violence / fatal tragedy',
    pattern:
      /\b(massacre|slaughter(?:ed|ing)?|behead(?:ed|ing)?|dismember(?:ed)?|bloodbath|ritual\s+kill(?:ing|er)|lynch(?:ed|ing)?|burnt?\s+alive|gunmen\s+kill|bandits\s+kill|soldiers?\s+killed|troops?\s+killed|villagers?\s+killed|people\s+killed|fatal\s+(?:concert|stampede|tragedy|crash)|deadly\s+(?:concert|attack|ambush|shooting|stampede)|death\s+threats?|murder\s+(?:suspect|trial|charge)|shot\s+dead|stabbed\s+to\s+death|strangled\s+to\s+death|\d+\s+(?:[a-z]+\s+){0,2}(?:killed|dead|slain))\b/i,
  },
];

/**
 * Returns a short policy-risk reason if a headline/lead touches Google Publisher Policy
 * restricted topics (sexual assault, child harm, suicide, hard drugs, graphic killings),
 * or `null` when AdSense-safe.
 */
export function getAdSensePolicyRiskReason(title: string, description = ''): string | null {
  const titleText = (title || '').trim();
  const combined = `${titleText} ${(description || '').slice(0, 260)}`;

  // Check severe sexual/child/suicide/drug rules against title + lead
  for (const rule of ADSENSE_RISK_RULES.slice(0, 3)) {
    if (rule.pattern.test(combined)) {
      return rule.reason;
    }
  }

  // Check graphic violence / mass-casualty rule primarily on headline + short lead
  const violenceRule = ADSENSE_RISK_RULES[3];
  if (violenceRule.pattern.test(titleText) || violenceRule.pattern.test(combined)) {
    return violenceRule.reason;
  }

  return null;
}

export function isAdSenseSafeStory(title: string, description = ''): boolean {
  return getAdSensePolicyRiskReason(title, description) === null;
}

const TOPIC_STOP_WORDS = new Set([
  'a', 'about', 'after', 'again', 'against', 'ahead', 'all', 'amid', 'amidst', 'an', 'and',
  'are', 'as', 'at', 'back', 'be', 'been', 'before', 'being', 'between', 'breaking', 'but',
  'by', 'calls', 'can', 'claims', 'could', 'day', 'days', 'declare', 'declares', 'during',
  'exclusive', 'federal', 'following', 'for', 'from', 'full', 'general', 'gets', 'government',
  'has', 'have', 'here', 'his', 'her', 'how', 'in', 'into', 'is', 'it', 'its', 'just',
  'lagos', 'abuja', 'last', 'latest', 'list', 'makes', 'minister', 'more', 'most', 'near',
  'new', 'news', 'next', 'nigeria', 'nigerian', 'nigerians', 'not', 'now', 'of', 'off', 'on',
  'one', 'only', 'or', 'out', 'over', 'police', 'president', 'react', 'reacts', 'report',
  'reportedly', 'reports', 'reveal', 'reveals', 'said', 'says', 'set', 'sets', 'she',
  'should', 'spark', 'sparks', 'state', 'still', 'story', 'take', 'takes', 'that', 'the',
  'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to',
  'today', 'top', 'two', 'under', 'update', 'updates', 'video', 'was', 'watch', 'were',
  'west', 'what', 'when', 'where', 'which', 'while', 'who', 'why', 'will', 'with', 'world',
  'africa', 'african', 'year', 'years', '2025', '2026', '2027',
]);

function lightStem(word: string): string {
  if (word.length <= 4) return word;
  if (word.endsWith('ies') && word.length > 5) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ing') && word.length > 6) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 5) return word.slice(0, -2);
  if (word.endsWith('es') && word.length > 5) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 4) return word.slice(0, -1);
  return word;
}

export function extractDistinctiveTopicTokens(title: string): Set<string> {
  const normalized = (title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');

  const tokens = new Set<string>();
  for (const raw of normalized.split(/\s+/)) {
    if (!raw || raw.length < 2) continue;
    if (TOPIC_STOP_WORDS.has(raw)) continue;
    // Keep meaningful 2+ digit numbers (e.g. "33", "12") or 3+ letter words
    if (/^\d+$/.test(raw) && raw.length < 2) continue;
    if (!/^\d+$/.test(raw) && raw.length < 3) continue;
    const stemmed = lightStem(raw);
    if (!TOPIC_STOP_WORDS.has(stemmed)) {
      tokens.add(stemmed);
    }
  }
  return tokens;
}

/**
 * Determines whether two headlines cover the exact same news event (even when
 * written by different blogs with different phrasing).
 */
export function areHeadlinesSameStory(titleA: string, titleB: string): boolean {
  const normA = (titleA || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const normB = (titleB || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  const setA = extractDistinctiveTopicTokens(titleA);
  const setB = extractDistinctiveTopicTokens(titleB);
  const minSize = Math.min(setA.size, setB.size);
  if (minSize === 0) return false;

  let overlap = 0;
  setA.forEach((tok) => {
    if (setB.has(tok)) overlap++;
  });

  if (overlap >= 5) return true;

  const unionSize = setA.size + setB.size - overlap;
  const overlapRatio = overlap / minSize;
  const jaccard = unionSize > 0 ? overlap / unionSize : 0;

  if (overlap >= 4 && (overlapRatio >= 0.48 || jaccard >= 0.28)) {
    return true;
  }

  if (overlap >= 3 && (overlapRatio >= 0.55 || jaccard >= 0.38)) {
    return true;
  }

  return false;
}

/**
 * Finds the first matching already-covered title in `existingTitles`, or `null` if unique.
 */
export function findMatchingCoveredHeadline(
  candidateTitle: string,
  existingTitles: string[]
): string | null {
  for (const existing of existingTitles) {
    if (areHeadlinesSameStory(candidateTitle, existing)) {
      return existing;
    }
  }
  return null;
}
