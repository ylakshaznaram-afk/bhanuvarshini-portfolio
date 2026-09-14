import { revalidatePath } from 'next/cache';

import { requireUser } from '@/lib/auth';
import { fail, handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { getPortfolioByUserId } from '@/lib/db';
import { createItem } from '@/lib/portfolio-service';
import { COLLECTIONS, type CollectionName } from '@/lib/types';
import { collectionSchemas } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function assertCollection(value: string): CollectionName {
  if (!COLLECTIONS.includes(value as CollectionName)) {
    throw new CollectionError(value);
  }
  return value as CollectionName;
}

class CollectionError extends Error {
  constructor(public readonly value: string) {
    super(`Unknown collection "${value}"`);
    this.name = 'CollectionError';
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  try {
    const user = await requireUser();
    const { collection: collectionParam } = await params;
    const collection = assertCollection(collectionParam);
    const portfolio = await getPortfolioByUserId(user.id);
    const items = portfolio ? portfolio[collection] : [];
    return json({ items });
  } catch (error) {
    if (error instanceof CollectionError) return fail(error.message, 404);
    return handleRouteError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ collection: string }> },
) {
  try {
    const user = await requireUser();
    const { collection: collectionParam } = await params;
    const collection = assertCollection(collectionParam);
    const input = await parseBody(request, collectionSchemas[collection]);
    const item = await createItem(user.id, collection, input);

    const portfolio = await getPortfolioByUserId(user.id);
    revalidatePath('/');
    if (portfolio) revalidatePath(`/portfolio/${portfolio.username}`);

    return json({ item }, 201);
  } catch (error) {
    if (error instanceof CollectionError) return fail(error.message, 404);
    return handleRouteError(error);
  }
}
