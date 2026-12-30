'use client';

// Adopted design (design-lab, 2026-12-30). Differs on purpose: accounts waiting for approval sort first and get a banner with one action to review them; the list shows 25 at a time with "Show more"; the role notes sit below the list, so search and filters come first.
/** Admin user list: search, filter by status, and one menu of actions per account. */
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { MoreHorizontal, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import type { PublicUser } from '@/features/identity/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { setUserActive, signOutUser, unlockUser, type AdminResult } from '../actions/admin';
import { CreateUserDialog } from './create-user-dialog';
import { EditRolesDialog } from './edit-roles-dialog';
import { ChangePasswordDialog } from './change-password-dialog';
import { USERS_PAGE_SIZE, firstPage, orderForReview } from '../lib/user-review';

type Filter = 'all' | PublicUser['status'];

type Open =
  | { kind: 'create' }
  | { kind: 'roles' | 'password' | 'activate' | 'deactivate' | 'signout'; user: PublicUser }
  | null;

const STATUS = {
  active: { label: 'Active', className: 'border-success/40 bg-success/10 text-success' },
  pending: { label: 'Needs approval', className: 'border-warning/40 bg-warning/10 text-warning' },
  inactive: { label: 'Inactive', className: 'border-border bg-muted text-muted-foreground' },
};

const CONFIRM = {
  activate: { title: 'Activate', text: 'They will be able to sign in.', button: 'Activate' },
  deactivate: { title: 'Deactivate', text: 'They are signed out at once and cannot sign in until reactivated. Their data is kept.', button: 'Deactivate' },
  signout: { title: 'Sign out', text: 'Every session ends. They can sign in again with their password.', button: 'Sign out everywhere' },
};

// Fixed locale and zone, so the server and the browser render the same text.
const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

interface UserManagementProps {
  users: PublicUser[];
  currentUser: string;
  initialFilter: Filter;
}

export function UserManagement({ users, currentUser, initialFilter }: UserManagementProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [shown, setShown] = useState(USERS_PAGE_SIZE);
  const [open, setOpen] = useState<Open>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const q = query.trim().toLowerCase();
  const matching = orderForReview(
    users.filter(
      (u) => (filter === 'all' || u.status === filter) && (!q || `${u.username} ${u.email} ${u.roles.join(' ')}`.toLowerCase().includes(q))
    )
  );
  const { items: visible, remaining } = firstPage(matching, shown);
  const count = (f: Filter) => (f === 'all' ? users.length : users.filter((u) => u.status === f).length);
  const waiting = count('pending');

  // Changing the search or filter starts again from the first page. Handlers do this, not an effect.
  function changeQuery(value: string) {
    setQuery(value);
    setShown(USERS_PAGE_SIZE);
  }

  function chooseFilter(next: Filter) {
    setFilter(next);
    setShown(USERS_PAGE_SIZE);
  }

  function done(message: string) {
    setOpen(null);
    toast.success(message);
    router.refresh();
  }

  function act(action: () => Promise<AdminResult>, message: string) {
    startTransition(async () => {
      const result = await action();
      if (result.success) done(message);
      else toast.error(result.error);
    });
  }

  function confirm(kind: keyof typeof CONFIRM, user: PublicUser) {
    const { username } = user;
    if (kind === 'signout') act(() => signOutUser(username), `Signed out ${username}`);
    else act(() => setUserActive(username, kind === 'activate'), `${kind === 'activate' ? 'Activated' : 'Deactivated'} ${username}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-56 max-sm:basis-full">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" aria-label="Search users" placeholder="Search name, email or role" value={query} onChange={(e) => changeQuery(e.target.value)} className="pl-9 max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" />
        </div>
        <Button onClick={() => setOpen({ kind: 'create' })} className="h-11 max-sm:w-full md:h-8 max-lg:pointer-coarse:h-11">
          <Plus className="size-4" aria-hidden="true" />
          Create user
        </Button>
      </div>

      <div role="group" aria-label="Filter by status" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {(['all', 'active', 'pending', 'inactive'] as const).map((f) => (
          <Button key={f} variant={filter === f ? 'default' : 'outline'} aria-pressed={filter === f} onClick={() => chooseFilter(f)} className="h-11 sm:h-8 max-lg:pointer-coarse:h-11">
            {f === 'all' ? 'All' : STATUS[f].label} ({count(f)})
          </Button>
        ))}
      </div>

      {waiting > 0 && filter !== 'pending' && (
        <div role="status" className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning/10 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <p className="text-sm">
            {waiting === 1 ? '1 account is' : `${waiting} accounts are`} waiting for approval. Until you approve, they cannot sign in.
          </p>
          <Button variant="outline" onClick={() => chooseFilter('pending')} className="h-11 shrink-0 sm:h-8 max-lg:pointer-coarse:h-11">
            Review waiting accounts
          </Button>
        </div>
      )}

      {matching.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
          {users.length === 0 ? (
            <>
              <p>No password accounts yet.</p>
              <p className="mt-1">Use Create user to add one now. People who register themselves wait here as &ldquo;Needs approval&rdquo;.</p>
            </>
          ) : (
            <p>No users match.</p>
          )}
          {users.length > 0 && (
            <Button variant="outline" className="mt-3 h-11 sm:h-8 max-lg:pointer-coarse:h-11" onClick={() => { setQuery(''); chooseFilter('all'); }}>
              Clear search and filter
            </Button>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing {visible.length} of {matching.length}
          </p>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card max-sm:space-y-2 max-sm:divide-y-0 max-sm:border-0 max-sm:bg-transparent">
            {visible.map((user) => {
              const self = user.username === currentUser;
              return (
                <li key={user.username} className="flex items-start gap-3 p-3 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:rounded-xl max-sm:border max-sm:border-border max-sm:bg-card sm:px-4 lg:items-center">
                  <div className="grid min-w-0 flex-1 gap-2 max-sm:col-start-1 max-sm:row-start-1 max-sm:flex max-sm:flex-wrap max-sm:content-start max-sm:gap-x-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
                    <div className="min-w-0 max-sm:w-full">
                      <p className="break-all font-medium">
                        {user.username}
                        {self && <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span>}
                      </p>
                      <p className="break-all text-sm text-muted-foreground">{user.email}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {user.roles.map((role) => <Badge key={role} variant="secondary" className="max-lg:max-w-full max-lg:shrink">{role}</Badge>)}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant="outline" className={STATUS[user.status].className}>{STATUS[user.status].label}</Badge>
                      {user.locked && <Badge variant="destructive">Locked</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground max-sm:w-full">
                      {user.lastLoginAt ? `Last sign-in ${date(user.lastLoginAt)}` : `Created ${date(user.createdAt)}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2 max-sm:contents sm:w-32 sm:flex-row sm:items-center sm:justify-end">
                    {user.status === 'pending' && (
                      <Button onClick={() => setOpen({ kind: 'activate', user })} disabled={pending} className="h-11 max-sm:col-span-2 sm:h-8 max-lg:pointer-coarse:h-11">Approve</Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-11 max-sm:col-start-2 max-sm:row-start-1 sm:size-8 max-lg:pointer-coarse:size-11" aria-label={`Actions for ${user.username}`}>
                          <MoreHorizontal aria-hidden="true" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52 [&_[role=menuitem]]:min-h-11 sm:[&_[role=menuitem]]:min-h-8 max-lg:pointer-coarse:[&_[role=menuitem]]:min-h-11">
                        <DropdownMenuItem onSelect={() => setOpen({ kind: 'roles', user })}>Edit roles</DropdownMenuItem>
                        {!self && <DropdownMenuItem onSelect={() => setOpen({ kind: 'password', user })}>Reset password</DropdownMenuItem>}
                        {user.locked && (
                          <DropdownMenuItem onSelect={() => act(() => unlockUser(user.username), `Unlocked ${user.username}`)}>Unlock sign-in</DropdownMenuItem>
                        )}
                        {!self && user.status === 'active' && (
                          <>
                            <DropdownMenuItem onSelect={() => setOpen({ kind: 'signout', user })}>Sign out everywhere</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onSelect={() => setOpen({ kind: 'deactivate', user })}>Deactivate</DropdownMenuItem>
                          </>
                        )}
                        {user.status === 'inactive' && <DropdownMenuItem onSelect={() => setOpen({ kind: 'activate', user })}>Activate</DropdownMenuItem>}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </li>
              );
            })}
          </ul>
          {remaining > 0 && (
            <Button variant="outline" onClick={() => setShown((n) => n + USERS_PAGE_SIZE)} className="h-11 w-full sm:h-9 max-lg:pointer-coarse:h-11">
              Show {Math.min(USERS_PAGE_SIZE, remaining)} more ({remaining} not shown)
            </Button>
          )}
        </>
      )}

      {open?.kind === 'create' && <CreateUserDialog onClose={() => setOpen(null)} onDone={done} />}
      {open?.kind === 'roles' && <EditRolesDialog user={open.user} isSelf={open.user.username === currentUser} onClose={() => setOpen(null)} onDone={done} />}
      {open?.kind === 'password' && <ChangePasswordDialog username={open.user.username} onClose={() => setOpen(null)} onDone={done} />}
      {(open?.kind === 'activate' || open?.kind === 'deactivate' || open?.kind === 'signout') && (
        <AlertDialog open onOpenChange={(value) => !value && setOpen(null)}>
          <AlertDialogContent className="max-h-[90dvh] overflow-y-auto data-[size=default]:max-w-[min(20rem,calc(100%-2rem))]">
            <AlertDialogHeader>
              <AlertDialogTitle className="max-sm:[overflow-wrap:anywhere]">{CONFIRM[open.kind].title} &ldquo;{open.user.username}&rdquo;?</AlertDialogTitle>
              <AlertDialogDescription>{CONFIRM[open.kind].text}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="h-11 sm:h-8 max-lg:pointer-coarse:h-11">Cancel</AlertDialogCancel>
              <AlertDialogAction className="h-11 sm:h-8 max-lg:pointer-coarse:h-11" variant={open.kind === 'deactivate' ? 'destructive' : 'default'} onClick={() => confirm(open.kind as keyof typeof CONFIRM, open.user)}>
                {CONFIRM[open.kind].button}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
