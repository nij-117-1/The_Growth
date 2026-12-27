// src/features/utilities/rss/components/RssTabs.tsx
/**
 * Route-based tab bar switching between the RSS Viewer and Manager pages.
 * Highlights the active route using usePathname; used inside the shared
 * RSS layout so both pages offer one-click navigation between them.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutGrid, Settings2 } from "lucide-react";

const TABS = [
  { href: "/utilities/rss/viewer", label: "Viewer", icon: LayoutGrid },
  { href: "/utilities/rss/manager", label: "Manager", icon: Settings2 },
] as const;

export function RssTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="RSS feed views"
      className="inline-flex items-center gap-1 rounded-xl border bg-muted/50 p-1 max-sm:flex max-sm:min-w-0 max-sm:flex-1"
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm max-sm:flex-1 max-sm:justify-center max-sm:px-2 sm:min-h-8 sm:px-3 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
