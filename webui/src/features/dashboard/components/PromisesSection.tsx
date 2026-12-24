// src/features/dashboard/components/PromisesSection.tsx
/**
 * Dashboard card: the first few open goals and promises, with a link into Promise Land.
 * Server component. The data is loaded by the dashboard page for the signed-in user.
 */
import Link from "next/link";
import { ArrowRight, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDueDate } from "@/features/tools/tasks/lib/tasks";
import { KIND_LABELS } from "@/features/promise-land/lib/promises";
import type { PromiseItem } from "@/features/promise-land/types";

interface PromisesSectionProps {
  open: PromiseItem[];
  doneCount: number;
  today: string;
  limit?: number;
}

export function PromisesSection({ open, doneCount, today, limit = 5 }: PromisesSectionProps) {
  const shown = open.slice(0, limit);
  const hidden = open.length - shown.length;

  return (
    <section aria-labelledby="promises-heading" className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="promises-heading" className="flex items-center gap-2 text-lg font-semibold">
          <Target className="size-5 text-primary" aria-hidden="true" />
          Goals and promises
        </h2>
        <Link
          href="/tasks/promise-land"
          className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
        >
          Open Promise Land
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {doneCount > 0
            ? `All ${doneCount} done. Add a new goal in Promise Land when you are ready.`
            : "No goals or promises yet. Write one in Promise Land and draw from it when you need focus."}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((item) => {
            const overdue = item.dueDate !== null && item.dueDate < today;
            return (
              <li key={item.id} className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-border/70 px-3 py-2">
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

      {hidden > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          and {hidden} more in{" "}
          <Link href="/tasks/promise-land" className="font-medium text-primary underline-offset-4 hover:underline">
            Promise Land
          </Link>
        </p>
      )}
    </section>
  );
}
