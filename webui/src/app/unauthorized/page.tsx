// src/app/unauthorized/page.tsx
/**
 * Unauthorized access page.
 * Displayed when authentication fails or headers are missing in production.
 */
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background pt-[calc(1rem+env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
      <div role="alert" className="w-full max-w-md space-y-6 text-center">
        <div className="flex justify-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
          </div>
        </div>

        <div>
          <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">Single sign-on did not work</h1>
          <p className="text-muted-foreground">
            No identity arrived from your identity provider. Open the app through your organisation&apos;s sign-in address, or use a password account.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Button asChild className="h-11 w-full max-lg:pointer-coarse:h-11">
            <Link href="/select-mode">Try again</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 w-full max-lg:pointer-coarse:h-11">
            <Link href="/login">Sign in with a password</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
