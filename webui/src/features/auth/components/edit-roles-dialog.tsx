'use client';

/** Admin edits a user's roles: the admin switch plus free-form labels. */
import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { updateUserRoles } from '../actions/admin';
import { hasAdminRole } from '../lib/policy';
import type { PublicUser } from '@/features/identity/types';
import { FormMessage } from './form-message';

interface EditRolesDialogProps {
  user: PublicUser;
  isSelf: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}

export function EditRolesDialog({ user, isSelf, onClose, onDone }: EditRolesDialogProps) {
  const [admin, setAdmin] = useState(hasAdminRole(user.roles));
  const [others, setOthers] = useState(user.roles.filter((r) => !['admin', 'user'].includes(r.toLowerCase())).join(', '));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateUserRoles(user.username, ['user', ...(admin ? ['admin'] : []), ...others.split(',')]);
      if (result.success) onDone(`Roles updated for ${user.username}`);
      else setError(result.error);
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Roles for {user.username}</DialogTitle>
          <DialogDescription>Changes apply on their next click. No new sign-in needed.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <label className="flex min-h-11 items-start gap-2 text-sm">
            <Checkbox className="mt-0.5" checked={admin} disabled={isSelf && admin} onCheckedChange={(c) => setAdmin(c === true)} />
            <span>
              Admin
              <span className="block text-muted-foreground">
                {isSelf ? 'You cannot remove your own admin role.' : 'Full control of users, pages and shared settings.'}
              </span>
            </span>
          </label>
          <div className="space-y-2">
            <Label htmlFor="er-others">Other roles (optional, comma separated)</Label>
            <Input id="er-others" value={others} onChange={(e) => setOthers(e.target.value)} aria-describedby="er-hint" />
            <p id="er-hint" className="text-xs text-muted-foreground">Labels only. They do not grant extra access.</p>
          </div>
          <Button type="submit" className="h-11 w-full sm:h-9" disabled={pending}>
            {pending ? 'Saving...' : 'Save roles'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
