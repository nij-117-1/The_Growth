// src/features/navigation/components/AreaLinks.tsx
/**
 * Desktop navbar links to each area, with the current area marked.
 * Hidden below xl; phones use the drawer instead.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isAreaCurrent, visibleAreaLinks } from "../lib/area-links";

export function AreaLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Areas" className="hidden min-w-0 items-center gap-0.5 xl:flex">
      {visibleAreaLinks(isAdmin).map((link) => {
        const current = isAreaCurrent(pathname, link);
        return (
          <Link
            key={link.key}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-md px-2.5 text-sm font-medium transition-colors",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring",
              current
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
