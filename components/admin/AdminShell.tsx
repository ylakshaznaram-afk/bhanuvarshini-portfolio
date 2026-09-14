'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { SessionUser } from '@/lib/types';
import { toast } from '@/lib/store/toast-store';
import { cn, initialsOf } from '@/lib/utils';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/profile', label: 'Profile', icon: User },
  { href: '/admin/experience', label: 'Experience', icon: Briefcase },
  { href: '/admin/projects', label: 'Projects', icon: FolderGit2 },
  { href: '/admin/skills', label: 'Skills', icon: Sparkles },
  { href: '/admin/education', label: 'Education', icon: GraduationCap },
  { href: '/admin/certifications', label: 'Certifications', icon: Award },
  { href: '/admin/messages', label: 'Messages', icon: Mail },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({
  user,
  username,
  children,
}: {
  user: SessionUser;
  username: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const signOut = async () => {
    setSigningOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    toast.info('Signed out');
    router.replace('/');
    router.refresh();
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {NAV.map((item) => {
        const active =
          item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              'group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-colors',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active ? (
              <motion.span
                layoutId="admin-nav-active"
                className="absolute inset-0 rounded-xl border border-neural-cyan/25 bg-neural-cyan/10"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            ) : (
              <span className="absolute inset-0 rounded-xl opacity-0 transition-opacity group-hover:bg-white/[0.05] group-hover:opacity-100" />
            )}
            <item.icon
              className={cn('relative h-4 w-4', active && 'text-neural-cyan')}
              aria-hidden
            />
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <Button asChild variant="secondary" className="w-full justify-start">
        <Link href={`/portfolio/${username}`} target="_blank" rel="noreferrer">
          <ExternalLink className="h-4 w-4" />
          Back to Live Portfolio
        </Link>
      </Button>
      <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-neural-gradient text-[12px] font-bold text-slate-950">
          {initialsOf(user.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-slate-200">{user.name}</p>
          <p className="truncate text-[11px] text-slate-500">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          aria-label="Sign out"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-red-300 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col gap-6 border-r border-white/[0.07] bg-slate-950/50 p-5 backdrop-blur-xl lg:flex">
        <Link href="/admin" className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-neural-gradient text-[13px] font-bold text-slate-950">
            {initialsOf(user.name) || 'AI'}
          </span>
          <span className="leading-tight">
            <span className="block text-[13px] font-semibold">Content Studio</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              /{username}
            </span>
          </span>
        </Link>
        {nav}
        {footer}
      </aside>

      {/* Mobile bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.07] bg-slate-950/85 px-5 py-3 backdrop-blur-xl lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-neural-gradient text-[12px] font-bold text-slate-950">
            {initialsOf(user.name) || 'AI'}
          </span>
          <span className="text-[13px] font-semibold">Content Studio</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((value) => !value)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04]"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="sticky top-[3.5rem] z-30 overflow-hidden border-b border-white/[0.07] bg-slate-950/95 backdrop-blur-xl lg:hidden"
          >
            <div className="flex flex-col gap-4 p-5">
              {nav}
              {footer}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}

export function AdminHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </header>
  );
}
