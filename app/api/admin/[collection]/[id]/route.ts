import { revalidatePath } from 'next/cache';

import { requireUser } from '@/lib/auth';
import { fail, handleRouteError, json, parseBody } from '@/lib/api-helpers';
import { getPortfolioByUserId } from '@/lib/db';
import { deleteItem, updateItem } from '@/lib/portfolio-service';
import { COLLECTIONS, type CollectionName } from '@/lib/types';
import { collectionSchemas } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function assertCollection(value: string): CollectionName | null {
  return COLLECTIONS.includes(value as CollectionName) ? (value as CollectionName) : null;
}

async function revalidateFor(userId: string) {
  const portfolio = await getPortfolioByUserId(userId);
  revalidatePath('/');
  if (portfolio) revalidatePath(`/portfolio/${portfolio.username}`);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  try {
    const user = await requireUser();
    const { collection: collectionParam, id } = await params;
    const collection = assertCollection(collectionParam);
    if (!collection) return fail(`Unknown collection "${collectionParam}"`, 404);

    const input = await parseBody(request, collectionSchemas[collection]);
    const item = await updateItem(user.id, collection, id, input);
    await revalidateFor(user.id);
    return json({ item });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ collection: string; id: string }> },
) {
  try {
    const user = await requireUser();
    const { collection: collectionParam, id } = await params;
    const collection = assertCollection(collectionParam);
    if (!collection) return fail(`Unknown collection "${collectionParam}"`, 404);

    const removed = await deleteItem(user.id, collection, id);
    await revalidateFor(user.id);
    return json(removed);
  } catch (error) {
    return handleRouteError(error);
  }
}
