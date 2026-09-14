import { handleRouteError, fail, json } from '@/lib/api-helpers';
import { getPortfolioByUsername } from '@/lib/db';
import { sortPortfolio } from '@/lib/portfolio-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await params;
    const portfolio = await getPortfolioByUsername(username);
    if (!portfolio || !portfolio.published) {
      return fail('No published portfolio found for that username.', 404);
    }
    return json({ portfolio: sortPortfolio(portfolio) });
  } catch (error) {
    return handleRouteError(error);
  }
}
