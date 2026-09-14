import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PortfolioView } from '@/components/portfolio/PortfolioView';
import { getCurrentUser } from '@/lib/auth';
import { getPortfolioByUsername } from '@/lib/db';
import { sortPortfolio } from '@/lib/portfolio-service';

// Rendered per request so CMS edits appear the moment they are saved.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface PageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const portfolio = await getPortfolioByUsername(username);
  if (!portfolio) return { title: 'Portfolio not found' };
  return {
    title: { absolute: `${portfolio.profile.name} — ${portfolio.profile.title}` },
    description: portfolio.profile.summary,
  };
}

export default async function PortfolioPage({ params }: PageProps) {
  const { username } = await params;
  const [portfolio, user] = await Promise.all([
    getPortfolioByUsername(username),
    getCurrentUser(),
  ]);

  // Unpublished portfolios stay visible to their own owner for previewing.
  if (!portfolio || (!portfolio.published && user?.id !== portfolio?.userId)) {
    notFound();
  }

  return (
    <PortfolioView portfolio={sortPortfolio(portfolio)} isAuthenticated={Boolean(user)} />
  );
}
