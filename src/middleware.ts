import { NextRequest, NextResponse } from 'next/server';

const PARTNER_SUBDOMAIN_PREFIXES = ['order.', 'studio.', 'partner.'] as const;

function isPartnerSubdomain(hostname: string): boolean {
  const cleanHost = hostname.trim().toLowerCase().replace(/:\d+$/, '');
  if (!cleanHost) return false;

  const configured = (process.env.NEXT_PUBLIC_PARTNER_ORDER_HOST || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');

  if (configured && cleanHost === configured) {
    return true;
  }

  return PARTNER_SUBDOMAIN_PREFIXES.some((prefix) => cleanHost.startsWith(prefix));
}

function isStaticOrInternalPath(pathname: string): boolean {
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/fonts/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/templates/')
  ) {
    return true;
  }
  return /\.(?:png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf|css|js|mp3|m4a|wav|ogg|webm|json|txt|xml)$/i.test(
    pathname
  );
}

export function middleware(req: NextRequest) {
  const hostHeader = req.headers.get('host') || req.nextUrl.hostname || '';
  if (!isPartnerSubdomain(hostHeader)) {
    return NextResponse.next();
  }

  const { pathname, searchParams } = req.nextUrl;

  if (isStaticOrInternalPath(pathname)) {
    return NextResponse.next();
  }

  // Root of order.* renders the brand-neutral, zero-pricing order code portal (/p)
  if (pathname === '/') {
    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = '/p';
    return NextResponse.rewrite(rewriteUrl);
  }

  // Allowed white-label customer & recipient routes on order.*
  if (
    pathname === '/p' ||
    pathname.startsWith('/p/') ||
    pathname.startsWith('/s/') ||
    pathname.startsWith('/demo/')
  ) {
    return NextResponse.next();
  }

  // Allow editor ONLY when accessed through a valid partnerToken query parameter
  if (pathname.startsWith('/customize/')) {
    const token = (searchParams.get('partnerToken') || '').trim();
    if (token.length > 0) {
      return NextResponse.next();
    }
  }

  // Block all retail/pricing/account/admin pages (/catalog, /payment, /dashboard, /auth, etc.)
  const redirectUrl = req.nextUrl.clone();
  redirectUrl.pathname = '/';
  redirectUrl.search = '';
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
