// src/app/select-mode/page.tsx
/**
 * Authentication mode selection page.
 * Entry point for unauthenticated users to choose SSO or Standard login.
 */
import { ModeSelector } from '@/features/auth/components/mode-selector';
import { APP_NAME } from '@/lib/site';

export default function SelectModePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-6 text-center sm:mb-8">
        <p className="mb-2 text-sm font-semibold tracking-wide text-primary">{APP_NAME}</p>
        <h1 className="mb-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Choose how to sign in
        </h1>
        <p className="text-muted-foreground">Select your authentication method to continue</p>
      </div>
      <ModeSelector />
    </main>
  );
}
