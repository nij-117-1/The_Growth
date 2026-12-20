// src/features/dashboard/components/QuickActions.tsx
/**
 * Quick actions as compact whole-tile links: 2 per row from 320px, and one row of 4 from sm.
 * The grid is sized to QUICK_ACTIONS (4 items), so a single row has no orphan tile.
 * Titles clamp to two lines so tiles stay even.
 */
import Link from "next/link";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { QUICK_ACTIONS } from "../lib/hubs";

export function QuickActions() {
  return (
    <section aria-labelledby="quick-heading">
      <h2 id="quick-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Zap className="size-5 text-muted-foreground" aria-hidden="true" />
        Quick actions
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {QUICK_ACTIONS.map((action) => (
          <li key={action.href} className="min-w-0">
            <Link
              href={action.href}
              className="group flex h-full min-h-24 flex-col gap-2 rounded-xl border border-border bg-card p-3 outline-none transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg border", action.accent)}>
                <action.icon className="size-5" aria-hidden="true" />
              </span>
              <span className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">
                {action.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
