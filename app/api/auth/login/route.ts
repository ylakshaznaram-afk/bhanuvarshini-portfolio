import { cookies } from 'next/headers';

import { SESSION_COOKIE, createSession, sessionCookieOptions } from '@/lib/auth';
import { fail, handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { verifyPassword } from '@/lib/crypto';
import { findUserByEmail } from '@/lib/db';
import { loginSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, loginSchema);
    const user = await findUserByEmail(input.email);

    // Same response for unknown email and wrong password so the endpoint
    // cannot be used to enumerate accounts.
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      return fail('Those credentials did not match our records.', 401);
    }

    const session = {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    (await cookies()).set(SESSION_COOKIE, await createSession(session), sessionCookieOptions());
    return json({ user: session });
  } catch (error) {
    return handleRouteError(error);
  }
}
