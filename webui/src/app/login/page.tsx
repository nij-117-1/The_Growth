// src/app/login/page.tsx
/**
 * Standard JWT login page.
 * Uses the shared AuthLayout (brand panel on desktop, brand bar on phones).
 */
import { LoginForm } from '@/features/auth/components/login-form';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function LoginPage() {
  return (
    <AuthLayout heading="Sign in" subheading="Enter your credentials to access your account">
      <Link
        href="/select-mode"
        className="-ml-2 mb-4 inline-flex min-h-11 items-center rounded-md px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
        Back to selection
      </Link>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          Register here
        </Link>
      </p>
    </AuthLayout>
  );
}
