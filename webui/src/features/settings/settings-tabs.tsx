"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface SettingsTabStatus {
  /** The AI tab shows a mark when no default complex model is set. */
  aiNeedsSetup: boolean;
  /** Quest mode's current state, shown beside its tab. */
  quest: "On" | "Off";
}

const TABS = [
  { href: "/settings/account", label: "Account" },
  { href: "/settings/ai", label: "AI and speech" },
  { href: "/settings/quest", label: "Quest mode" },
] as const;

/** Section switcher for settings. Status marks say what needs attention without opening each tab. */
export function SettingsTabs({ status }: { status: SettingsTabStatus }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Settings" className="mx-auto mb-6 flex max-w-3xl gap-1 border-b border-border">
      {TABS.map((tab) => {
        const current = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
            {tab.href === "/settings/ai" && status.aiNeedsSetup && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-foreground">
                <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
                <span className="sr-only sm:not-sr-only">Set up</span>
              </span>
            )}
            {tab.href === "/settings/quest" && (
              <span className="text-xs font-normal text-muted-foreground">
                <span className="sr-only sm:not-sr-only">Quest system: </span>
                {status.quest}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
