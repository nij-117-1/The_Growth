/** Password sign-in. Signed-in visitors skip straight to where they were going. */
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/components/login-form';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import { FormMessage } from '@/features/auth/components/form-message';
import { safeNextPath } from '@/features/auth/lib/policy';
import { getSession } from '@/features/identity/lib/auth-guard';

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
      {notice && <FormMessage tone="info">{notice}</FormMessage>}
      <LoginForm next={next} />
    </AuthLayout>
  );
}
