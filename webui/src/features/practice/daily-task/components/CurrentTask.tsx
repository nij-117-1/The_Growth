/** The task chosen for today: steps, then how it felt, then done or skipped. */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FEELS, LIMITS, type DailyTask, type Feel } from "../types";
import { TaskDetails } from "./TaskDetails";
import { buttonClass, cardClass, choiceClass } from "./shared";

interface Props {
  task: DailyTask;
  busy: boolean;
  onFinish: (status: "done" | "skipped", feel: Feel | null, note: string) => void;
}

export function CurrentTask({ task, busy, onFinish }: Props) {
  const [feel, setFeel] = useState<Feel | null>(null);
  const [note, setNote] = useState("");

  return (
    <section aria-label="Today's task" className={`${cardClass} space-y-4 border-primary`}>
      <div>
        <p className="text-sm text-muted-foreground">Today&apos;s task · about {task.minutes} min</p>
        <h2 className="text-lg font-semibold break-words">{task.title}</h2>
      </div>
      <TaskDetails task={task} />

      <fieldset disabled={busy} className="space-y-2 border-t border-border pt-4">
        <legend className="sr-only">How it went</legend>
        <p className="text-sm font-medium">How did it feel?</p>
        <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
          {FEELS.map((f) => (
            <label key={f} className={choiceClass}>
              <input type="radio" name="feel" value={f} checked={feel === f} onChange={() => setFeel(f)} className="sr-only" />
              {f}
            </label>
          ))}
        </div>
        <label htmlFor="task-note" className="block text-sm font-medium">
          Note (optional)
        </label>
        <Textarea id="task-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={LIMITS.note} rows={2} />
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="lg" className={buttonClass} disabled={busy || !feel} onClick={() => onFinish("done", feel, note)}>
          Done
        </Button>
        <Button type="button" variant="ghost" className={buttonClass} disabled={busy} onClick={() => onFinish("skipped", null, note)}>
          Skip today
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {feel ? `Done saves ${task.minutes} minutes to your Practice Log.` : "Choose how it felt to mark it done."}
      </p>
    </section>
  );
}
