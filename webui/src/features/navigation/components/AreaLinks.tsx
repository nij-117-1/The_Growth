// src/features/navigation/components/AreaLinks.tsx
/**
 * Desktop navbar links to each area, with the current area marked.
 * Daily areas stay in the bar; the rest sit in a "More" menu so the bar fits
 * at 1280px. The "More" trigger is marked current when one of its areas is open.
 * Hidden below xl, where the drawer replaces it.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { isAreaCurrent, visibleAreaLinks, type AreaLink } from "../lib/area-links";

/** Areas shown directly in the bar. Everything else goes under "More". */
const PRIMARY_AREA_KEYS = new Set(["dashboard", "growth", "learning", "practice", "linguistic", "tools", "notes", "tasks", "chat", "gym", "path"]);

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
  const primary = links.filter((link) => PRIMARY_AREA_KEYS.has(link.key));
  const overflow: AreaLink[] = links.filter((link) => !PRIMARY_AREA_KEYS.has(link.key));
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
          <DropdownMenuContent align="start" className="w-56">
            {overflow.map((link) => {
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
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}
