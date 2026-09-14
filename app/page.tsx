import { notFound } from 'next/navigation';

import { PortfolioView } from '@/components/portfolio/PortfolioView';
import { getCurrentUser } from '@/lib/auth';
import { getDefaultPortfolio } from '@/lib/db';
import { sortPortfolio } from '@/lib/portfolio-service';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [portfolio, user] = await Promise.all([getDefaultPortfolio(), getCurrentUser()]);
  if (!portfolio) notFound();

  return (
    <PortfolioView portfolio={sortPortfolio(portfolio)} isAuthenticated={Boolean(user)} />
  );
}
