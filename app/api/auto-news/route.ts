import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, isValidAdminSessionToken } from '@/lib/adminAuth';
import { enrichFeedItemFromSourcePage, fetchDiverseFeedCandidates } from '@/lib/newsFeeds';
import { rewriteStoryWithGemini, selectTopStoriesWithGemini } from '@/lib/geminiRewriter';
import { fetchExistingDraftSourceUrls, insertDraftToSupabase } from '@/lib/draftsData';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorizedRequest(request: NextRequest): boolean {
  // 1. Admin Studio browser session (for the "Fetch Fresh News Now" button)
  const adminCookie = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (isValidAdminSessionToken(adminCookie)) {
    return true;
  }

  // 2. Scheduled cron secret (GitHub Actions / external scheduler)
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return false;
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const querySecret = request.nextUrl.searchParams.get('secret')?.trim() || '';

  return bearerToken === cronSecret || querySecret === cronSecret;
}

async function runAutoNewsPipeline(request: NextRequest) {
  if (!isAuthorizedRequest(request)) {
    return NextResponse.json(
      { ok: false, error: 'Unauthorized. Sign in as Admin or supply a valid CRON_SECRET.' },
      { status: 401 }
    );
  }

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiApiKey) {
    return NextResponse.json(
      {
        ok: false,
        code: 'MISSING_GEMINI_KEY',
        error: 'GEMINI_API_KEY is not configured in environment variables yet.',
      },
      { status: 503 }
    );
  }

  const requestedMax = Number(request.nextUrl.searchParams.get('max') || 5);
  const maxDrafts = Math.max(1, Math.min(Number.isFinite(requestedMax) ? requestedMax : 5, 8));
  const focusTopic = request.nextUrl.searchParams.get('topic')?.trim() || '';

  const { feedsSucceeded, items } = await fetchDiverseFeedCandidates(focusTopic || undefined);
  if (items.length === 0) {
    return NextResponse.json({
      ok: true,
      focusTopic: focusTopic || undefined,
      feedsSucceeded,
      candidatesFound: 0,
      skippedDuplicates: 0,
      createdCount: 0,
      createdDrafts: [],
      errors: [
        focusTopic
          ? `No fresh news stories found right now for "${focusTopic}".`
          : 'No feed items could be fetched at this moment.',
      ],
    });
  }

  const candidateSlice = items.slice(0, 40);
  const { existingUrls, tableMissing, error: checkError } = await fetchExistingDraftSourceUrls(
    candidateSlice.map((item) => item.link)
  );

  if (tableMissing) {
    return NextResponse.json(
      {
        ok: false,
        code: 'MISSING_DRAFTS_TABLE',
        error: 'The `article_drafts` table has not been created in Supabase yet. Run supabase/article_drafts.sql first.',
      },
      { status: 503 }
    );
  }

  if (checkError) {
    return NextResponse.json({ ok: false, error: checkError }, { status: 500 });
  }

  const freshItems = candidateSlice.filter((item) => !existingUrls.has(item.link));
  const skippedDuplicates = candidateSlice.length - freshItems.length;

  // Smart Viral Audience Editor selects the highest-engagement youth + 2027 election priority mix
  const targets = await selectTopStoriesWithGemini(
    freshItems,
    maxDrafts,
    geminiApiKey,
    focusTopic || undefined
  );

  const results = await Promise.all(
    targets.map(async (item) => {
      try {
        // Fetch the actual source webpage first to capture the real cover photo, extra images, and full text
        const enrichedItem = await enrichFeedItemFromSourcePage(item);
        const rewritten = await rewriteStoryWithGemini(enrichedItem, geminiApiKey);
        const inserted = await insertDraftToSupabase(rewritten);

        if (inserted.success) {
          return {
            ok: true as const,
            draft: {
              id: inserted.id,
              title: rewritten.title,
              category: rewritten.category,
              sourceName: rewritten.sourceName,
              modelUsed: rewritten.modelUsed,
              wordCount: rewritten.wordCount,
              inlinePhotoCount: rewritten.inlinePhotoCount,
            },
          };
        }
        return {
          ok: false as const,
          error: `${item.sourceName}: ${inserted.error || 'DB insert failed'}`,
        };
      } catch (err: any) {
        return {
          ok: false as const,
          error: `${item.sourceName}: ${err?.message || 'Rewrite failed'}`,
        };
      }
    })
  );

  const createdDrafts = results
    .filter((r): r is Extract<typeof r, { ok: true }> => r.ok)
    .map((r) => r.draft);
  const errors = results
    .filter((r): r is Extract<typeof r, { ok: false }> => !r.ok)
    .map((r) => r.error);

  return NextResponse.json({
    ok: true,
    feedsSucceeded,
    candidatesFound: candidateSlice.length,
    skippedDuplicates,
    createdCount: createdDrafts.length,
    createdDrafts,
    errors,
  });
}

export async function GET(request: NextRequest) {
  return runAutoNewsPipeline(request);
}

export async function POST(request: NextRequest) {
  return runAutoNewsPipeline(request);
}
