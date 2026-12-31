'use server';

import bcrypt from 'bcrypt';
import { findUserByUsername, updateUser } from '../lib/user-store';
import { verifyPassword } from '../lib/password';
import { setSessionCookie } from '../lib/jwt';
import { limiters, loginKey } from '../lib/throttle';
import { recordAudit } from '../lib/audit';
import { clientIp } from '../lib/client-ip';
import { ensureBootstrapAdmin } from '../lib/bootstrap-admin';

export type LoginResult =
  | { success: true }
  | { success: false; error: string; retryAfter?: number; attemptsLeft?: number };

// Compared against when the username does not exist, so both cases take the same time.
let dummyHash: Promise<string> | null = null;
const unknownUserHash = () => (dummyHash ??= bcrypt.hash('no-such-account', Number(process.env.BCRYPT_ROUNDS) || 12));

export async function loginUser(formData: FormData): Promise<LoginResult> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!username || !password) return { success: false, error: 'Enter your username and password.' };

  const key = loginKey(username);
  // Per-IP limit only when the address is trusted (TRUST_PROXY=true); otherwise it is skipped.
  const ip = await clientIp();
  const ipKey = ip ? `ip:${ip}` : null;

  const blocked = limiters.login.retryAfter(key);
  if (blocked) return { success: false, error: 'Too many failed attempts.', retryAfter: blocked };
  const blockedIp = ipKey ? limiters.loginIp.retryAfter(ipKey) : 0;
  if (blockedIp) return { success: false, error: 'Too many failed attempts.', retryAfter: blockedIp };
  // Counted before the slow hash check, so parallel guesses cannot slip past the limit.
  const attemptsLeft = limiters.login.hit(key);
  if (ipKey) limiters.loginIp.hit(ipKey);

  try {
    // No accounts yet (for example users.json is missing): create the first admin from the environment.
    await ensureBootstrapAdmin();
    const user = await findUserByUsername(username);
    const valid = await verifyPassword(password, user?.passwordHash ?? (await unknownUserHash()));

    if (!user || !valid) {
      if (user) await recordAudit({ actor: 'system', action: 'Failed sign-in', target: user.username });
      if (attemptsLeft === 0) {
        if (user) await recordAudit({ actor: 'system', action: 'Sign-in locked for 15 minutes', target: user.username });
        return { success: false, error: 'Too many failed attempts.', retryAfter: limiters.login.retryAfter(key) };
      }
      // Same message whether or not the account exists.
      return { success: false, error: 'Wrong username or password.', attemptsLeft };
    }

    limiters.login.reset(key);

    // Account state is only revealed to someone who knows the password.
    if (!user.active) {
      return {
        success: false,
        error: user.pendingApproval
          ? 'Your account is waiting for an admin to activate it.'
          : 'This account is deactivated. Ask an admin to reactivate it.',
      };
    }

    await updateUser(user.username, { failedLoginAttempts: 0, lastLoginAt: new Date().toISOString() });
    await setSessionCookie(user);
    return { success: true };
  } catch (error) {
    console.error('[AUTH] Sign-in failed:', error);
    return { success: false, error: 'Sign-in is unavailable right now. Try again in a moment.' };
  }
}
