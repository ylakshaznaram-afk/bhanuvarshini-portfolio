import { NextResponse } from 'next/server';

import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Clears a session cookie that is correctly signed but no longer usable - the
 * account it names is gone, which happens when the store is re-seeded and every
 * user is issued a fresh id.
 *
 * A server component cannot delete a cookie, so `app/admin/layout.tsx` cannot
 * clear it before redirecting; without this hop it would send the browser to
 * /login, the proxy would see a valid cookie and send it straight back, and the
 * two would bounce until the browser gave up with ERR_TOO_MANY_REDIRECTS.
 *
 * GET on purpose: it is reached by redirecting a browser, not by a form post.
 * The only thing it can do to a visitor is sign them out.
 */
export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL('/login?expired=1', request.url));
  response.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions(0), maxAge: 0 });
  return response;
}
