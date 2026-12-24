// src/features/learning/memory/components/MemoryTabs.tsx
/** Tab bar of the Memory app. Tabs are links, so each one keeps its own URL and the back button works. */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { activeMemoryTab, MEMORY_TABS } from "../lib/tabs";

export function MemoryTabs() {
  const active = activeMemoryTab(usePathname());
  return (
    <nav aria-label="Memory" className="mx-auto mb-4 w-full max-w-5xl border-b border-border">
      <ul className="flex flex-wrap gap-1 max-md:grid max-md:grid-cols-2">
        {MEMORY_TABS.map((tab) => (
          <li key={tab.id}>
            <Link
              href={tab.href}
              aria-current={tab.id === active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-center border-b-2 px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:min-h-9",
                tab.id === active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
