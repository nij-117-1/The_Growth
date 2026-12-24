'use server';

import { clearTokenCookie } from '../lib/jwt';
import { clearAuthMode } from '../lib/mode';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

/** Clears the session and mode cookies, drops cached pages, then shows the sign-in page. */
export async function logoutUser(): Promise<never> {
  await clearTokenCookie();
  await clearAuthMode();
  revalidatePath('/', 'layout');
  redirect('/login?reason=signed-out');
}
