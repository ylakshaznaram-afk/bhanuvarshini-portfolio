'use client';

import * as React from 'react';
import Link from 'next/link';
import { Download, Menu, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { PrintToggle } from './PrintToggle';

/**
 * The header: name on the left, sections and the CV on the right.
 *
 * On phones the sections move into a sheet that opens below the bar. Escape
 * closes it and focus returns to the button that opened it. While it is open
 * the page behind neither scrolls nor takes focus, so Tab never lands on
 * something hidden under the sheet.
 *
 * Over the 3D control center at the top of the page the bar switches to the
 * night print, so it reads against the dark scene.
 */
export function SheetHeader({
  name,
  resumeHref,
  isAuthenticated,
  hasProjects,
  hasExperience,
  hasSkills,
  hasCredentials,
  darkOver,
}: {
  name: string;
  resumeHref: string;
  isAuthenticated: boolean;
  hasProjects: boolean;
  hasExperience: boolean;
  hasSkills: boolean;
  hasCredentials: boolean;
  /** The id of a dark section the bar should switch to the night print over. */
  darkOver?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [overDark, setOverDark] = React.useState(Boolean(darkOver));

  React.useEffect(() => {
    const section = darkOver ? document.getElementById(darkOver) : null;
    if (!section) return undefined;
    let frame = 0;
    const check = () => {
      frame = 0;
      setOverDark(section.getBoundingClientRect().bottom > 64);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [darkOver]);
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
        'fixed inset-x-0 top-0 z-50 border-b border-d-ink/15 bg-d-film transition-colors duration-300',
        overDark && 'd-night border-d-ink/10 bg-d-film/70 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-8 lg:px-12">
        <Link
          href="#top"
          className="group flex items-baseline gap-3"
          aria-label={`${name}, back to the top`}
        >
          <span className="text-[17px] font-semibold tracking-[-0.02em]">{name}</span>
          <span aria-hidden className="d-label hidden transition-colors group-hover:text-d-signal sm:inline">
            Portfolio
          </span>
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-[15px] underline-offset-[0.3em] transition-colors hover:text-d-signal hover:underline"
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
          <a href={resumeHref} download className="d-btn is-outline hidden !min-h-9 !px-3 !text-[14px] sm:inline-flex">
            <Download aria-hidden className="h-4 w-4" />
            CV
          </a>
          <PrintToggle className="hidden sm:inline-flex" />
          <button
            ref={buttonRef}
            type="button"
            className="grid h-11 w-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="sheet-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        id="sheet-menu"
        hidden={!open}
        className="h-[calc(100dvh-4rem)] overflow-y-auto border-t border-d-ink/15 bg-d-film lg:hidden"
      >
        <nav aria-label="Sections" className="px-4 pb-10 pt-4 sm:px-8">
          <ul>
            {links.map((link, index) => (
              <li key={link.href} className="border-b border-d-ink/15">
                <a
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline justify-between py-4 text-[28px] font-semibold tracking-[-0.02em]"
                >
                  {link.label}
                  <span aria-hidden className="d-label">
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
            <PrintToggle />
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
