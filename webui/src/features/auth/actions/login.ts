// src/features/auth/actions/login.ts
'use server';

import { findUserByUsername } from '../lib/user-store';
import { verifyPassword } from '../lib/password';
import { createToken, setTokenCookie } from '../lib/jwt';

/**
 * Server Action: checks credentials and sets the auth cookie on success.
 * Returns a generic error so callers cannot tell which field was wrong.
 */
export async function loginUser(formData: FormData): Promise<{ success: boolean; error?: string }> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  try {
    const user = await findUserByUsername(username);
    if (!user || !user.active) {
      return { success: false, error: 'Invalid credentials' };
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return { success: false, error: 'Invalid credentials' };
    }

    const token = await createToken({
      username: user.username,
      email: user.email,
      roles: user.roles,
    });
    await setTokenCookie(token);
    return { success: true };
  } catch (error) {
    console.error('[AUTH] Unexpected error during login:', error);
    return { success: false, error: 'Internal server error' };
  }
}
