/** Sign-in method choice. Skipped when single sign-on is not set up. */
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ModeSelector } from '@/features/auth/components/mode-selector';
import { safeNextPath } from '@/features/auth/lib/policy';
import { isProduction, isSsoEnabled } from '@/features/identity/lib/auth-guard';
import { APP_NAME } from '@/lib/site';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SelectModePage({ searchParams }: PageProps<'/select-mode'>) {
  if (isProduction() && !isSsoEnabled()) redirect('/login');
  const { next } = await searchParams;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background pt-[calc(2.5rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="mb-8 text-center">
        <p className="mb-2 text-sm font-semibold tracking-wide text-primary">{APP_NAME}</p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Choose how to sign in</h1>
      </div>
      <ModeSelector next={safeNextPath(typeof next === 'string' ? next : null)} />
    </main>
  );
}
