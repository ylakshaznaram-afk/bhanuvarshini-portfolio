import { AdminHeader } from '@/components/admin/AdminShell';
import { SkillsManager } from '@/components/admin/managers/SkillsManager';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminSkillsPage() {
  const { portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Skills"
        description="Categories power the skills matrix, and the first four skills of each category orbit the 3D constellation."
      />
      <SkillsManager items={portfolio.skillCategories} />
    </>
  );
}
