/** Self-registration. Errors sit beside the field they belong to and nothing typed is lost. */

'use client';

import { useEffect, useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { registerUser, type RegisterResult } from '../actions/register';
import { useUsernameCheck } from '../hooks/use-username-check';
import { emailError, passwordError, usernameError } from '../lib/policy';
import { CaptchaWidget } from './captcha-widget';
import { PasswordInput } from './password-input';
import { PasswordRules } from './password-rules';
import { FormMessage } from './form-message';

type Failure = Omit<Extract<RegisterResult, { success: false }>, 'success'>;

export function RegisterForm() {
  const [isPending, startTransition] = useTransition();
  const [failure, setFailure] = useState<Failure | null>(null);
  const [done, setDone] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaRound, setCaptchaRound] = useState(0);
  // Before hydration a native submit would be a GET that puts the password in the URL.
  // The button stays disabled until handleSubmit is attached; method="post" is a backstop.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const usernameStatus = useUsernameCheck(username.trim());

  function fail(form: HTMLFormElement, next: Failure) {
    setFailure(next);
    if (next.field) form.querySelector<HTMLInputElement>(`[name="${next.field}"]:not([type="hidden"]), #${next.field}`)?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get('email')).trim();

    const nameProblem = usernameError(username.trim());
    if (nameProblem) return fail(form, { field: 'username', error: nameProblem });
    if (emailError(email)) return fail(form, { field: 'email', error: emailError(email)! });
    if (passwordError(password)) return fail(form, { field: 'password', error: passwordError(password)! });
    if (!data.get('captcha')) return fail(form, { field: 'captcha', error: 'Type the code shown in the box.' });

    setFailure(null);
    startTransition(async () => {
      try {
        const result = await registerUser(data);
        if (result.success) return setDone(true);
        fail(form, result);
        // A code works once, so every failed attempt needs a new one.
        setCaptchaRound((n) => n + 1);
      } catch {
        setFailure({ error: 'Could not reach the server. Check your connection and try again.' });
      }
    });
  }

  if (done) {
    return (
      <div role="status" className="space-y-4 rounded-xl border border-border bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden="true" />
        <p className="text-lg font-semibold">Account created</p>
        <p className="text-sm text-muted-foreground">
          An admin needs to activate <span className="font-medium text-foreground">{username.trim()}</span> before you can sign in.
        </p>
        <Button asChild className="h-11 w-full max-lg:pointer-coarse:h-11">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </div>
    );
  }

  const invalid = (field: Failure['field']) => failure?.field === field;
  const fieldError = (field: NonNullable<Failure['field']>) =>
    invalid(field) ? (
      <p id={`${field}-error`} role="alert" className="text-sm text-destructive">{failure!.error}</p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} method="post" noValidate className="space-y-4">
      {failure && !failure.field && <FormMessage tone="error">{failure.error}</FormMessage>}

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          className="max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          aria-invalid={invalid('username') || usernameStatus === 'unavailable'}
          aria-describedby="username-status"
        />
        <p
          id="username-status"
          role="status"
          className={usernameStatus === 'unavailable' ? 'text-xs text-destructive' : usernameStatus === 'available' ? 'text-xs text-success' : 'text-xs text-muted-foreground'}
        >
          {usernameStatus === 'checking'
            ? 'Checking...'
            : usernameStatus === 'available'
              ? 'Username is available.'
              : usernameStatus === 'unavailable'
                ? 'Username is already taken.'
                : '2 to 32 letters, numbers, dots, dashes or underscores.'}
        </p>
        {fieldError('username')}
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" className="max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" name="email" type="email" autoComplete="email" aria-invalid={invalid('email')} aria-describedby={invalid('email') ? 'email-error' : undefined} />
        {fieldError('email')}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={invalid('password')}
          aria-describedby="password-rules"
        />
        <PasswordRules id="password-rules" password={password} />
        {fieldError('password')}
      </div>

      <div className="space-y-2">
        <CaptchaWidget key={captchaRound} invalid={invalid('captcha')} />
        {fieldError('captcha')}
      </div>

      <Button type="submit" className="h-11 w-full max-lg:pointer-coarse:h-11" disabled={!hydrated || isPending}>
        {isPending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        {isPending ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}
