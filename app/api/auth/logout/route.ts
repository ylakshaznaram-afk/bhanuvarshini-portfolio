import { cookies } from 'next/headers';

import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { json } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  (await cookies()).set(SESSION_COOKIE, '', { ...sessionCookieOptions(0), maxAge: 0 });
  return json({ ok: true });
}
