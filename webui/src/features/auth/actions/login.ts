// src/features/auth/actions/login.ts
'use server';

import { findUserByUsername, updateUser } from '../lib/user-store';
import { verifyPassword } from '../lib/password';
import { createToken, setTokenCookie } from '../lib/jwt';

/** Number of consecutive wrong passwords before the account is deactivated. */
const MAX_FAILED_LOGIN_ATTEMPTS = 3;

export async function loginUser(formData: FormData) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  console.log(`[AUTH_DEBUG] Login attempt for user: ${username}`);

  try {
    const user = await findUserByUsername(username);

    if (!user) {
      console.log(`[AUTH_DEBUG] Failure: User '${username}' not found in database.`);
      return { success: false, error: 'Invalid credentials' };
    }

    console.log(`[AUTH_DEBUG] User found. Stored hash: ${user.passwordHash.substring(0, 10)}...`);

    if (!user.active) {
      console.log(`[AUTH_DEBUG] Failure: User '${username}' is deactivated.`);
      return { success: false, error: 'Account is deactivated. Contact an administrator.' };
    }

    const isValid = await verifyPassword(password, user.passwordHash);

    if (!isValid) {
      const attempts = (user.failedLoginAttempts ?? 0) + 1;
      console.log(`[AUTH_DEBUG] Failure: Password mismatch for user '${username}' (attempt ${attempts}).`);

      if (attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
        await updateUser(username, { active: false, failedLoginAttempts: attempts });
        console.log(`[AUTH_DEBUG] Account '${username}' deactivated after ${attempts} failed attempts.`);
        return {
          success: false,
          error: 'Account has been deactivated after too many failed attempts. Contact an administrator.',
        };
      }

      await updateUser(username, { failedLoginAttempts: attempts });
      return { success: false, error: 'Invalid credentials' };
    }

    if ((user.failedLoginAttempts ?? 0) > 0) {
      await updateUser(username, { failedLoginAttempts: 0 });
    }

    console.log(`[AUTH_DEBUG] Success: Password verified. Generating token...`);
    const token = await createToken({
      username: user.username,
      email: user.email,
      roles: user.roles,
    });

    await setTokenCookie(token);
    return { success: true };
  } catch (error) {
    console.error('[AUTH_DEBUG] Unexpected error during login flow:', error);
    return { success: false, error: 'Internal server error' };
  }
}