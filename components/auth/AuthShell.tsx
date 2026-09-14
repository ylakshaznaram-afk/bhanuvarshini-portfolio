'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { NeuralScene } from '@/components/three/Scene';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <main className="noise-overlay relative grid min-h-screen place-items-center overflow-hidden px-6 py-16">
      <NeuralScene nodeCount={80} radius={5} intensity={0.7} />
      <div aria-hidden className="absolute inset-0 grid-backdrop opacity-40" />

      <div className="relative z-10 w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-[13px] text-slate-400 transition-colors hover:text-neural-cyan"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to portfolio
        </Link>

        <div className="glass-strong p-8">
          <div className="mb-7">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-neural-gradient text-slate-950">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
                <circle cx="12" cy="5" r="2.2" fill="currentColor" />
                <circle cx="5" cy="16" r="2.2" fill="currentColor" />
                <circle cx="19" cy="16" r="2.2" fill="currentColor" />
                <path
                  d="M12 7.2 6.2 14M12 7.2 17.8 14M6.6 16h10.8"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{subtitle}</p>
          </div>

          {children}

          <div className="mt-7 border-t border-white/10 pt-5 text-center text-[13px] text-muted-foreground">
            {footer}
          </div>
        </div>
      </div>
    </main>
  );
}
