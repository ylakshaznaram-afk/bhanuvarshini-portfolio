import { AdminHeader } from '@/components/admin/AdminShell';
import { SettingsPanel } from '@/components/admin/SettingsPanel';
import { requireAdminContext } from '@/lib/admin-data';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { user, portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Settings"
        description="Control your public URL, publishing state and account password."
      />
      <SettingsPanel
        username={portfolio.username}
        published={portfolio.published}
        email={user.email}
      />
    </>
  );
}
