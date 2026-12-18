// src/features/tools/tasks/components/TasksList.tsx
/**
 * Task list. Shows the views with counts, an optional filter by project and
 * label, and the tasks in the chosen view.
 */
"use client";

import { useState } from "react";
import { CalendarDays, Check, Inbox, Search, Sun, Tags, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { VoiceInput } from "@/features/voice";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TaskStore } from "../hooks/useTasks";
import { filterTasks, searchTasks, SORT_LABELS, sortTasks, VIEW_LABELS, type TaskSort } from "../lib/tasks";
import type { TaskView } from "../types";
import { ChoiceChips, ToggleChip } from "./Chips";
import { TaskRow } from "./TaskRow";

const VIEWS: TaskView[] = ["inbox", "today", "upcoming", "completed"];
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
  onOpen: (id: string) => void;
  onManage: () => void;
}

export function TasksList({ store, today, onOpen, onManage }: TasksListProps) {
  const [view, setView] = useState<TaskView>("inbox");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [labelFilter, setLabelFilter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<TaskSort>("smart");

  const projectNames = new Map(store.projects.map((project) => [project.id, project.name]));
  const labelNames = new Map(store.labels.map((label) => [label.id, label.name]));
  const activeProject = store.projects.some((project) => project.id === projectFilter) ? projectFilter : null;
  const activeLabel = store.labels.some((label) => label.id === labelFilter) ? labelFilter : null;
  const scope = { projectId: activeProject, labelId: activeLabel };

  const countFor = (item: TaskView) =>
    store.loaded ? filterTasks(store.tasks, { view: item, ...scope }, today).length : 0;
  const inView = filterTasks(store.tasks, { view, ...scope }, today);
  const searched = searchTasks(inView, query);
  const visible = view === "completed" ? searched : sortTasks(searched, sort);
  const filterSummary =
    [activeProject ? projectNames.get(activeProject) : null, activeLabel ? `#${labelNames.get(activeLabel)}` : null]
      .filter(Boolean)
      .join(" · ") || "No filters";
  const emptyText = !store.loaded
    ? "Loading tasks…"
    : query.trim()
      ? `No tasks match “${query.trim()}”.`
      : activeProject || activeLabel
        ? "No tasks match these filters."
        : EMPTY_TEXT[view];
  const EmptyIcon = VIEW_ICONS[view];

  return (
    <div className="space-y-4">
      <Tabs value={view} onValueChange={(value) => setView(value as TaskView)}>
        <TabsList className="grid !h-auto w-full grid-cols-4">
          {VIEWS.map((item) => (
            <TabsTrigger key={item} value={item} aria-label={`${VIEW_LABELS[item]}, ${countFor(item)} tasks`} className="min-h-12 flex-col py-1.5">
              <span className="text-base font-semibold">{countFor(item)}</span>
              <span className="text-xs">{VIEW_LABELS[item]}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor={SEARCH_ID} className="sr-only">Search tasks</label>
          <VoiceInput
            id={SEARCH_ID}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks (press / to focus)"
            className="h-11 pl-9 md:h-8"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="shrink-0">Sort</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as TaskSort)}
            disabled={view === "completed"}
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">{filterSummary}</span>
        <Button type="button" variant="outline" className="h-11 sm:h-8" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
          Filter &amp; organize
        </Button>
      </div>

      {filtersOpen ? (
        <Card>
          <CardContent className="space-y-4">
            {store.projects.length > 0 ? (
              <div className="grid gap-2">
                <span className="text-sm font-semibold">Project</span>
                <ChoiceChips
                  options={[{ value: "all", label: "All" }, ...store.projects.map((p) => ({ value: p.id, label: p.name }))]}
                  value={activeProject ?? "all"}
                  onChange={(value) => setProjectFilter(value === "all" ? null : value)}
                />
              </div>
            ) : null}
            {store.labels.length > 0 ? (
              <div className="grid gap-2">
                <span className="text-sm font-semibold">Label</span>
                <div className="flex flex-wrap gap-2">
                  <ToggleChip label="Any" selected={activeLabel === null} onClick={() => setLabelFilter(null)} />
                  {store.labels.map((label) => (
                    <ToggleChip
                      key={label.id}
                      label={`#${label.name}`}
                      selected={activeLabel === label.id}
                      onClick={() => setLabelFilter(label.id)}
                    />
                  ))}
                </div>
              </div>
            ) : null}
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={onManage}>
              <Tags className="size-4" />
              Manage projects &amp; labels
            </Button>
          </CardContent>
        </Card>
      ) : null}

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
              onToggle={() => store.toggleTask(task.id)}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
