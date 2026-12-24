// src/features/identity/components/UserMenu.tsx
"use client";

import { useState, useTransition } from 'react';
import { ShortcutsDialog } from '@/features/navigation/components/ShortcutsDialog';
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
import { Keyboard, KeyRound, LogOut, ShieldCheck, UserCog } from "lucide-react";
import Link from "next/link";
import type { UserIdentity } from '../types';
import { logoutUser } from '@/features/auth/actions/logout';

interface UserMenuProps {
  identity: UserIdentity;
}

/**
 * UserMenu: Handles logout via Server Action for JWT mode 
 * or external redirect for SSO mode.
 */
export function UserMenu({ identity }: UserMenuProps) {
  const [isPending, startTransition] = useTransition();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const initial = identity.username.charAt(0).toUpperCase();

  // An SSO session belongs to the identity provider, so only its logout URL can end it.
  const ssoLogout = identity.authSource === "sso" && identity.logoutUrl !== "#";

  const handleLogout = () => {
    startTransition(async () => {
      if (ssoLogout) window.location.assign(identity.logoutUrl);
      else await logoutUser();
    });
  };

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative size-11 rounded-full border sm:size-10 sm:max-lg:pointer-coarse:size-11" aria-label={`Account menu for ${identity.username}`}>
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary text-primary-foreground font-bold">
              {initial}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none max-lg:break-all max-lg:leading-tight">{identity.username}</p>
            <p className="text-xs leading-none text-muted-foreground max-lg:break-all max-lg:leading-tight">
              {identity.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Your roles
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
        <DropdownMenuItem asChild className="min-h-11 cursor-pointer sm:min-h-8 sm:max-lg:pointer-coarse:min-h-11">
          <Link href="/settings/account">
            <UserCog className="mr-2 h-4 w-4" />
            <span>Account and security</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 cursor-pointer sm:min-h-8 sm:max-lg:pointer-coarse:min-h-11">
          <Link href="/settings/ai">
            <KeyRound className="mr-2 h-4 w-4" />
            <span>AI Settings (models and keys)</span>
          </Link>
        </DropdownMenuItem>
        {/* Keyboard shortcuts only help where there is a keyboard. */}
        <DropdownMenuItem onSelect={() => setShortcutsOpen(true)} className="min-h-11 cursor-pointer pointer-coarse:hidden sm:min-h-8 sm:max-lg:pointer-coarse:min-h-11">
          <Keyboard className="mr-2 h-4 w-4" />
          <span>Keyboard shortcuts</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={handleLogout}
          disabled={isPending}
          className="min-h-11 cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive sm:min-h-8 sm:max-lg:pointer-coarse:min-h-11"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>{isPending ? 'Signing out...' : 'Sign out'}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </>
  );
}