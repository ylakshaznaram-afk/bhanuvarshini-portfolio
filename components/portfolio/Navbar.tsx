'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { Menu, X } from 'lucide-react';

import { cn } from '@/lib/utils';

const LINKS = [
  { href: '#work', label: 'Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#skills', label: 'Skills' },
  { href: '#credentials', label: 'Credentials' },
  { href: '#contact', label: 'Contact' },
];

/**
 * Deliberately quiet: name on the left, role beside it, navigation on the
 * right. No pill, no blur panel - the page scrolls under a hairline.
 */
export function Navbar({
  name,
  title,
  isAuthenticated,
}: {
  name: string;
  title: string;
  isAuthenticated: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const { scrollYProgress } = useScroll();
  const progressWidth = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-500',
        scrolled ? 'bg-[var(--paper)] shadow-[0_1px_0_0_var(--rule-soft)]' : 'bg-transparent',
      )}
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-baseline gap-6 sm:gap-16">
          <Link href="#top" className="text-[14px] font-medium tracking-tight">
            {name}
          </Link>
          <span className="hidden text-[14px] text-[var(--ink-soft)] sm:block">{title}</span>
        </div>

        <nav className="hidden items-center gap-7 md:flex">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="link-wipe text-[14px]">
              {link.label}
            </a>
          ))}
          {/* Only once signed in. A public visitor has no use for an "Admin"
              link, and advertising the CMS on a personal portfolio reads oddly
              to a recruiter. Signing in is still at /admin, which redirects. */}
          {isAuthenticated ? (
            <Link href="/admin" className="link-wipe text-[14px] text-[var(--ink-soft)]">
              Dashboard
            </Link>
          ) : null}
        </nav>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className="md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[var(--rule-soft)] bg-[var(--paper)] md:hidden"
          >
            <div className="flex flex-col px-6 py-2">
              {LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="border-b border-[var(--rule-soft)] py-3.5 text-[15px] last:border-0"
                >
                  {link.label}
                </a>
              ))}
              {isAuthenticated ? (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="border-t border-[var(--rule-soft)] py-3.5 text-[15px] text-[var(--ink-soft)]"
                >
                  Dashboard
                </Link>
              ) : null}
            </div>
          </motion.nav>
        ) : null}
      </AnimatePresence>

      <motion.div
        aria-hidden
        style={{ width: progressWidth }}
        className="h-px origin-left bg-[var(--ink)]/25"
      />
    </header>
  );
}
