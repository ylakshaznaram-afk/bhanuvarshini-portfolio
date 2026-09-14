import { AdminHeader } from '@/components/admin/AdminShell';
import { CertificationManager } from '@/components/admin/managers/CertificationManager';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminCertificationsPage() {
  const { portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Certifications"
        description="Each certification renders as a 3D flip card; the course list appears on the back."
      />
      <CertificationManager items={portfolio.certifications} />
    </>
  );
}
