/** What happened today after the task was marked done or skipped, with the next step. */
import Link from "next/link";
import type { DailyTask } from "../types";
import { cardClass } from "./shared";

export function FinishedTask({ task }: { task: DailyTask }) {
  if (task.status === "done") {
    return (
      <section aria-labelledby="finished-title" className={`${cardClass} space-y-2`}>
        <h2 id="finished-title" className="font-semibold">
          Done for today
        </h2>
        <p className="text-sm text-muted-foreground">
          {task.minutes} minutes are saved to your Practice Log{task.feel ? `, marked ${task.feel}` : ""}. Get new choices below if you want more, or stop here.
        </p>
        <Link
          href="/organise/practice-log"
          className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-0"
        >
          Open your Practice Log
        </Link>
      </section>
    );
  }
  return (
    <section aria-labelledby="finished-title" className={`${cardClass} space-y-2`}>
      <h2 id="finished-title" className="font-semibold">
        Skipped for today
      </h2>
      <p className="text-sm text-muted-foreground">Skipping is fine. Get new choices below, or come back tomorrow.</p>
    </section>
  );
}
