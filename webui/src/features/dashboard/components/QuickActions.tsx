// src/features/dashboard/components/QuickActions.tsx
/**
 * Quick actions as compact whole-tile links: 2 per row from 320px,
 * 3 at sm, 4 at lg, 6 at 2xl. Titles clamp to two lines so tiles stay even.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { QUICK_ACTIONS } from "../lib/hubs";

export function QuickActions() {
  return (
    <section aria-labelledby="quick-heading">
      <h2 id="quick-heading" className="mb-3 text-lg font-semibold">
        Quick actions
      </h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 2xl:grid-cols-6">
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
