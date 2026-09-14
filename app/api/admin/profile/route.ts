import { revalidatePath } from 'next/cache';

import { requireUser } from '@/lib/auth';
import { handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { updateProfile } from '@/lib/portfolio-service';
import { profileSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, profileSchema);
    const portfolio = await updateProfile(user.id, input);
    revalidatePath('/');
    revalidatePath(`/portfolio/${portfolio.username}`);
    return json({ profile: portfolio.profile });
  } catch (error) {
    return handleRouteError(error);
  }
}
