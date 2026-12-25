// src/features/auth/lib/jwt.ts
/**
 * JWT signing and verification using 'jose' for Edge Runtime compatibility.
 * Secret must be provided via JWT_SECRET env var.
 *
 * Two lifetimes:
 * - The token expires ACCESS_TOKEN_SECONDS after it is issued. The browser refreshes it
 *   every 10 minutes (features/auth/actions/session.ts), so an open tab stays signed in.
 * - The session ends SESSION_MAX_SECONDS after sign-in (the `ss` claim), however often it
 *   was refreshed. The cookie lives as long as the session, so the browser keeps it.
 */

import { SignJWT, jwtVerify } from 'jose';
import { randomUUID } from 'crypto';
import { cookies } from 'next/headers';
import type { JWTPayload, UserRecord } from '@/features/identity/types';

export const COOKIE_NAME = 'auth_token';
export const ACCESS_TOKEN_SECONDS = 15 * 60;
export const SESSION_MAX_SECONDS = 7 * 24 * 60 * 60;
const DEV_SECRET = 'change-this-secret-in-production';

/** Read on use, not at import, so a build without the secret still succeeds. */
export function jwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production' && (!secret || secret === DEV_SECRET || secret.startsWith('replace-with'))) {
    throw new Error('JWT_SECRET must be set to a private random value in production');
  }
  return new TextEncoder().encode(secret || DEV_SECRET);
}

/** Creates a signed JWT that expires ACCESS_TOKEN_SECONDS after issue. */
export async function createToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_SECONDS}s`)
    .sign(jwtSecret());
}

/** Verifies a JWT string and returns the payload. Throws if invalid or expired. */
export async function verifyToken(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, jwtSecret(), { algorithms: ['HS256'] });
  return payload as unknown as JWTPayload;
}

/** Retrieves and verifies the JWT from the HTTP-only cookie. Returns null if missing or invalid. */
export async function getTokenFromCookie(): Promise<JWTPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyToken(token);
  } catch {
    return null;
  }
}

/**
 * Starts a session (sign-in) or continues one (refresh, password change).
 * Pass the existing sid and sessionStart when continuing, so the session keeps its identity
 * and its 7-day limit. Only callable from a Server Action or route handler (cookies are read-only in render).
 */
export async function setSessionCookie(
  user: UserRecord,
  session?: { sid: string; sessionStart: number }
): Promise<void> {
  const token = await createToken({
    username: user.username,
    email: user.email,
    roles: user.roles,
    sv: user.sessionVersion ?? 0,
    sid: session?.sid ?? randomUUID(),
    ss: session?.sessionStart ?? Math.floor(Date.now() / 1000),
  });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_MAX_SECONDS,
    path: '/',
  });
}

/** Clears the auth cookie (logout). */
export async function clearTokenCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
