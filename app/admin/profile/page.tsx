import { AdminHeader } from '@/components/admin/AdminShell';
import { ProfileForm } from '@/components/admin/ProfileForm';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  const { portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Profile"
        description="Your identity, summary and contact details as they appear on the live portfolio."
      />
      <ProfileForm profile={portfolio.profile} />
    </>
  );
}
