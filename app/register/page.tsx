import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AuthShell } from '@/components/auth/AuthShell';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create your own portfolio workspace.',
};

/** The registration screen is dark; the root layout defaults to the light portfolio. */
export const viewport: Viewport = {
  themeColor: '#05060a',
  colorScheme: 'dark',
};

export default async function RegisterPage() {
  const db = await getDb();
  if (!db.settings.allowRegistration) redirect('/login');

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Get your own live portfolio at /portfolio/your-name, managed from the same dashboard."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-neural-cyan hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
