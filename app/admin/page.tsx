import Link from 'next/link';
import {
  Award,
  Briefcase,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Mail,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

import { AdminHeader } from '@/components/admin/AdminShell';
import { StatManager } from '@/components/admin/managers/StatManager';
import { Button } from '@/components/ui/button';
import { requireAdminContext } from '@/lib/admin-data';
import { listMessagesFor } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const { user, portfolio } = await requireAdminContext();
  const messages = await listMessagesFor(portfolio.username);

  const cards = [
    {
      href: '/admin/experience',
      label: 'Experience',
      count: portfolio.experiences.length,
      icon: Briefcase,
    },
    {
      href: '/admin/projects',
      label: 'Projects',
      count: portfolio.projects.length,
      icon: FolderGit2,
    },
    {
      href: '/admin/skills',
      label: 'Skill categories',
      count: portfolio.skillCategories.length,
      icon: Sparkles,
    },
    {
      href: '/admin/certifications',
      label: 'Certifications',
      count: portfolio.certifications.length,
      icon: Award,
    },
    {
      href: '/admin/education',
      label: 'Education',
      count: portfolio.education.length,
      icon: GraduationCap,
    },
    { href: '/admin/messages', label: 'Messages', count: messages.length, icon: Mail },
  ];

  const updated = new Date(portfolio.updatedAt);

  return (
    <>
      <AdminHeader
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        description="Everything you change here publishes to your live portfolio immediately."
        action={
          <Button asChild variant="secondary">
            <Link href={`/portfolio/${portfolio.username}`} target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" />
              Back to Live Portfolio
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="glass glow-border group relative overflow-hidden p-5 transition-transform duration-300 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.05]">
                <card.icon className="h-4 w-4 text-neural-cyan" aria-hidden />
              </span>
              <span className="text-2xl font-semibold tracking-tight text-slate-100">
                {card.count}
              </span>
            </div>
            <p className="mt-4 text-[14px] font-medium text-slate-200">{card.label}</p>
            <p className="mt-1 text-[12px] text-slate-500">Manage entries</p>
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <div className="mb-5 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-neural-cyan" aria-hidden />
          <h2 className="text-[15px] font-semibold text-slate-100">Hero metrics</h2>
        </div>
        <p className="mb-5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
          These are the counters that animate under your hero section. Keep them to three or
          four — they carry the most weight when a recruiter first lands on the page.
        </p>
        <StatManager items={portfolio.stats} />
      </section>

      <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-600">
        Last updated {updated.toLocaleDateString()} at{' '}
        {updated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </p>
    </>
  );
}
