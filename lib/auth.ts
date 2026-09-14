import { cookies } from 'next/headers';

import { SESSION_COOKIE } from './auth-constants';
import { signToken, verifyToken } from './crypto';
import { findUserById } from './db';
import type { SessionUser } from './types';

export { SESSION_COOKIE };
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload extends SessionUser {
  exp: number;
}

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'AUTH_SECRET must be set to a random string of at least 16 characters in production.',
    );
  }
  // Deterministic development fallback so a zero-config preview still works.
  return 'neural-portfolio-development-secret-do-not-use-in-production';
}

export async function createSession(user: SessionUser): Promise<string> {
  return signToken(
    { ...user, exp: Date.now() + SESSION_TTL_MS } satisfies SessionPayload,
    getAuthSecret(),
  );
}

export function sessionCookieOptions(maxAgeSeconds = SESSION_TTL_MS / 1000) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

/** Reads the signed cookie and confirms the user still exists in the store. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifyToken<SessionPayload>(token, getAuthSecret());
  if (!payload) return null;
  const user = await findUserById(payload.id);
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export class UnauthorizedError extends Error {
  constructor(message = 'You must be signed in to do that.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}
