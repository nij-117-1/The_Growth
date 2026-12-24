'use server';

import { setAuthMode, AuthMode } from '../lib/mode';
import { redirect } from 'next/navigation';
import { safeNextPath } from '../lib/policy';

/** Remembers the chosen sign-in method and continues to it. */
export async function selectAuthMode(mode: AuthMode, next?: string): Promise<void> {
  const chosen: AuthMode = mode === 'authentic' ? 'authentic' : 'standard';
  await setAuthMode(chosen);
  if (chosen === 'standard') redirect('/login');
  redirect(safeNextPath(next));
}
