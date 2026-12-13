// src/features/identity/components/UserMenu.tsx
"use client";

import { useTransition } from "react";
import { LogOut, ShieldCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { logoutUser } from "@/features/auth/actions/logout";
import type { UserIdentity } from "../types";

interface UserMenuProps {
  identity: UserIdentity;
}

/**
 * User avatar dropdown. Signs out through the server action for local logins,
 * or redirects to the external IdP logout URL for SSO.
 */
export function UserMenu({ identity }: UserMenuProps) {
  const [isPending, startTransition] = useTransition();
  const initial = identity.username.charAt(0).toUpperCase();

  const handleLogout = () => {
    startTransition(async () => {
      if (identity.logoutUrl.startsWith("http")) {
        window.location.href = identity.logoutUrl;
      } else {
        await logoutUser();
      }
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full border">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary font-bold text-primary-foreground">{initial}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{identity.username}</p>
            <p className="text-xs leading-none text-muted-foreground">{identity.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Roles
        </DropdownMenuLabel>
        <div className="flex flex-wrap gap-1 px-2 py-1.5">
          {identity.groups.map((group) => (
            <span
              key={group}
              className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10"
            >
              <ShieldCheck className="mr-1 h-3 w-3" />
              {group}
            </span>
          ))}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleLogout}
          disabled={isPending}
          className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-600"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>{isPending ? "Signing out..." : "Sign out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
