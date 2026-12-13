// src/features/learning/learning-tasks/components/CandidateRow.tsx
/** One generated task with a checkbox to keep it. Open the row to read its details before choosing. */
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { GuideTask } from "../types";
import { TaskDetails } from "./TaskDetails";

interface CandidateRowProps {
  task: GuideTask;
  selected: boolean;
  onToggle: () => void;
}

export function CandidateRow({ task, selected, onToggle }: CandidateRowProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", selected && "border-primary")}>
      <div className="flex min-h-14 items-center gap-2 px-2">
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
          <Checkbox
            checked={selected}
            onCheckedChange={onToggle}
            aria-label={selected ? `Drop "${task.title}"` : `Keep "${task.title}"`}
          />
        </label>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${open ? "Collapse" : "Expand"} ${task.title}`}
          className="flex min-h-12 flex-1 items-center gap-2 rounded px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className={cn("flex-1 text-sm font-semibold", !open && "line-clamp-2")}>{task.title}</span>
          {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
        </button>
      </div>
      {open ? (
        <div className="border-t p-4">
          <TaskDetails task={task} />
        </div>
      ) : null}
    </div>
  );
}
