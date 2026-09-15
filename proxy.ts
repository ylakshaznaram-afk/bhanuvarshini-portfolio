import { NextResponse, type NextRequest } from 'next/server';

import { SESSION_COOKIE } from '@/lib/auth-constants';
import { getAuthSecret } from '@/lib/auth-secret';
import { verifyToken } from '@/lib/crypto';

/**
 * Gates /admin and bounces signed-in visitors away from /login.
 *
 * This used to test only whether the cookie existed, which deadlocked anyone
 * holding a cookie that no longer verified: /admin rejected it and redirected
 * to /login, /login saw a cookie and redirected back to /admin, forever, with
 * no way to reach the sign-in form and fix it. The signature check is Web
 * Crypto, so it runs here on the Edge exactly as it does in `lib/auth.ts`, and
 * a cookie that fails it is deleted rather than left to loop again.
 *
 * A cookie can also verify and still be useless - a signed session for an
 * account that no longer exists, which only a database lookup can detect. That
 * case is handled in `app/admin/layout.tsx`, which sends it to
 * /api/auth/stale-session to be cleared.
 */
async function isSignedIn(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    return (await verifyToken(token, getAuthSecret())) !== null;
  } catch {
    // A missing or malformed secret must not take the whole site down.
    return false;
  }
}

export default async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const hasCookie = Boolean(token);
  const signedIn = await isSignedIn(token);
  const { pathname, search } = request.nextUrl;
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (pathname.startsWith('/admin') && !signedIn) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    const response = NextResponse.redirect(url);
    if (hasCookie) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if (isAuthPage && signedIn) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // Reached the sign-in form carrying a cookie that no longer verifies: drop it
  // so the browser stops presenting it on every subsequent request.
  if (isAuthPage && hasCookie) {
    const response = NextResponse.next();
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/login', '/register'],
};
