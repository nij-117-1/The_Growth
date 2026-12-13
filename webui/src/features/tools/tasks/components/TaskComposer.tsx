// src/features/tools/tasks/components/TaskComposer.tsx
/**
 * Quick-add bar. Date, priority, and project options appear once the user
 * has focused the field or started typing.
 */
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { TaskStore } from "../hooks/useTasks";
import { createTask, dueDateOptions, PRIORITY_OPTIONS } from "../lib/tasks";
import type { TaskPriority } from "../types";
import { ChoiceChips } from "./Chips";

export function TaskComposer({ store }: { store: TaskStore }) {
  const [title, setTitle] = useState("");
  const [focused, setFocused] = useState(false);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [priority, setPriority] = useState<TaskPriority>(4);
  const [projectId, setProjectId] = useState<string | null>(null);

  const activeProject = store.projects.some((project) => project.id === projectId) ? projectId : null;
  const canAdd = title.trim().length > 0;
  const showOptions = focused || canAdd;

  function add() {
    if (!canAdd) return;
    store.addTask(createTask({ title, dueDate, priority, projectId: activeProject, now: new Date() }));
    setTitle("");
  }

  return (
    <Card>
      <CardContent className="space-y-3">
        {showOptions ? (
          <div className="space-y-3">
            <ChoiceChips
              options={dueDateOptions(new Date())}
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
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onFocus={() => setFocused(true)}
            maxLength={200}
            placeholder="Add a task…"
            aria-label="New task"
            className="h-11 md:h-8"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0 md:size-8" disabled={!canAdd} aria-label="Add task">
            <Plus />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
