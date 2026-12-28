// src/features/navigation/components/AreaLinks.tsx
/**
 * Desktop navbar links to each area, with the current area marked.
 * Primary areas (see area-links.ts) stay in the bar; pinned pages and the rest sit
 * in a "More" menu. The "More" trigger is marked current when one of its areas is open.
 * Hidden below xl, where the drawer replaces it.
 */
"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { usePins } from "../hooks/usePins";
import { isAdminHref } from "../lib/pins";
import { groupAreas, isAreaCurrent, visibleAreaLinks, type AreaLink } from "../lib/area-links";

const linkBase =
  "inline-flex h-9 items-center whitespace-nowrap rounded-md px-2 text-sm 2xl:px-2.5 font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The underline marks the current area without relying on colour. */
const CURRENT = "bg-accent font-semibold text-accent-foreground shadow-[inset_0_-2px_0_var(--primary)]";

function linkClass(current: boolean) {
  return cn(
    linkBase,
    current ? CURRENT : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
  );
}

export function AreaLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const links = visibleAreaLinks(isAdmin);
  const primary = links.filter((link) => link.primary);
  const overflow: AreaLink[] = links.filter((link) => !link.primary);
  const { pins } = usePins();
  const pinned = pins.filter((pin) => isAdmin || !isAdminHref(pin.href));
  const overflowCurrent = overflow.some((link) => isAreaCurrent(pathname, link));

  return (
    <nav aria-label="Areas" className="hidden min-w-0 items-center gap-0.5 xl:flex">
      {primary.map((link) => {
        const current = isAreaCurrent(pathname, link);
        return (
          <Link key={link.key} href={link.href} aria-current={current ? "page" : undefined} className={linkClass(current)}>
            {link.label}
          </Link>
        );
      })}

      {overflow.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={cn(
                "h-9 gap-1 px-2 text-sm font-medium 2xl:px-2.5",
                overflowCurrent ? CURRENT : "text-muted-foreground hover:text-foreground"
              )}
            >
              More
              <span className="sr-only"> areas</span>
              <ChevronDown className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[70dvh] w-56 overflow-y-auto">
            {pinned.length > 0 && (
              <>
                <DropdownMenuLabel>Pinned</DropdownMenuLabel>
                {pinned.map((pin) => (
                  <DropdownMenuItem key={pin.href} asChild>
                    <Link href={pin.href} className="flex cursor-pointer items-center gap-2 py-2">
                      <Star className="size-4 fill-current text-primary" aria-hidden="true" />
                      <span className="truncate">{pin.title}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}
            {groupAreas(overflow).map((group, index) => (
              <Fragment key={group.name}>
                {index > 0 && <DropdownMenuSeparator />}
                <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">{group.name}</DropdownMenuLabel>
                {group.links.map((link) => {
                  const current = isAreaCurrent(pathname, link);
                  return (
                    <DropdownMenuItem key={link.key} asChild>
                      <Link
                        href={link.href}
                        aria-current={current ? "page" : undefined}
                        className={cn("flex cursor-pointer items-center gap-2 py-2", current && "bg-accent font-semibold")}
                      >
                        <link.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                        {link.label}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}
