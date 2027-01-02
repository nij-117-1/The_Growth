// src/features/tools/tasks/components/TaskComposer.tsx
/**
 * Quick-add bar. Type a task in plain words: "Pay rent on friday p1 #Home @bills". The pills under
 * the field show what will be saved: they fill in from the text, and picking from one overrides it.
 * Anything neither sets comes from the open list, so a task added in Today or a project shows up there.
 * Enter adds; Shift+Enter adds and opens the task for notes, subtasks, and a reminder.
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
import { MAX_PASTED_TASKS, splitPastedList } from "../lib/list-view";
import { nameKey } from "../lib/named-items";
import { buildQuickTask, resolveFields, type TaskPicks } from "../lib/composer";
import { parseQuickAdd } from "../lib/quick-add";
import type { TaskScope } from "../lib/scope";
import { dateKey } from "../lib/dates";
import { TaskPills } from "./TaskPills";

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
  /** The day a task gets when nothing else sets one, so it appears in the open view. */
  defaultDueDate: string | null;
  title: string;
  onTitleChange: (title: string) => void;
  onOpen: (id: string) => void;
}

/** Mount with a key per list, so the chips reset when the user changes list. */
export function TaskComposer({ store, scope, defaultDueDate, title, onTitleChange, onOpen }: TaskComposerProps) {
  const [focused, setFocused] = useState(false);
  /** Lines from a pasted list, waiting for the user to confirm. */
  const [pasted, setPasted] = useState<string[] | null>(null);
  /** What the user chose on the pills. Cleared after each add, so nothing carries over unseen. */
  const [picks, setPicks] = useState<TaskPicks>({});

  const now = new Date();
  const context = { today: now, projects: store.projects, labels: store.labels, repeats: true };
  const parsed = parseQuickAdd(title, context);
  const defaults: TaskPicks = {
    dueDate: defaultDueDate,
    projectId: scope.projectId,
    labelIds: scope.labelId ? [scope.labelId] : [],
  };
  const fields = resolveFields(parsed, picks, defaults, now);
  const hasText = title.trim().length > 0;
  const showOptions = focused || hasText || Object.keys(picks).length > 0;
  const missingProjects = unknownNames(title, "#", store.projects.map((project) => project.name));
  const missingLabels = unknownNames(title, "@", store.labels.map((label) => label.name));

  function addPasted() {
    if (!pasted) return;
    // Each line's own words win here; the pills fill the gaps.
    const tasks = pasted.map((text) => {
      const line = parseQuickAdd(text, context);
      return buildQuickTask(line.title, resolveFields(line, {}, { ...defaults, ...picks }, now), now);
    });
    // Added last to first, so the list keeps the pasted order.
    [...tasks].reverse().forEach((task) => store.addTask(task));
    setPasted(null);
    setPicks({});
    toast.success(`Added ${tasks.length} tasks`, {
      duration: UNDO_TOAST_MS,
      action: { label: "Undo", onClick: () => tasks.forEach((task) => store.removeTask(task.id)) },
    });
  }

  function add(openAfter = false) {
    if (!hasText) return;
    const task = buildQuickTask(parsed.title, fields, now);
    store.addTask(task);
    onTitleChange("");
    setPicks({});
    if (openAfter) {
      onOpen(task.id);
      return;
    }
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
            onKeyDown={(event) => {
              if (event.key === "Enter" && event.shiftKey) {
                event.preventDefault();
                add(true);
                return;
              }
              if (event.key !== "Escape") return;
              setFocused(false);
              event.currentTarget.blur();
            }}
            onPaste={(event) => {
              const lines = splitPastedList(event.clipboardData.getData("text"));
              if (lines.length < 2) return;
              event.preventDefault();
              setPasted(lines.slice(0, MAX_PASTED_TASKS));
            }}
            enterKeyHint="done"
            maxLength={200}
            placeholder="Add a task…"
            aria-label="New task"
            aria-describedby={`${QUICK_ADD_ID}-help`}
            className="h-11 md:h-8"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0 md:size-8" disabled={!hasText} aria-label="Add task">
            <Plus />
          </Button>
        </form>

        {pasted ? (
          <div className="space-y-2 rounded-lg border p-3">
            <p role="status" className="text-sm font-medium">
              Add these {pasted.length} lines as separate tasks?{pasted.length === MAX_PASTED_TASKS ? ` Only the first ${MAX_PASTED_TASKS} are taken.` : ""}
            </p>
            <ul className="max-h-40 list-inside list-disc overflow-y-auto text-sm break-words text-muted-foreground" tabIndex={0} aria-label="Pasted lines">
              {pasted.map((line, index) => (
                <li key={`${index}-${line}`}>{line}</li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Button type="button" className="h-11 md:h-8" onClick={addPasted}>
                Add {pasted.length} tasks
              </Button>
              <Button type="button" variant="ghost" className="h-11 md:h-8" onClick={() => setPasted(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}

        {/* Below the input, so focusing it never pushes it down the page. */}
        {showOptions ? (
          <div className="space-y-2">
            <TaskPills
              fields={fields}
              projects={store.projects}
              labels={store.labels}
              today={dateKey(now)}
              now={now}
              onPick={(next) => setPicks((prev) => ({ ...prev, ...next }))}
            />
            {hasText ? (
              <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-muted-foreground">
                <p role="status" className="min-w-0 break-words">
                  Saves as “{parsed.title}”
                </p>
                <Button type="button" variant="link" className="h-11 px-0 text-xs md:h-8" onClick={() => add(true)}>
                  Add and edit details
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Always visible, so phone users see the syntax without focusing the field first. */}
        <p id={`${QUICK_ADD_ID}-help`} className="text-xs text-muted-foreground">
          Try “Pay rent on fri p1 every month”. Add #project or @label, or paste a list to add several.
        </p>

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
