'use client';

/** Admin creates an account with a temporary password. Mounted only while open. */
import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createUserByAdmin } from '../actions/admin';
import { emailError, passwordError, usernameError } from '../lib/policy';
import { PasswordInput } from './password-input';
import { PasswordRules } from './password-rules';
import { FormMessage } from './form-message';

export function CreateUserDialog({ onClose, onDone }: { onClose: () => void; onDone: (message: string) => void }) {
  const [form, setForm] = useState({ username: '', email: '', password: '', admin: false });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = usernameError(form.username.trim()) ?? emailError(form.email.trim()) ?? passwordError(form.password);
    if (invalid) return setError(invalid);
    startTransition(async () => {
      const result = await createUserByAdmin(form);
      if (result.success) onDone(`Created ${form.username.trim()}`);
      else setError(result.error);
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create user</DialogTitle>
          <DialogDescription>The account is active at once. Give the password to the person privately.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <div className="space-y-2">
            <Label htmlFor="cu-username">Username</Label>
            <Input className="max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" id="cu-username" autoComplete="off" autoCapitalize="none" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cu-email">Email</Label>
            <Input className="max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" id="cu-email" type="email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cu-password">Temporary password</Label>
            <PasswordInput className="max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" id="cu-password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-describedby="cu-rules" />
            <PasswordRules id="cu-rules" password={form.password} />
          </div>
          <label className="flex min-h-11 items-start gap-2 text-sm">
            <Checkbox className="mt-0.5" checked={form.admin} onCheckedChange={(c) => setForm({ ...form, admin: c === true })} />
            <span>
              Make this person an admin
              <span className="block text-muted-foreground">They can manage users, pages and shared settings.</span>
            </span>
          </label>
          <Button type="submit" className="h-11 w-full sm:h-9 max-lg:pointer-coarse:h-11" disabled={pending}>
            {pending ? 'Creating...' : 'Create user'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
