import { cookies } from 'next/headers';

import { SESSION_COOKIE, createSession, sessionCookieOptions } from '@/lib/auth';
import { fail, handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { createUserWithPortfolio, findUserByEmail, findUserByUsername, getDb } from '@/lib/db';
import { registerSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RESERVED = new Set(['admin', 'api', 'login', 'register', 'portfolio', 'settings', 'static']);

export async function POST(request: Request) {
  try {
    const db = await getDb();
    if (!db.settings.allowRegistration) {
      return fail('Registration is currently closed on this instance.', 403);
    }

    const input = await parseBody(request, registerSchema);
    if (RESERVED.has(input.username)) {
      return fail('That username is reserved. Please pick another.', 409);
    }
    if (await findUserByUsername(input.username)) {
      return fail('That username is already taken.', 409);
    }
    if (await findUserByEmail(input.email)) {
      return fail('An account with that email already exists.', 409);
    }

    const user = await createUserWithPortfolio(input);
    const session = {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    (await cookies()).set(SESSION_COOKIE, await createSession(session), sessionCookieOptions());
    return json({ user: session }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
