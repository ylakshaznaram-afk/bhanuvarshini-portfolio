'use client';

import { RefreshCw, TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="glass max-w-md p-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-red-400/25 bg-red-400/10">
          <TriangleAlert className="h-6 w-6 text-red-300" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          {error.message || 'An unexpected error occurred while rendering this page.'}
        </p>
        <Button onClick={reset} className="mt-7">
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      </div>
    </main>
  );
}
