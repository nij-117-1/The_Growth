// src/features/tools/tasks/components/TasksList.tsx
/**
 * The task list for the current scope (a view, a project, or a label). The sidebar
 * chooses the scope; this list handles search and sort.
 */
"use client";

import { Check, CalendarDays, Inbox, Search, Sun, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import type { TaskStore } from "../hooks/useTasks";
import type { TaskScope } from "../lib/scope";
import { filterTasks, searchTasks, SORT_LABELS, sortTasks, type TaskSort } from "../lib/tasks";
import type { Task, TaskView } from "../types";
import { TaskRow } from "./TaskRow";

const SORTS = Object.keys(SORT_LABELS) as TaskSort[];
export const SEARCH_ID = "task-search";

const VIEW_ICONS: Record<TaskView, LucideIcon> = {
  inbox: Inbox,
  today: Sun,
  upcoming: CalendarDays,
  completed: Check,
};

const EMPTY_TEXT: Record<TaskView, string> = {
  inbox: "Your inbox is clear. Add a task to get started.",
  today: "Nothing due today. Enjoy the free time.",
  upcoming: "No upcoming tasks. Give a task a date to see it here.",
  completed: "Completed tasks will show up here.",
};

interface TasksListProps {
  store: TaskStore;
  today: string;
  scope: TaskScope;
  query: string;
  sort: TaskSort;
  onQueryChange: (query: string) => void;
  onSortChange: (sort: TaskSort) => void;
  onOpen: (id: string) => void;
  onToggle: (task: Task) => void;
}

export function TasksList({ store, today, scope, query, sort, onQueryChange, onSortChange, onOpen, onToggle }: TasksListProps) {
  const projectNames = new Map(store.projects.map((project) => [project.id, project.name]));
  const labelNames = new Map(store.labels.map((label) => [label.id, label.name]));

  const inScope = filterTasks(store.tasks, scope, today);
  const searched = searchTasks(inScope, query);
  const visible = scope.view === "completed" ? searched : sortTasks(searched, sort);

  const EmptyIcon = VIEW_ICONS[scope.view];
  const scoped = Boolean(scope.projectId || scope.labelId);
  let emptyText: string;
  if (!store.loaded) emptyText = "Loading tasks…";
  else if (query.trim()) emptyText = `No tasks match “${query.trim()}”.`;
  else if (scoped) emptyText = "No open tasks here yet. Add one with the box above.";
  else emptyText = EMPTY_TEXT[scope.view];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor={SEARCH_ID} className="sr-only">Search tasks</label>
          <VoiceInput
            id={SEARCH_ID}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search tasks (press / to focus)"
            className="h-11 pl-9 md:h-8"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="shrink-0">Sort</span>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value as TaskSort)}
            disabled={scope.view === "completed"}
            className="h-11 flex-1 rounded-md border bg-background px-3 text-sm text-foreground md:h-8 sm:flex-none"
          >
            {SORTS.map((option) => (
              <option key={option} value={option}>
                {SORT_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <EmptyIcon className="size-5 text-muted-foreground" />
          </div>
          <p role="status" className="max-w-sm text-sm text-muted-foreground">
            {emptyText}
          </p>
        </div>
      ) : (
        <Card className="divide-y overflow-hidden p-0">
          {visible.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              today={today}
              projectName={task.projectId ? projectNames.get(task.projectId) ?? null : null}
              labelNames={task.labelIds.map((id) => labelNames.get(id)).filter((name): name is string => Boolean(name))}
              onOpen={() => onOpen(task.id)}
              onToggle={() => onToggle(task)}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
