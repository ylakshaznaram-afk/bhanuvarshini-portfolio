import { requireUser } from '@/lib/auth';
import { handleRouteError, json } from '@/lib/api-helpers';
import { listMessagesFor } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await requireUser();
    const messages = await listMessagesFor(user.username);
    return json({ messages });
  } catch (error) {
    return handleRouteError(error);
  }
}
