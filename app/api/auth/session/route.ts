import { getCurrentUser } from '@/lib/auth';
import { json } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  return json({ user });
}
