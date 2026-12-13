// src/app/login/page.tsx
/**
 * Login page using the shared split AuthLayout.
 */

import { LoginForm } from "@/features/auth/components/login-form";
import { AuthLayout } from "@/features/auth/components/auth-layout";

export default function LoginPage() {
  return (
    <AuthLayout heading="Welcome back" subheading="Sign in to your account to continue">
      <LoginForm />
    </AuthLayout>
  );
}
