'use client';

import * as React from 'react';
import Link from 'next/link';
import { Download, Menu, X } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * The header: name on the left, sections and the CV on the right.
 *
 * On phones the sections move into a sheet that opens below the bar. Escape
 * closes it and focus returns to the button that opened it. While it is open
 * the page behind neither scrolls nor takes focus, so Tab never lands on
 * something hidden under the sheet.
 *
 * The bar is the control room's glass, over the 3D scene and the page alike:
 * a cyan horizon under it, a lit CV pill, and links that light cyan.
 */
export function SheetHeader({
  name,
  resumeHref,
  isAuthenticated,
  hasProjects,
  hasExperience,
  hasSkills,
  hasCredentials,
}: {
  name: string;
  resumeHref: string;
  isAuthenticated: boolean;
  hasProjects: boolean;
  hasExperience: boolean;
  hasSkills: boolean;
  hasCredentials: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const firstLinkRef = React.useRef<HTMLAnchorElement>(null);

  // Only sections that exist get a link, so nothing in the bar is a dead end.
  const links = [
    hasProjects && { href: '#work', label: 'Work' },
    hasExperience && { href: '#experience', label: 'Experience' },
    hasSkills && { href: '#capabilities', label: 'Capabilities' },
    hasCredentials && { href: '#credentials', label: 'Credentials' },
    { href: '#contact', label: 'Contact' },
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  React.useEffect(() => {
    if (!open) return undefined;
    firstLinkRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const behind = document.querySelectorAll('#drafting-main, #drafting-main ~ footer');
    behind.forEach((node) => node.setAttribute('inert', ''));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.matchMedia('(min-width: 1024px)').matches) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previous;
      behind.forEach((node) => node.removeAttribute('inert'));
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b border-d-cyan/15',
        // Open, the header is the whole screen and the menu's ground is
        // opaque: a blur there would cost every frame and show nothing.
        open ? 'bg-d-film' : 'bg-d-film/80 backdrop-blur-md',
      )}
    >
      <div className="relative mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <Link
          href="#top"
          className="group flex items-baseline gap-3"
          aria-label={`${name}, back to the top`}
        >
          <span className="text-[17px] font-semibold tracking-[-0.02em] transition-colors group-hover:text-d-cyan">
            {name}
          </span>
          <span
            aria-hidden
            className="hidden h-1.5 w-1.5 self-center rounded-full bg-d-cyan shadow-[0_0_8px_2px_rgb(var(--d-cyan)/0.7)] sm:block"
          />
          <span aria-hidden className="d-label hidden transition-colors group-hover:text-d-cyan sm:inline">
            Portfolio
          </span>
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 text-[15px] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-d-cyan after:shadow-[0_0_8px_rgb(var(--d-cyan)/0.9)] hover:text-d-cyan hover:after:scale-x-100 motion-safe:after:transition-transform motion-safe:after:duration-300"
            >
              {link.label}
            </a>
          ))}
          {isAuthenticated ? (
            <Link href="/admin" className="d-link text-[15px] text-d-ink-2">
              Dashboard
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={resumeHref}
            download
            className="d-btn is-outline hidden !min-h-9 !px-3.5 !text-[13px] shadow-[0_0_18px_-6px_rgb(var(--d-cyan)/0.7),inset_0_0_12px_-4px_rgb(var(--d-cyan)/0.45)] sm:inline-flex"
          >
            <Download aria-hidden className="h-4 w-4" />
            CV
          </a>
          <button
            ref={buttonRef}
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-d-cyan/30 bg-d-film-2/60 transition-colors hover:border-d-cyan/70 hover:text-d-cyan aria-expanded:border-d-signal/60 aria-expanded:text-d-signal lg:hidden"
            aria-expanded={open}
            aria-controls="sheet-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-full h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.55),transparent)]"
        />
      </div>

      <div
        id="sheet-menu"
        hidden={!open}
        className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-d-cyan/15 bg-d-film bg-[radial-gradient(120%_45%_at_50%_0%,rgb(var(--d-cyan)/0.1),transparent)] lg:hidden"
      >
        <nav aria-label="Sections" className="px-4 pb-10 pt-4 sm:px-8">
          <ul>
            {links.map((link, index) => (
              <li key={link.href} className="border-b border-d-cyan/15">
                <a
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline justify-between py-4 text-[28px] font-semibold tracking-[-0.02em] transition-colors hover:text-d-cyan"
                >
                  {link.label}
                  <span aria-hidden className="d-label !text-d-cyan">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={resumeHref} download className="d-btn">
              <Download aria-hidden className="h-4 w-4" />
              Download CV
            </a>
          </div>
          {isAuthenticated ? (
            <Link href="/admin" className={cn('d-link mt-8 inline-block text-[15px] text-d-ink-2')}>
              Dashboard
            </Link>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
