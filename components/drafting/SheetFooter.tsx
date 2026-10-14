import Link from 'next/link';

import type { Profile } from '@/lib/types';

/**
 * The end of the set: a title block closing the drawing, with the ways to get
 * in touch repeated where people look for them.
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
    <footer className="border-t border-d-ink/60">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-10 sm:px-8 md:grid-cols-12 lg:px-12">
        <div className="md:col-span-5">
          <p className="text-[22px] font-semibold tracking-[-0.02em]">{profile.name}</p>
          <p className="d-label mt-1">{profile.title}</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 md:col-span-4">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="d-link text-[15px]"
                {...(link.external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
              >
                {link.label}
              </a>
            </li>
          ))}
          {isAuthenticated ? (
            <li>
              <Link href="/admin" className="d-link text-[15px] text-d-ink-2">
                Dashboard
              </Link>
            </li>
          ) : null}
        </ul>
        <div className="d-label md:col-span-3 md:text-right">
          <p>© {year}</p>
          <a href="#top" className="d-link mt-1 inline-block">
            Back to the top
          </a>
        </div>
      </div>
    </footer>
  );
}
