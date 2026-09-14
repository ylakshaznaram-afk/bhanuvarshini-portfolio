import { AdminHeader } from '@/components/admin/AdminShell';
import { ExperienceManager } from '@/components/admin/managers/ExperienceManager';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminExperiencePage() {
  const { portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Work experience"
        description="Each entry becomes a node on the interactive career timeline. Use the arrows to reorder."
      />
      <ExperienceManager items={portfolio.experiences} />
    </>
  );
}
