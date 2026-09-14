import { handleRouteError, fail, json, parseBody } from '@/lib/api-helpers';
import { getDefaultPortfolio, getPortfolioByUsername, saveContactMessage } from '@/lib/db';
import { contactSchema } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const input = await parseBody(request, contactSchema);
    const portfolio = input.username
      ? await getPortfolioByUsername(input.username)
      : await getDefaultPortfolio();

    if (!portfolio) return fail('That portfolio could not be found.', 404);

    await saveContactMessage({
      portfolioUsername: portfolio.username,
      name: input.name,
      email: input.email,
      subject: input.subject || 'New portfolio enquiry',
      message: input.message,
    });

    return json({ ok: true }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
