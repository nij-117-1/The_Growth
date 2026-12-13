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
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background p-4">
      <div role="alert" className="w-full max-w-md space-y-6 text-center">
        <div className="flex justify-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
          </div>
        </div>

        <div>
          <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">Access denied</h1>
          <p className="text-muted-foreground">
            You are not authorized to access this resource. Make sure you are signed in through your identity provider.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Button asChild className="h-11 w-full">
            <Link href="/select-mode">Return to login selection</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 w-full">
            <Link href="/login">Try standard login</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
