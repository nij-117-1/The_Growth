/** Self-registration. New accounts stay inactive until an admin approves them. */
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { RegisterForm } from '@/features/auth/components/register-form';
import { AuthLayout } from '@/features/auth/components/auth-layout';
import { getSession } from '@/features/identity/lib/auth-guard';

export const metadata: Metadata = { title: 'Create an account' };

export default async function RegisterPage() {
  if (await getSession()) redirect('/dashboard');
  return (
    <AuthLayout heading="Create an account" subheading="An admin must activate your account before you can sign in.">
      <Link href="/login" className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
        Back to sign in
      </Link>
      <RegisterForm />
    </AuthLayout>
  );
}
