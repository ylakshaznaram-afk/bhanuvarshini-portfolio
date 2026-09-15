import type { Metadata, Viewport } from 'next';
import { redirect } from 'next/navigation';

import { AdminShell } from '@/components/admin/AdminShell';
import { getCurrentUser } from '@/lib/auth';
import { getPortfolioByUserId } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Content Studio',
  description: 'Manage your portfolio content.',
  robots: { index: false, follow: false },
};

/** The studio is dark; the root layout now defaults to the light portfolio. */
export const viewport: Viewport = {
  themeColor: '#05060a',
  colorScheme: 'dark',
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');

  const portfolio = await getPortfolioByUserId(user.id);

  return (
    <AdminShell user={user} username={portfolio?.username ?? user.username}>
      {children}
    </AdminShell>
  );
}
