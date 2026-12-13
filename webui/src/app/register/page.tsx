// src/app/register/page.tsx
/**
 * Registration page for new users.
 * New accounts are inactive until an admin activates them.
 */
import { RegisterForm } from '@/features/auth/components/register-form';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function RegisterPage() {
  return (
    <AuthLayout
      heading="Create an account"
      subheading="An admin must activate your account before you can sign in."
    >
      <Link
        href="/login"
        className="-ml-2 mb-4 inline-flex min-h-11 items-center rounded-md px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
        Back to sign in
      </Link>
      <RegisterForm />
    </AuthLayout>
  );
}
