/**
 * Server Actions for self-registration.
 * New accounts get the role "user" and stay inactive until an admin approves them.
 */

'use server';

import { addUser, getUsers } from '../lib/user-store';
import { verifyCaptcha } from '../lib/captcha';
import { hashPassword } from '../lib/password';
import { emailError, passwordError, usernameError } from '../lib/policy';
import { limiters } from '../lib/throttle';
import { clientIp } from '../lib/client-ip';
import { recordAudit } from '../lib/audit';

export type RegisterResult =
  | { success: true }
  | { success: false; error: string; field?: 'username' | 'email' | 'password' | 'captcha' };

async function isTaken(username: string): Promise<boolean> {
  const wanted = username.toLowerCase();
  return (await getUsers()).some((u) => u.username.toLowerCase() === wanted);
}

export async function checkUsernameAvailable(username: string): Promise<{ available: boolean | null }> {
  if (usernameError(username)) return { available: false };
  // Without a trusted proxy the IP is unknown, so no rate limit applies here.
  // This check only reveals availability, so that is acceptable.
  const ip = await clientIp();
  if (ip !== null) {
    const key = `ip:${ip}`;
    if (limiters.usernameCheck.retryAfter(key)) return { available: null };
    limiters.usernameCheck.hit(key);
  }
  return { available: !(await isTaken(username)) };
}

export async function registerUser(formData: FormData): Promise<RegisterResult> {
  const username = String(formData.get('username') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const captcha = String(formData.get('captcha') ?? '');

  if (usernameError(username)) return { success: false, field: 'username', error: usernameError(username)! };
  if (emailError(email)) return { success: false, field: 'email', error: emailError(email)! };
  if (passwordError(password)) return { success: false, field: 'password', error: passwordError(password)! };

  // Per-IP limit when the client address is known. Without a trusted proxy the
  // limit is skipped and the captcha is the guard against bulk sign-ups.
  const ip = await clientIp();
  const registerKey = ip !== null ? `ip:${ip}` : null;

  if (registerKey !== null && limiters.register.retryAfter(registerKey)) {
    return { success: false, error: 'Too many registrations right now. Try again in an hour.' };
  }
  if (!(await verifyCaptcha(captcha))) {
    return { success: false, field: 'captcha', error: 'That code did not match. Enter the new one.' };
  }

  try {
    if (await isTaken(username)) return { success: false, field: 'username', error: 'Username is already taken.' };

    if (registerKey !== null) limiters.register.hit(registerKey);
    await addUser({
      username,
      email,
      passwordHash: await hashPassword(password),
      roles: ['user'],
      active: false,
      pendingApproval: true,
      createdAt: new Date().toISOString(),
    });
    await recordAudit({ actor: username, action: 'Registered, waiting for approval', target: username });
    return { success: true };
  } catch (error) {
    console.error('[REGISTER] Error:', error);
    return { success: false, error: 'Registration failed. Please try again.' };
  }
}
