// src/features/dashboard/components/PromisesSection.tsx
/**
 * Dashboard card: one random open promise, then the first few open goals and promises, with a link to Promises.
 * Server component. The data is loaded by the dashboard page for the signed-in user.
 */
import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDueDate } from "@/features/tools/tasks/lib/tasks";
import { KIND_LABELS } from "@/features/promise-land/lib/promises";
import type { PromiseItem } from "@/features/promise-land/types";
import { RandomPromise } from "./RandomPromise";

interface PromisesSectionProps {
  open: PromiseItem[];
  doneCount: number;
  today: string;
  limit?: number;
}

/** Phones list fewer rows, to keep the dashboard short. */
const PHONE_ROWS = 3;

function MoreLine({ count, className }: { count: number; className: string }) {
  if (count <= 0) return null;
  return (
    <p className={`mt-3 text-sm text-muted-foreground ${className}`}>
      and {count} more in{" "}
      <Link href="/tasks/promises" className="font-medium text-primary underline-offset-4 hover:underline pointer-coarse:py-3.5">
        Promises
      </Link>
    </p>
  );
}

export function PromisesSection({ open, doneCount, today, limit = 5 }: PromisesSectionProps) {
  const shown = open.slice(0, limit);
  const hidden = open.length - shown.length;
  const phoneHidden = open.length - Math.min(shown.length, PHONE_ROWS);

  return (
    <section aria-labelledby="promises-heading" className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="promises-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Target className="size-5 text-primary" aria-hidden="true" />
          Goals and promises
        </h2>
        <Link
          href="/tasks/promises"
          className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-sm:min-w-11 max-sm:shrink-0 max-sm:justify-end sm:min-h-8 sm:pointer-coarse:min-h-11"
        >
          <span>
            Open<span className="max-sm:sr-only"> Promises</span>
          </span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <RandomPromise open={open} today={today} />

      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {doneCount > 0
            ? `All ${doneCount} done. Add a new goal on the Promises page when you are ready.`
            : "No goals or promises yet. Write one on the Promises page, for example “Run 5 km by June”, and draw from it when you need focus."}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((item) => {
            const overdue = item.dueDate !== null && item.dueDate < today;
            return (
              <li key={item.id} className="flex max-sm:[&:nth-child(n+4)]:hidden min-w-0 items-start justify-between gap-3 rounded-xl border border-border/70 px-3 py-2">
                <span className="min-w-0 flex-1 break-words text-sm font-medium leading-snug">{item.text}</span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <Badge variant={item.kind === "promise" ? "secondary" : "outline"}>{KIND_LABELS[item.kind]}</Badge>
                  {item.dueDate && (
                    <span className={overdue ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>
                      {formatDueDate(item.dueDate, today)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <MoreLine count={phoneHidden} className="sm:hidden" />
      <MoreLine count={hidden} className="max-sm:hidden" />
    </section>
  );
}
