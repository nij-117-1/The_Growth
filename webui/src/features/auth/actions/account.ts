/** Self-service actions for the signed-in password account. */

'use server';

import { validateIdentity } from '@/features/identity/lib/auth-guard';
import { findUserByUsername, updateUser } from '../lib/user-store';
import { hashPassword, verifyPassword } from '../lib/password';
import { getTokenFromCookie, setSessionCookie } from '../lib/jwt';
import { passwordError } from '../lib/policy';
import { limiters, loginKey } from '../lib/throttle';
import { recordAudit } from '../lib/audit';
import type { UserRecord } from '@/features/identity/types';

export type AccountResult = { success: true } | { success: false; error: string; field?: 'current' | 'next' };

async function currentUser(): Promise<UserRecord | null> {
  const identity = await validateIdentity();
  if (identity.authSource !== 'local') return null;
  return (await findUserByUsername(identity.username)) ?? null;
}

/** Re-issues this browser's token after the session version moved, so only other sessions end. */
async function keepThisSession(user: UserRecord) {
  const token = await getTokenFromCookie();
  if (token?.sid && token.ss) {
    await setSessionCookie(user, { sid: token.sid, sessionStart: token.ss });
    return;
  }
  await setSessionCookie(user);
}

export async function changeOwnPassword(current: string, next: string): Promise<AccountResult> {
  const user = await currentUser();
  if (!user) return { success: false, error: 'Your password is managed outside this app.' };

  const key = loginKey(user.username);
  if (limiters.login.retryAfter(key)) return { success: false, error: 'Too many attempts. Try again in 15 minutes.' };
  limiters.login.hit(key);
  if (!(await verifyPassword(current, user.passwordHash))) {
    return { success: false, field: 'current', error: 'Current password is wrong.' };
  }
  limiters.login.reset(key);

  const invalid = passwordError(next) ?? (next === current ? 'Choose a password you are not already using.' : null);
  if (invalid) return { success: false, field: 'next', error: invalid };

  const updated = await updateUser(user.username, {
    passwordHash: await hashPassword(next),
    mustChangePassword: false,
    sessionVersion: (user.sessionVersion ?? 0) + 1,
  });
  await keepThisSession(updated);
  await recordAudit({ actor: user.username, action: 'Changed own password', target: user.username });
  return { success: true };
}

export async function signOutOtherSessions(): Promise<AccountResult> {
  const user = await currentUser();
  if (!user) return { success: false, error: 'Sessions are managed by your identity provider.' };
  const updated = await updateUser(user.username, { sessionVersion: (user.sessionVersion ?? 0) + 1 });
  await keepThisSession(updated);
  await recordAudit({ actor: user.username, action: 'Signed out other devices', target: user.username });
  return { success: true };
}
