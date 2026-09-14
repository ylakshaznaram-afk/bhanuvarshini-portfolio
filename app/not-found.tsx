import Link from 'next/link';
import { Home, SearchX } from 'lucide-react';

import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="glass max-w-md p-10 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.05]">
          <SearchX className="h-6 w-6 text-neural-cyan" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">Portfolio not found</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
          That username does not exist, or the portfolio is not published yet.
        </p>
        <Button asChild className="mt-7">
          <Link href="/">
            <Home className="h-4 w-4" />
            Back to the portfolio
          </Link>
        </Button>
      </div>
    </main>
  );
}
