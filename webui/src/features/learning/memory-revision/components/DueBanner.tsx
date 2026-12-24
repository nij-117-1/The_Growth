// src/features/learning/memory-revision/components/DueBanner.tsx
/**
 * "Due today (N)" entry for the Memory Revision list. Shows the queue size with a start link,
 * or an empty state with the next review time. The clock comes from the server (`queue.asOf`).
 */
import Link from "next/link";
import { CalendarCheck, Flame } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DueQueueView } from "../actions/crud";
import { formatInterval, MS_PER_DAY } from "../lib/scheduler";

export function DueBanner({ queue, totalSets }: { queue: DueQueueView; totalSets: number }) {
  if (queue.count > 0) {
    const first = queue.items[0];
    return (
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold tracking-tight">Due today ({queue.count})</h2>
              <p className="text-sm text-muted-foreground">
                {[
                  queue.count > queue.newCount ? `${queue.count - queue.newCount} to review again` : "",
                  queue.newCount > 0 ? `${queue.newCount} new` : "",
                ].filter(Boolean).join(", ")}. Most overdue first.
                {queue.deferredNew > 0 ? ` ${queue.deferredNew} more new ${queue.deferredNew === 1 ? "set waits" : "sets wait"} for tomorrow.` : ""}
              </p>
            </div>
          </div>
          <Link href={`/learning/memory-revision/${first.id}`} className={buttonVariants({ className: "h-11 sm:h-11 md:h-9" })}>
            Start review
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (totalSets === 0) return null;
  const next = queue.nextDueAt ? (Date.parse(queue.nextDueAt) - queue.asOf) / MS_PER_DAY : null;
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-4 sm:p-5">
        <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold tracking-tight">Due today (0)</h2>
          <p className="text-sm text-muted-foreground">
            Nothing due.{next !== null ? ` Next review in ${formatInterval(next)}.` : " Nothing is scheduled."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
