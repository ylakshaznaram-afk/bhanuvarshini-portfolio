import { AdminHeader } from '@/components/admin/AdminShell';
import { EducationManager } from '@/components/admin/managers/EducationManager';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminEducationPage() {
  const { portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader title="Education" description="Degrees and academic background." />
      <EducationManager items={portfolio.education} />
    </>
  );
}
