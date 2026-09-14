'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

import type { Profile } from '@/lib/types';

const LINES = ['Let us build', 'intelligent', 'systems'];

/** Oversized sign-off, then a single hairline footer row. */
export function ClosingStatement({ profile }: { profile: Profile }) {
  const links = [
    profile.email && { label: profile.email, href: `mailto:${profile.email}` },
    profile.linkedin && { label: 'LinkedIn', href: profile.linkedin },
    profile.github && { label: 'GitHub', href: profile.github },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <footer className="mt-24 sm:mt-32">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <h2 className="display text-center text-[clamp(2.25rem,9.5vw,8.5rem)]">
          {LINES.map((line, index) => (
            <motion.span
              key={line}
              initial={{ opacity: 0, y: '34%' }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.9, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              {line}
            </motion.span>
          ))}
        </h2>
      </div>

      <div className="mx-auto mt-20 max-w-[1600px] px-6 pb-10 sm:px-10">
        <div className="rule flex flex-col gap-4 pt-6 text-[13px] text-[var(--ink-soft)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {profile.name}
          </p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                rel="noreferrer noopener"
                className="link-wipe"
              >
                {link.label}
              </a>
            ))}
            <Link href="/admin" className="link-wipe">
              Admin
            </Link>
          </div>

          <p>Built with Next.js, Three.js &amp; Framer Motion</p>
        </div>
      </div>
    </footer>
  );
}
