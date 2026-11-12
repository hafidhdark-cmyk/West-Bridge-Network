import { NextRequest, NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';

// Backwards-compatible redirect for legacy /api/og-image links
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');
  const target = slug
    ? `${SITE_URL}/api/og-image.jpg?slug=${encodeURIComponent(slug)}`
    : `${SITE_URL}/logo.png`;

  return NextResponse.redirect(target, 308);
}
