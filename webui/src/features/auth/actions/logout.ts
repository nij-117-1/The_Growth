// src/features/auth/actions/logout.ts
'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { clearTokenCookie } from '../lib/jwt';

/**
 * Server Action: clears the auth cookie, invalidates cached layouts, then
 * redirects to the login page.
 */
export async function logoutUser(): Promise<never> {
  await clearTokenCookie();
  revalidatePath('/', 'layout');
  redirect('/login');
}
