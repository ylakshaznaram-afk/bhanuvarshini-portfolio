import 'server-only';

import { NextResponse } from 'next/server';
import { ZodError, type ZodSchema } from 'zod';

import { UnauthorizedError } from './auth';
import { ConflictError, NotFoundError } from './portfolio-service';

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

/** Maps thrown domain errors onto the right HTTP status once, in one place. */
export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return fail('Some fields need attention.', 422, error.flatten().fieldErrors);
  }
  if (error instanceof UnauthorizedError) {
    return fail(error.message, 401);
  }
  if (error instanceof NotFoundError) {
    return fail(error.message, 404);
  }
  if (error instanceof ConflictError) {
    return fail(error.message, 409);
  }
  console.error('[api] unhandled error', error);
  return fail('Something went wrong on our side. Please try again.', 500);
}

export async function parseBody<T>(request: Request, schema: ZodSchema<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ZodError([
      { code: 'custom', path: [], message: 'Request body must be valid JSON.' },
    ]);
  }
  return schema.parse(raw);
}
