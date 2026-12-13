// src/features/learning/learning-tasks/components/LearningTaskRow.tsx
/** One task on the list: tick it, open it for details, or remove it. */
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { LearningTask } from "../types";
import { TaskDetails } from "./TaskDetails";

interface LearningTaskRowProps {
  task: LearningTask;
  onToggle: () => void;
  onRemove: () => void;
}

export function LearningTaskRow({ task, onToggle, onRemove }: LearningTaskRowProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex min-h-14 items-center gap-2 px-2">
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
          <Checkbox
            checked={task.done}
            onCheckedChange={onToggle}
            aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
          />
        </label>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${open ? "Collapse" : "Expand"} ${task.title}`}
          className="flex min-h-12 flex-1 items-center gap-2 rounded px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn(
              "flex-1 text-sm font-semibold",
              task.done ? "text-muted-foreground line-through" : "text-foreground",
              !open && "sm:truncate",
            )}
          >
            {task.title}
          </span>
          {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
        </button>
        <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-8" onClick={onRemove} aria-label={`Delete "${task.title}"`}>
          <Trash2 className="text-muted-foreground" />
        </Button>
      </div>
      {open ? (
        <div className="border-t p-4">
          <TaskDetails task={task} />
        </div>
      ) : null}
    </div>
  );
}
