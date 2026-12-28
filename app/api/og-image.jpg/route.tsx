import { NextRequest, NextResponse } from 'next/server';
import sharp, { OverlayOptions } from 'sharp';
import fs from 'fs';
import path from 'path';
import { getArticleBySlug } from '@/lib/newsData';
import { SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// WhatsApp crawlers silently drop preview cards if the image exceeds ~300KB or stalls past ~4s.
const MAX_WHATSAPP_BYTES = 280 * 1024;
const REMOTE_FETCH_TIMEOUT_MS = 4000;

function jpegResponse(buffer: Buffer): NextResponse {
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': buffer.length.toString(),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}

async function getImageBuffer(source: string): Promise<Buffer | null> {
  if (!source) return null;
  const trimmed = source.trim();

  if (trimmed.startsWith('data:image')) {
    const base64Index = trimmed.indexOf('base64,');
    if (base64Index !== -1) {
      try {
        return Buffer.from(trimmed.slice(base64Index + 7), 'base64');
      } catch (err) {
        console.error('Failed to parse base64 image data:', err);
      }
    }
    return null;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), REMOTE_FETCH_TIMEOUT_MS);
      const res = await fetch(trimmed, {
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        return Buffer.from(await res.arrayBuffer());
      }
    } catch (err) {
      console.error('Failed to fetch remote image for OG:', trimmed.slice(0, 80), err);
    }
  }

  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');
  const forceSingle = searchParams.get('single') === '1';
  const fallbackLogo = `${SITE_URL}/logo.png`;

  if (!slug) {
    return NextResponse.redirect(fallbackLogo);
  }

  const article = await getArticleBySlug(slug);
  if (!article || !article.imageUrl) {
    return NextResponse.redirect(fallbackLogo);
  }

  if (article.secondImageUrl && !forceSingle) {
    try {
      const [buf1, buf2] = await Promise.all([
        getImageBuffer(article.imageUrl),
        getImageBuffer(article.secondImageUrl),
      ]);

      if (buf1 && buf2) {
        const [leftResized, rightResized] = await Promise.all([
          sharp(buf1).resize(598, 630, { fit: 'cover', position: 'center' }).toBuffer(),
          sharp(buf2).resize(598, 630, { fit: 'cover', position: 'center' }).toBuffer(),
        ]);

        const compositeLayers: OverlayOptions[] = [
          { input: leftResized, top: 0, left: 0 },
          { input: rightResized, top: 0, left: 602 },
        ];

        const logoPath = path.join(process.cwd(), 'public', 'logo.png');
        if (fs.existsSync(logoPath)) {
          try {
            const logoBuffer = await sharp(logoPath)
              .resize(90, 90, { fit: 'inside' })
              .toBuffer();

            compositeLayers.push({
              input: logoBuffer,
              top: 630 - 90 - 24,
              left: 1200 - 90 - 24,
            });
          } catch (logoErr) {
            console.error('Failed to overlay logo on dual OG image:', logoErr);
          }
        }

        const dualJpeg = await sharp({
          create: {
            width: 1200,
            height: 630,
            channels: 4,
            background: { r: 10, g: 25, b: 47, alpha: 1 },
          },
        })
          .composite(compositeLayers)
          .jpeg({ quality: 80, progressive: true })
          .toBuffer();

        return jpegResponse(dualJpeg);
      }
    } catch (dualErr) {
      console.error('Dual image composition error:', dualErr);
    }
  }

  const singleBuf = await getImageBuffer(article.imageUrl);
  if (singleBuf) {
    try {
      const outputBuf =
        singleBuf.length > MAX_WHATSAPP_BYTES
          ? await sharp(singleBuf)
              .resize(1200, 630, { fit: 'cover', position: 'center' })
              .jpeg({ quality: 80, progressive: true })
              .toBuffer()
          : singleBuf;

      return jpegResponse(outputBuf);
    } catch (singleErr) {
      console.error('Single image optimization error:', singleErr);
      return jpegResponse(singleBuf);
    }
  }

  return NextResponse.redirect(fallbackLogo);
}
