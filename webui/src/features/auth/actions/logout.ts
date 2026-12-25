'use server';

import { clearTokenCookie, getTokenFromCookie } from '../lib/jwt';
import { clearAuthMode } from '../lib/mode';
import { findUserByUsername, updateUser } from '../lib/user-store';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

/**
 * Records the current session id as revoked, so the token stops working even if the cookie
 * is replayed elsewhere. Never throws: a store error must not block sign-out.
 */
async function revokeCurrentSession(): Promise<void> {
  try {
    const token = await getTokenFromCookie();
    if (!token?.sid) return;
    const user = await findUserByUsername(token.username);
    if (!user) return;
    await updateUser(token.username, {
      revokedSessions: [...(user.revokedSessions ?? []), token.sid].slice(-100),
    });
  } catch (error) {
    console.error('[AUTH] Could not revoke session:', error);
  }
}

/** Revokes this session, clears the session and mode cookies, drops cached pages, then shows the sign-in page. */
export async function logoutUser(): Promise<never> {
  await revokeCurrentSession();
  await clearTokenCookie();
  await clearAuthMode();
  revalidatePath('/', 'layout');
  redirect('/login?reason=signed-out');
}
