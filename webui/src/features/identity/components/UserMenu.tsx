// src/features/identity/components/UserMenu.tsx
"use client";

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { logoutUser } from '@/features/auth/actions/logout';

interface UserIdentity {
  username: string;
  email: string;
  groups: string[];
  logoutUrl: string;
}

interface UserMenuProps {
  identity: UserIdentity;
}

/**
 * UserMenu: Handles logout via Server Action for JWT mode 
 * or external redirect for SSO mode.
 */
export function UserMenu({ identity }: UserMenuProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const initial = identity.username.charAt(0).toUpperCase();

  const handleLogout = () => {
    startTransition(async () => {
      // Check if this is Standard JWT logout (local) or SSO logout (external)
      if (identity.logoutUrl === '/login?action=logout' || identity.logoutUrl === '#') {
        // Standard Mode: Clear cookies via Server Action
        await logoutUser();
        // router.refresh() is handled by the redirect in logoutUser, 
        // but we add it here just to be safe
        router.refresh();
      } else {
        // SSO Mode: Redirect to external IdP logout
        window.location.href = identity.logoutUrl;
      }
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative size-11 rounded-full border sm:size-10" aria-label={`Account menu for ${identity.username}`}>
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary text-primary-foreground font-bold">
              {initial}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{identity.username}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {identity.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Authorized Groups
        </DropdownMenuLabel>
        <div className="px-2 py-1.5 flex flex-wrap gap-1">
          {identity.groups.map((group) => (
            <span
              key={group}
              className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20"
            >
              <ShieldCheck className="mr-1 h-3 w-3" />
              {group}
            </span>
          ))}
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-11 cursor-pointer sm:min-h-8">
          <Link href="/settings/ai">
            <KeyRound className="mr-2 h-4 w-4" />
            <span>AI Settings (models and keys)</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={handleLogout}
          disabled={isPending}
          className="min-h-11 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive sm:min-h-8"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>{isPending ? 'Signing out...' : 'Sign out'}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}