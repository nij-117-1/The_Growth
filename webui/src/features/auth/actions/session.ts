'use server';

import { getSession, resolveLocalSession } from '@/features/identity/lib/auth-guard';
import { getTokenFromCookie, setSessionCookie } from '../lib/jwt';

/**
 * Extends the access token for the current session. Called by SessionKeeper every 10 minutes.
 * The session keeps its sid and sessionStart, so the 7-day limit still applies.
 * Returns ok: false when the session is no longer valid (the browser should sign in again).
 */
export async function refreshSession(): Promise<{ ok: boolean }> {
  const session = await getSession();
  if (!session) return { ok: false };

  // SSO identity is managed by the proxy, so there is no local token to refresh.
  if (session.authSource !== 'local') return { ok: true };

  const token = await getTokenFromCookie();
  if (!token) return { ok: false };

  const user = await resolveLocalSession(token);
  if (!user) return { ok: false };

  if (!token.sid || !token.ss) return { ok: false };
  await setSessionCookie(user, { sid: token.sid, sessionStart: token.ss });
  return { ok: true };
}
