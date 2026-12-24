'use client';

import { useState, useTransition } from 'react';
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { selectAuthMode } from '../actions/mode';
import type { AuthMode } from '../lib/mode';

/** Two ways in, one button each. */
export function ModeSelector({ next }: { next: string }) {
  const [isPending, startTransition] = useTransition();
  const [chosen, setChosen] = useState<AuthMode | null>(null);

  const select = (mode: AuthMode) => {
    setChosen(mode);
    startTransition(() => selectAuthMode(mode, next));
  };

  const icon = (mode: AuthMode, Icon: typeof KeyRound) =>
    isPending && chosen === mode ? (
      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
    ) : (
      <Icon className="size-4" aria-hidden="true" />
    );

  return (
    <div className="w-full max-w-sm space-y-3">
      <Button onClick={() => select('authentic')} disabled={isPending} className="h-12 w-full max-lg:pointer-coarse:h-12">
        {icon('authentic', ShieldCheck)}
        Continue with single sign-on
      </Button>
      <p className="text-center text-xs text-muted-foreground">Uses your organisation&apos;s account.</p>
      <Button onClick={() => select('standard')} disabled={isPending} variant="outline" className="h-12 w-full max-lg:pointer-coarse:h-12">
        {icon('standard', KeyRound)}
        Sign in with a password
      </Button>
      <p className="text-center text-xs text-muted-foreground">Uses a username and password created in this app.</p>
    </div>
  );
}
