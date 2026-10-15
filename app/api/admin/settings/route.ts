import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { SESSION_COOKIE, createSession, requireUser, sessionCookieOptions } from '@/lib/auth';
import { handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { updateSettings } from '@/lib/portfolio-service';
import { settingsSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, settingsSchema);
    const previousUsername = user.username;
    const portfolio = await updateSettings(user.id, input);

    // The username lives in the session cookie, so re-issue it on change.
    if (previousUsername !== portfolio.username) {
      const session = { ...user, username: portfolio.username };
      (await cookies()).set(SESSION_COOKIE, await createSession(session), sessionCookieOptions());
      revalidatePath(`/portfolio/${previousUsername}`);
    }
    revalidatePath('/');
    revalidatePath(`/portfolio/${portfolio.username}`);

    return json({
      username: portfolio.username,
      published: portfolio.published,
      layout: portfolio.layout,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
