import { AdminHeader } from '@/components/admin/AdminShell';
import { ProjectManager } from '@/components/admin/managers/ProjectManager';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminProjectsPage() {
  const { portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Projects & research"
        description="Cards in the projects grid. Categories become the filter chips shown above the grid."
      />
      <ProjectManager items={portfolio.projects} />
    </>
  );
}
