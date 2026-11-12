import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ADMIN_COOKIE_NAME, isValidAdminSessionToken } from './lib/adminAuth';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const hostname = request.headers.get('host') || '';

  // Keep API routes (auth, og-image) independent of subdomain rewrites
  if (url.pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  const isAdminSubdomain = hostname.startsWith('admin.');
  if (isAdminSubdomain) {
    if (url.pathname === '/' || url.pathname === '') {
      url.pathname = '/admin';
    } else if (url.pathname === '/login') {
      url.pathname = '/admin/login';
    } else if (!url.pathname.startsWith('/admin')) {
      url.pathname = `/admin${url.pathname}`;
    }
  }

  // Only gate /admin routes so public articles, sitemaps, and RSS remain unrestricted for AdSense crawlers
  if (url.pathname.startsWith('/admin')) {
    const sessionToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const isAuthenticated = isValidAdminSessionToken(sessionToken);

    if (url.pathname === '/admin/login') {
      if (isAuthenticated) {
        url.pathname = '/admin';
        return NextResponse.redirect(url);
      }
      return isAdminSubdomain ? NextResponse.rewrite(url) : NextResponse.next();
    }

    if (!isAuthenticated) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('returnUrl', url.pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return isAdminSubdomain ? NextResponse.rewrite(url) : NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
