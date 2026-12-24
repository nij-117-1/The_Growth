// src/features/tools/tasks/components/TaskComposer.tsx
/**
 * Quick-add bar. Type a task in plain words: "Pay rent on friday p1 #Home @bills". The date,
 * priority, project, and labels are read from the text and shown as a preview before Enter.
 * The chips below the field are defaults for anything the text does not set. They start from
 * the open list, so a task added in Today or in a project shows up there.
 */
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import type { TaskStore } from "../hooks/useTasks";
import { UNDO_TOAST_MS } from "../lib/completion-toast";
import { nameKey } from "../lib/named-items";
import { parseQuickAdd } from "../lib/quick-add";
import type { TaskScope } from "../lib/scope";
import { addDays, dateKey } from "../lib/dates";
import { createTask, dueDateOptions, PRIORITY_OPTIONS } from "../lib/tasks";
import type { TaskPriority } from "../types";
import { ChoiceChips } from "./Chips";

export const QUICK_ADD_ID = "task-quick-add";

/** Names typed as #name or @name that do not match an existing project or label. */
function unknownNames(text: string, prefix: "#" | "@", existing: string[]): string[] {
  const pattern = prefix === "#" ? /(?:^|\s)#([^\s#@]+)/g : /(?:^|\s)@([^\s#@]+)/g;
  const known = new Set(existing.map(nameKey));
  const found = new Set<string>();
  for (const match of text.matchAll(pattern)) {
    const name = match[1].replace(/[.,!?;:]+$/, "");
    if (name && !known.has(nameKey(name))) found.add(name);
  }
  return [...found];
}

interface TaskComposerProps {
  store: TaskStore;
  scope: TaskScope;
  title: string;
  onTitleChange: (title: string) => void;
  onOpen: (id: string) => void;
}

/** The date a new task starts with in this list, so that it appears there. */
function defaultDueDate(scope: TaskScope): string | null {
  if (scope.view === "today") return dateKey(new Date());
  if (scope.view === "upcoming") return dateKey(addDays(new Date(), 1));
  return null;
}

/** Mount with a key per list, so the chips reset when the user changes list. */
export function TaskComposer({ store, scope, title, onTitleChange, onOpen }: TaskComposerProps) {
  const [focused, setFocused] = useState(false);
  const [dueDate, setDueDate] = useState<string | null>(() => defaultDueDate(scope));
  const [priority, setPriority] = useState<TaskPriority>(4);
  const [projectId, setProjectId] = useState<string | null>(scope.projectId);

  const activeProject = store.projects.some((project) => project.id === projectId) ? projectId : null;
  const now = new Date();
  const parsed = parseQuickAdd(title, { today: now, projects: store.projects, labels: store.labels });
  const hasText = title.trim().length > 0;
  const showOptions = focused || hasText;
  const showPreview = hasText && parsed.applied.length > 0;
  const missingProjects = unknownNames(title, "#", store.projects.map((project) => project.name));
  const missingLabels = unknownNames(title, "@", store.labels.map((label) => label.name));

  function add() {
    if (!hasText) return;
    const task = createTask({
      title: parsed.title,
      dueDate: parsed.dueDate ?? dueDate,
      priority: parsed.priority ?? priority,
      projectId: parsed.projectId ?? activeProject,
      now,
    });
    const labelIds = scope.labelId ? [...new Set([scope.labelId, ...parsed.labelIds])] : parsed.labelIds;
    store.addTask({ ...task, labelIds });
    onTitleChange("");
    // The new task may sort below the fold, so confirm it and offer a way to open it.
    toast.success(`Added “${task.title}”`, {
      duration: UNDO_TOAST_MS,
      action: { label: "Open", onClick: () => onOpen(task.id) },
    });
  }

  return (
    <Card>
      <CardContent className="space-y-3">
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
            onChange={(event) => onTitleChange(event.target.value)}
            onFocus={() => setFocused(true)}
            maxLength={200}
            placeholder="Add a task, e.g. “Call Ravi tomorrow p1 #Work”"
            aria-label="New task"
            aria-describedby={
              [showOptions ? `${QUICK_ADD_ID}-help` : null, showPreview ? `${QUICK_ADD_ID}-preview` : null].filter(Boolean).join(" ") || undefined
            }
            className="h-11 md:h-8"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0 md:size-8" disabled={!hasText} aria-label="Add task">
            <Plus />
          </Button>
        </form>

        {/* Options appear below the input, so focusing the input never pushes it down the page. */}
        {showOptions ? (
          <div className="space-y-3">
            <ChoiceChips
              label="Due date"
              options={dueDateOptions(now)}
              value={dueDate ?? "none"}
              onChange={(value) => setDueDate(value === "none" ? null : value)}
            />
            <ChoiceChips label="Priority" options={PRIORITY_OPTIONS} value={priority} onChange={setPriority} />
            {store.projects.length > 0 ? (
              <ChoiceChips
                label="Project"
                options={[{ value: "none", label: "No project" }, ...store.projects.map((p) => ({ value: p.id, label: p.name }))]}
                value={activeProject ?? "none"}
                onChange={(value) => setProjectId(value === "none" ? null : value)}
              />
            ) : null}
          </div>
        ) : null}

        {showOptions ? (
          <p id={`${QUICK_ADD_ID}-help`} className="text-xs text-muted-foreground">
            Type dates (today, tomorrow, fri, in 3 days), priority (p1 to p4), #project, and @label. Example: “Pay rent fri p1 #Home @bills”.
          </p>
        ) : null}

        {showPreview ? (
          <p id={`${QUICK_ADD_ID}-preview`} className="text-xs text-muted-foreground">
            Will add “{parsed.title}” · {parsed.applied.join(" · ")}
          </p>
        ) : null}

        {missingProjects.length > 0 || missingLabels.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {missingProjects.map((name) => (
              <Button key={`project-${name}`} type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={() => store.addProject(name)}>
                <Plus />
                Create project “{name}”
              </Button>
            ))}
            {missingLabels.map((name) => (
              <Button key={`label-${name}`} type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={() => store.addLabel(name)}>
                <Plus />
                Create label “@{name}”
              </Button>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
