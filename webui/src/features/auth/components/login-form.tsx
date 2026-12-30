'use client';

import { useEffect, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginUser, type LoginResult } from '../actions/login';
import { PasswordInput } from './password-input';
import { FormMessage } from './form-message';

function waitText(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes} min ${String(seconds % 60).padStart(2, '0')} s` : `${seconds} s`;
}

type Failure = Extract<LoginResult, { success: false }>;

/** Sign-in form. Values stay in place after a failed attempt. */
export function LoginForm({ next }: { next: string }) {
  const [isPending, startTransition] = useTransition();
  const [failure, setFailure] = useState<Failure | null>(null);
  const [wait, setWait] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const router = useRouter();

  // Before hydration the native submit would be a GET that puts the password in the URL,
  // so the button stays disabled until handleSubmit is attached. method="post" is a backstop.
  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const result = await loginUser(data);
        if (result.success) {
          router.replace(next);
          router.refresh();
          return;
        }
        setFailure(result);
        setWait(result.retryAfter ?? 0);
      } catch {
        setFailure({ success: false, error: 'Could not reach the server. Check your connection and try again.' });
      }
    });
  }

  const limited = wait > 0;
  const lockExpired = failure?.retryAfter !== undefined && !limited;

  return (
    <form onSubmit={handleSubmit} method="post" className="space-y-4">
      {failure && !lockExpired && (
        <FormMessage tone="error">
          {failure.error}
          {limited && <span aria-hidden="true"> Try again in {waitText(wait)}.</span>}
          {/* Screen readers hear the wait once, not every second. */}
          {limited && <span className="sr-only"> Try again in about {Math.ceil((failure.retryAfter ?? 0) / 60)} minutes.</span>}
          {failure.attemptsLeft !== undefined && failure.attemptsLeft <= 2 && (
            <span> {failure.attemptsLeft} {failure.attemptsLeft === 1 ? 'try' : 'tries'} left before a 15-minute pause.</span>
          )}
        </FormMessage>
      )}

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          className="max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base"
          name="username"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          onChange={() => setWait(0)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput id="password" name="password" required autoComplete="current-password" enterKeyHint="go" />
      </div>

      <Button type="submit" className="h-11 w-full max-lg:pointer-coarse:h-11" disabled={!hydrated || isPending || limited}>
        {isPending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        {isPending ? 'Signing in...' : 'Sign in'}
      </Button>

      <details className="text-sm">
        <summary className="flex min-h-11 cursor-pointer items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          Forgot your password?
        </summary>
        <p className="rounded-lg border border-border bg-muted/50 p-3 text-muted-foreground">
          This app does not send email. Ask an admin to reset your password, sign in with the temporary one, then change it
          under Settings &gt; Account.
        </p>
      </details>

      <p className="text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link href="/register" className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
