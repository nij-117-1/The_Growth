// src/features/tools/tasks/components/TasksList.tsx
/**
 * The task list for the current scope (a view, a project, or a label). The sidebar chooses
 * the scope. Search covers every task, not just this list. Select mode turns the row
 * checkboxes into selection boxes for bulk actions.
 */
"use client";

import { Check, CalendarDays, CalendarRange, Columns3, Inbox, ListChecks, Search, Sun, Timer, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { VoiceInput } from "@/features/voice";
import type { TaskStore } from "../hooks/useTasks";
import type { TaskScope } from "../lib/scope";
import { finishedToday, groupTasks, type TaskGroup } from "../lib/list-view";
import { dueDateOptions, filterTasks, isOverdue, searchTasks, SORT_LABELS, sortOpenTasks, sortTasks, type TaskSort } from "../lib/tasks";
import type { Task, TaskView } from "../types";
import { TaskRow } from "./TaskRow";

const SORTS = Object.keys(SORT_LABELS) as TaskSort[];
export const SEARCH_ID = "task-search";
export const SAMPLE_TASK = "Pay the electricity bill friday p2";

const VIEW_ICONS: Record<TaskView, LucideIcon> = {
  inbox: Inbox,
  today: Sun,
  upcoming: CalendarDays,
  board: Columns3,
  calendar: CalendarRange,
  focus: Timer,
  completed: Check,
};

const EMPTY_TEXT: Record<TaskView, string> = {
  inbox: "Your inbox is clear. Add a task to get started.",
  today: "Nothing due today. Enjoy the free time.",
  upcoming: "No upcoming tasks. Give a task a date to see it here.",
  board: "No open tasks to show on the board.",
  calendar: "No open tasks with a date to show on the calendar.",
  focus: "No open tasks to focus on. Add one in Inbox.",
  completed: "Nothing finished yet. Tick off a task and it lands here as proof of progress.",
};

interface TasksListProps {
  store: TaskStore;
  today: string;
  now: Date;
  scope: TaskScope;
  scopeLabel: string;
  query: string;
  sort: TaskSort;
  selecting: boolean;
  selectedIds: string[];
  onQueryChange: (query: string) => void;
  onSortChange: (sort: TaskSort) => void;
  onToggleSelecting: () => void;
  onToggleSelect: (id: string) => void;
  onOpen: (id: string) => void;
  onToggle: (task: Task) => void;
  onReschedule: (id: string, dueDate: string | null) => void;
  onRequestDelete: (id: string) => void;
  /** Moves these overdue tasks to today. */
  onMoveToToday: (tasks: Task[]) => void;
  /** Puts the example line in the quick-add box. */
  onTryExample: () => void;
}

export function TasksList({
  store,
  today,
  now,
  scope,
  scopeLabel,
  query,
  sort,
  selecting,
  selectedIds,
  onQueryChange,
  onSortChange,
  onToggleSelecting,
  onToggleSelect,
  onOpen,
  onToggle,
  onReschedule,
  onRequestDelete,
  onMoveToToday,
  onTryExample,
}: TasksListProps) {
  const projectNames = new Map(store.projects.map((project) => [project.id, project.name]));
  const labelNames = new Map(store.labels.map((label) => [label.id, label.name]));
  const searching = query.trim().length > 0;
  const options = dueDateOptions(now);

  // Searching looks across every view. Results list open tasks first, then completed ones.
  const base = searching ? store.tasks : filterTasks(store.tasks, scope, today);
  const searched = searchTasks(base, query);
  const ordered = searching
    ? [...sortOpenTasks(searched.filter((task) => !task.completed)), ...searched.filter((task) => task.completed)]
    : searched;
  const visible = sortTasks(ordered, sort);

  // Date sections only make sense in the default order.
  const groups: TaskGroup[] =
    !searching && sort === "smart"
      ? groupTasks(visible, scope.view, today)
      : [{ key: "all", label: null, tasks: visible, hideDate: false }];
  const overdue =
    !searching && !selecting && scope.view === "today" ? visible.filter((task) => isOverdue(task, today)) : [];
  const firstRun = store.loaded && !searching && store.tasks.length === 0 && scope.view !== "completed";
  const moveOverdue =
    overdue.length > 0 ? (
      <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => onMoveToToday(overdue)}>
        Move to today
      </Button>
    ) : null;

  const EmptyIcon = VIEW_ICONS[scope.view];
  const scoped = Boolean(scope.projectId || scope.labelId);
  // Today with tasks already finished: the empty list means "done", not "nothing planned", so say so and skip the example.
  const dayDone = scope.view === "today" && !scoped && !searching && finishedToday(store.tasks, today) > 0;
  let emptyText: string;
  if (!store.loaded) emptyText = "Loading tasks…";
  else if (searching) emptyText = `No tasks match “${query.trim()}”.`;
  else if (scoped) emptyText = "No open tasks here yet. Add one with the box above.";
  else if (dayDone) emptyText = "Everything for today is finished. Nice work.";
  else emptyText = EMPTY_TEXT[scope.view];
  const showExample = store.loaded && !searching && !dayDone && scope.view !== "completed" && visible.length === 0;

  return (
    <div className="space-y-4">
      {/* One toolbar row on every width: search, sort, and select share the line to save vertical space on phones. */}
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor={SEARCH_ID} className="sr-only">Search all tasks</label>
          <VoiceInput
            id={SEARCH_ID}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search"
            className="h-11 pl-9 md:h-8"
          />
        </div>
        <label className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
          <span className="sr-only sm:not-sr-only">Sort</span>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value as TaskSort)}
            aria-label="Sort tasks"
            className="h-11 w-24 rounded-md border bg-background px-2 text-sm sm:w-auto text-foreground md:h-8 md:px-3"
          >
            {SORTS.map((option) => (
              <option key={option} value={option}>
                {SORT_LABELS[option]}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant={selecting ? "secondary" : "outline"}
          className="h-11 min-w-11 md:h-8"
          aria-pressed={selecting}
          onClick={onToggleSelecting}
        >
          <ListChecks />
          <span className="sr-only sm:not-sr-only">{selecting ? "Done selecting" : "Select"}</span>
        </Button>
      </div>

      {searching ? (
        <p className="text-xs text-muted-foreground">
          Searching all tasks, including completed ones. Clear the search to go back to {scopeLabel}.
        </p>
      ) : null}

      {overdue.length > 0 && sort !== "smart" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-destructive">{overdue.length === 1 ? "1 task is overdue." : `${overdue.length} tasks are overdue.`}</p>
          {moveOverdue}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <EmptyIcon className="size-5 text-muted-foreground" />
          </div>
          {firstRun ? (
            <>
              <h2 className="text-base font-semibold">One calm list, so nothing slips</h2>
              <ol className="max-w-sm list-inside list-decimal space-y-1 text-left text-sm text-muted-foreground">
                <li>Capture anything the moment you think of it.</li>
                <li>Give it a date and see your plan in Today.</li>
                <li>Tick it off and watch the day fill up.</li>
              </ol>
            </>
          ) : (
            <p role="status" className="max-w-sm text-sm text-muted-foreground">
              {emptyText}
            </p>
          )}
          {searching ? (
            <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => onQueryChange("")}>
              Clear search
            </Button>
          ) : null}
          {showExample ? (
            <>
              <p className="max-w-sm text-xs text-muted-foreground">
                Write it the way you would say it, for example “{SAMPLE_TASK}”. The date and priority are read for you.
              </p>
              <Button type="button" variant="outline" className="h-11 md:h-8" onClick={onTryExample}>
                Try this example
              </Button>
            </>
          ) : null}
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.key} aria-label={group.label ?? scopeLabel} className="space-y-2">
            {group.label ? (
              <div className="flex min-h-8 items-center justify-between gap-2">
                <h2 className={cn("text-sm font-semibold", group.key === "overdue" && "text-destructive")}>
                  {group.label} <span className="font-normal text-muted-foreground tabular-nums">{group.tasks.length}</span>
                </h2>
                {group.key === "overdue" ? moveOverdue : null}
              </div>
            ) : null}
            <Card className="gap-0 divide-y overflow-hidden p-0">
              {group.tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  today={today}
                  projectName={task.projectId ? projectNames.get(task.projectId) ?? null : null}
                  labelNames={task.labelIds.map((id) => labelNames.get(id)).filter((name): name is string => Boolean(name))}
                  selecting={selecting}
                  selected={selectedIds.includes(task.id)}
                  hideDate={group.hideDate}
                  scheduleOptions={options}
                  onOpen={() => onOpen(task.id)}
                  onToggle={() => onToggle(task)}
                  onSelect={() => onToggleSelect(task.id)}
                  onReschedule={(dueDate) => onReschedule(task.id, dueDate)}
                  onDelete={() => onRequestDelete(task.id)}
                />
              ))}
            </Card>
          </section>
        ))
      )}
    </div>
  );
}
