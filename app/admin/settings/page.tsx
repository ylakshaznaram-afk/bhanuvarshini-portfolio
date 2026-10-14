import { AdminHeader } from '@/components/admin/AdminShell';
import { SettingsPanel } from '@/components/admin/SettingsPanel';
import { requireAdminContext } from '@/lib/admin-data';
import { resolveLayout } from '@/lib/layout';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { user, portfolio } = await requireAdminContext();
  return (
    <>
      <AdminHeader
        title="Settings"
        description="Control your public URL, page design, publishing state and account password."
      />
      <SettingsPanel
        username={portfolio.username}
        published={portfolio.published}
        layout={resolveLayout(portfolio)}
        email={user.email}
      />
    </>
  );
}
