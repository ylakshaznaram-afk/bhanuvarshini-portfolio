import 'server-only';

import { redirect } from 'next/navigation';

import { getCurrentUser } from './auth';
import { getPortfolioByUserId } from './db';
import { sortPortfolio } from './portfolio-service';
import type { Portfolio, SessionUser } from './types';

/**
 * Every admin page needs the same pair, and an unauthenticated request must
 * never render a shell, so the redirect lives here rather than in each page.
 */
export async function requireAdminContext(): Promise<{
  user: SessionUser;
  portfolio: Portfolio;
}> {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');

  const portfolio = await getPortfolioByUserId(user.id);
  if (!portfolio) redirect('/login');

  return { user, portfolio: sortPortfolio(portfolio) };
}
