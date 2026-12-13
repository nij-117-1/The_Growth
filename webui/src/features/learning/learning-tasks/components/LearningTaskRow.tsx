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
        <Checkbox
          checked={task.done}
          onCheckedChange={onToggle}
          aria-label={task.done ? `Mark "${task.title}" not done` : `Mark "${task.title}" done`}
          className="mx-1"
        />
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${open ? "Collapse" : "Expand"} ${task.title}`}
          className="flex min-h-12 flex-1 items-center gap-2 px-1 text-left"
        >
          <span
            className={cn(
              "flex-1 text-sm font-semibold",
              task.done ? "text-muted-foreground line-through" : "text-foreground",
              !open && "truncate",
            )}
          >
            {task.title}
          </span>
          {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
        </button>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} aria-label={`Delete "${task.title}"`}>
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
