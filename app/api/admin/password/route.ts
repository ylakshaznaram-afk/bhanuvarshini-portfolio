import { requireUser } from '@/lib/auth';
import { fail, handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { mutateDb } from '@/lib/db';
import { passwordChangeSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    const input = await parseBody(request, passwordChangeSchema);

    const nextHash = await hashPassword(input.newPassword);
    const ok = await mutateDb(async (db) => {
      const record = db.users.find((entry) => entry.id === user.id);
      if (!record) return false;
      if (!(await verifyPassword(input.currentPassword, record.passwordHash))) return false;
      record.passwordHash = nextHash;
      return true;
    });

    if (!ok) return fail('Your current password is incorrect.', 400);
    return json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
