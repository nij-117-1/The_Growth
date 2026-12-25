/** The last tasks given, with repeat, harder and easier. */
import { Button } from "@/components/ui/button";
import type { DailyTask, Direction } from "../types";
import { TaskDetails } from "./TaskDetails";
import { cardClass } from "./shared";

interface Props {
  history: DailyTask[];
  today: string;
  busy: boolean;
  onRepeat: (task: DailyTask) => void;
  onAdjust: (task: DailyTask, direction: Direction) => void;
}

function statusText(task: DailyTask, today: string): string {
  if (task.status === "done") return task.feel ? `Done, felt ${task.feel}` : "Done";
  if (task.status === "skipped") return "Skipped";
  return task.date === today ? "To do today" : "Not done";
}

export function TaskHistory({ history, today, busy, onRepeat, onAdjust }: Props) {
  return (
    <section aria-labelledby="history-title" className={`${cardClass} space-y-3`}>
      <h2 id="history-title" className="font-semibold">
        Last 5 tasks
      </h2>
      {history.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing yet. The tasks you choose appear here.</p>
      ) : (
        <ul className="divide-y divide-border">
          {history.map((task) => (
            <li key={task.id} className="space-y-2 py-3">
              <details>
                <summary className="min-h-11 cursor-pointer rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                  <span className="text-sm font-medium break-words">{task.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {task.date} · {statusText(task, today)}
                  </span>
                </summary>
                <div className="space-y-2 pt-2">
                  <TaskDetails task={task} />
                  {task.note ? <p className="text-sm text-muted-foreground">Your note: {task.note}</p> : null}
                </div>
              </details>
              <div className="flex flex-wrap gap-2">
                {task.status === "open" && task.date === today ? null : (
                  <Button type="button" variant="outline" className="h-11 sm:h-8" disabled={busy} onClick={() => onRepeat(task)}>
                    Repeat
                  </Button>
                )}
                <Button type="button" variant="ghost" className="h-11 sm:h-8" disabled={busy} onClick={() => onAdjust(task, "easier")}>
                  Easier
                </Button>
                <Button type="button" variant="ghost" className="h-11 sm:h-8" disabled={busy} onClick={() => onAdjust(task, "harder")}>
                  Harder
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
