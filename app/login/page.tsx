import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from '@/components/auth/LoginForm';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to manage your portfolio content.',
};

/** The sign-in screen is dark; the root layout defaults to the light portfolio. */
export const viewport: Viewport = {
  themeColor: '#05060a',
  colorScheme: 'dark',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const [db, params] = await Promise.all([getDb(), searchParams]);

  // Set by /api/auth/stale-session, which clears a session that can no longer
  // be used. Saying so beats silently presenting the form again.
  const expired = params.expired === '1';

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        expired
          ? 'Your previous session has expired. Please sign in again.'
          : 'Sign in to manage your experience, projects, skills and certifications.'
      }
      footer={
        db.settings.allowRegistration ? (
          <>
            Need an account?{' '}
            <Link href="/register" className="font-medium text-neural-cyan hover:underline">
              Create one
            </Link>
          </>
        ) : (
          <span>Registration is closed on this instance.</span>
        )
      }
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
