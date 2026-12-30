// src/features/admin-console/status-list.tsx
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { StatusItem, StatusTone } from "./status";

// The text value always says the state, so colour is never the only signal.
const DOT: Record<StatusTone, string> = {
  on: "bg-primary",
  off: "bg-muted-foreground",
  attention: "bg-destructive",
};

export function StatusList({ items, label, className }: { items: StatusItem[]; label: string; className?: string }) {
  return (
    <dl aria-label={label} className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border border-border bg-card p-4">
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", DOT[item.tone])} />
            {item.label}
          </dt>
          <dd className="mt-1 font-medium text-foreground">{item.value}</dd>
          {item.detail && <dd className="mt-1 text-sm text-muted-foreground">{item.detail}</dd>}
          {item.action && (
            <dd className="mt-2">
              <Link
                href={item.action.href}
                className="inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
              >
                {item.action.label}
              </Link>
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
