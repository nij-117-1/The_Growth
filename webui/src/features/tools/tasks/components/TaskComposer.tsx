// src/features/tools/tasks/components/TaskComposer.tsx
/**
 * Quick-add bar. Type a task in plain words: "Pay rent on friday p1 #Home @bills". The date,
 * priority, project, and labels are read from the text and shown as a preview before Enter.
 * The chips below the field are defaults for anything the text does not set.
 */
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import type { TaskStore } from "../hooks/useTasks";
import { parseQuickAdd } from "../lib/quick-add";
import { createTask, dueDateOptions, PRIORITY_OPTIONS } from "../lib/tasks";
import type { TaskPriority } from "../types";
import { ChoiceChips } from "./Chips";

export const QUICK_ADD_ID = "task-quick-add";

export function TaskComposer({ store, onOpen }: { store: TaskStore; onOpen: (id: string) => void }) {
  const [title, setTitle] = useState("");
  const [focused, setFocused] = useState(false);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [priority, setPriority] = useState<TaskPriority>(4);
  const [projectId, setProjectId] = useState<string | null>(null);

  const activeProject = store.projects.some((project) => project.id === projectId) ? projectId : null;
  const now = new Date();
  const parsed = parseQuickAdd(title, { today: now, projects: store.projects, labels: store.labels });
  const hasText = title.trim().length > 0;
  const showOptions = focused || hasText;
  const showPreview = hasText && parsed.applied.length > 0;

  function add() {
    if (!hasText) return;
    const task = createTask({
      title: parsed.title,
      dueDate: parsed.dueDate ?? dueDate,
      priority: parsed.priority ?? priority,
      projectId: parsed.projectId ?? activeProject,
      now,
    });
    store.addTask({ ...task, labelIds: parsed.labelIds });
    setTitle("");
    // The new task may sort below the fold, so confirm it and offer a way to open it.
    toast.success(`Added “${task.title}”`, {
      action: { label: "Open", onClick: () => onOpen(task.id) },
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3">
        {showOptions ? (
          <div className="space-y-3">
            <ChoiceChips
              options={dueDateOptions(now)}
              value={dueDate ?? "none"}
              onChange={(value) => setDueDate(value === "none" ? null : value)}
            />
            <ChoiceChips options={PRIORITY_OPTIONS} value={priority} onChange={setPriority} />
            {store.projects.length > 0 ? (
              <ChoiceChips
                options={[{ value: "none", label: "No project" }, ...store.projects.map((p) => ({ value: p.id, label: p.name }))]}
                value={activeProject ?? "none"}
                onChange={(value) => setProjectId(value === "none" ? null : value)}
              />
            ) : null}
          </div>
        ) : null}

        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <VoiceInput wrapperClassName="min-w-0 flex-1"
            id={QUICK_ADD_ID}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onFocus={() => setFocused(true)}
            maxLength={200}
            placeholder="Add a task, e.g. “Call Ravi tomorrow p1 #Work”"
            aria-label="New task"
            aria-describedby={showPreview ? `${QUICK_ADD_ID}-preview` : undefined}
            className="h-11 md:h-8"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0 md:size-8" disabled={!hasText} aria-label="Add task">
            <Plus />
          </Button>
        </form>

        {showPreview ? (
          <p id={`${QUICK_ADD_ID}-preview`} className="text-xs text-muted-foreground">
            Will add “{parsed.title}” · {parsed.applied.join(" · ")}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
