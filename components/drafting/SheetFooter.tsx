import Link from 'next/link';
import { ArrowUp } from 'lucide-react';

import type { Profile } from '@/lib/types';

/**
 * The end of the set: a title block closing the drawing, with the ways to get
 * in touch repeated where people look for them.
 *
 * Set as the control center's HUD footer: a cyan rule brightest at its
 * middle, mono capitals, and the way back up as one of the scene's pills.
 */
export function SheetFooter({
  profile,
  isAuthenticated,
}: {
  profile: Profile;
  isAuthenticated: boolean;
}) {
  const year = new Date().getFullYear();
  const links = [
    profile.email && { label: profile.email, href: `mailto:${profile.email}`, external: false },
    profile.linkedin && { label: 'LinkedIn', href: profile.linkedin, external: true },
    profile.github && { label: 'GitHub', href: profile.github, external: true },
    profile.website && { label: 'Website', href: profile.website, external: true },
  ].filter(Boolean) as Array<{ label: string; href: string; external: boolean }>;

  return (
    <footer className="relative">
      <div
        aria-hidden
        className="h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.55)_25%,rgb(var(--d-cyan)/0.55)_75%,transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(45%_100%_at_50%_0%,rgb(var(--d-cyan)/0.07),transparent)]"
      />
      <div className="relative mx-auto grid max-w-[1440px] gap-8 px-4 py-10 sm:px-8 md:grid-cols-12 md:items-start lg:px-12 lg:py-12">
        <div className="md:col-span-5">
          <p className="d-glow text-[22px] font-semibold tracking-[-0.02em]">{profile.name}</p>
          <p className="d-kicker mt-2">{profile.title}</p>
        </div>
        <ul className="d-tech flex flex-wrap gap-x-6 gap-y-3 text-[12px] uppercase tracking-[0.14em] md:col-span-4 md:pt-1">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                // An address reads as itself, never in capitals.
                className={link.external ? 'd-link' : 'd-link normal-case tracking-[0.02em]'}
                {...(link.external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
              >
                {link.label}
              </a>
            </li>
          ))}
          {isAuthenticated ? (
            <li>
              <Link href="/admin" className="d-link text-d-ink-2">
                Dashboard
              </Link>
            </li>
          ) : null}
        </ul>
        <div className="flex flex-col items-start gap-3 md:col-span-3 md:items-end">
          <a href="#top" className="d-btn is-outline !min-h-10 !px-4 !text-[11px]">
            <ArrowUp aria-hidden className="h-3.5 w-3.5" />
            Back to the top
          </a>
          <p className="d-label">© {year}</p>
        </div>
      </div>
    </footer>
  );
}
