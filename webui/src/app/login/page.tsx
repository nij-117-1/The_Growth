/** Password sign-in. Signed-in visitors skip straight to where they were going. */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { LoginForm } from '@/features/auth/components/login-form';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import { FormMessage } from '@/features/auth/components/form-message';
import { safeNextPath } from '@/features/auth/lib/policy';
import { getSession, isSsoEnabled } from '@/features/identity/lib/auth-guard';

export const metadata: Metadata = { title: 'Sign in' };

const NOTICES: Record<string, string> = {
  expired: 'Your session ended. Sign in again to continue.',
  'signed-out': 'You are signed out.',
};

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === 'string' ? params.next : null);
  if (await getSession()) redirect(next);
  const notice = typeof params.reason === 'string' ? NOTICES[params.reason] : undefined;

  return (
    <AuthLayout heading="Sign in" subheading="Continue your learning, practice and goals.">
      {isSsoEnabled() && (
        <Link href="/select-mode" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
          Use single sign-on instead
        </Link>
      )}
      {notice && <FormMessage tone="info">{notice}</FormMessage>}
      <LoginForm next={next} />
    </AuthLayout>
  );
}
