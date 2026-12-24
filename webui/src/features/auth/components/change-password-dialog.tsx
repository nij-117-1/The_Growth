'use client';

/** Admin sets a temporary password. The user is signed out everywhere and asked to change it. */
import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { resetUserPassword } from '../actions/admin';
import { passwordError } from '../lib/policy';
import { PasswordInput } from './password-input';
import { PasswordRules } from './password-rules';
import { FormMessage } from './form-message';

interface Props {
  username: string;
  onClose: () => void;
  onDone: (message: string) => void;
}

export function ChangePasswordDialog({ username, onClose, onDone }: Props) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = passwordError(password);
    if (invalid) return setError(invalid);
    startTransition(async () => {
      const result = await resetUserPassword(username, password);
      if (result.success) onDone(`Password reset for ${username}`);
      else setError(result.error);
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-lg:max-h-[90dvh] max-lg:overflow-y-auto sm:max-w-md max-lg:pointer-coarse:*:data-[slot=dialog-close]:size-11">
        <DialogHeader className="max-lg:pr-10">
          <DialogTitle className="max-lg:leading-snug max-lg:wrap-anywhere">Reset password for {username}</DialogTitle>
          <DialogDescription>This signs them out everywhere and unlocks sign-in.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <div className="space-y-2">
            <Label htmlFor="rp-password">Temporary password</Label>
            <PasswordInput id="rp-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="rp-rules" />
            <PasswordRules id="rp-rules" password={password} />
          </div>
          <Button type="submit" className="h-11 w-full sm:h-9 max-lg:pointer-coarse:h-11" disabled={pending}>
            {pending ? 'Resetting...' : 'Reset password'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
