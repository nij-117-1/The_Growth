// src/features/tools/tasks/lib/scope.ts
/**
 * The list the user is looking at: a view (Inbox, Today...), or one project or label.
 * It lives in the URL (?view=today, ?project=<id>, ?label=<id>) so links, refresh and
 * the back button keep the user's place. Client-safe.
 */
import type { Label, Project, TaskFilter, TaskView } from "../types";
import { VIEW_LABELS } from "./tasks";

export type TaskScope = TaskFilter;

const VIEWS: TaskView[] = ["inbox", "today", "upcoming", "completed"];

interface ParamReader {
  get(name: string): string | null;
}

export function scopeFromParams(
  params: ParamReader,
  projects: Pick<Project, "id">[],
  labels: Pick<Label, "id">[]
): TaskScope {
  const project = params.get("project");
  const label = params.get("label");
  const view = params.get("view") as TaskView | null;
  if (project && projects.some((item) => item.id === project)) {
    return { view: "inbox", projectId: project, labelId: null };
  }
  if (label && labels.some((item) => item.id === label)) {
    return { view: "inbox", projectId: null, labelId: label };
  }
  return { view: view && VIEWS.includes(view) ? view : "inbox", projectId: null, labelId: null };
}

/** The query string for a scope, without the leading "?". */
export function scopeQuery(scope: TaskScope): string {
  const query = new URLSearchParams();
  if (scope.projectId) query.set("project", scope.projectId);
  else if (scope.labelId) query.set("label", scope.labelId);
  else query.set("view", scope.view);
  return query.toString();
}

export function scopeHref(scope: TaskScope): string {
  return `/tasks?${scopeQuery(scope)}`;
}

export function scopeTitle(scope: TaskScope, projects: Project[], labels: Label[]): string {
  if (scope.projectId) return projects.find((item) => item.id === scope.projectId)?.name ?? "Project";
  if (scope.labelId) return `@${labels.find((item) => item.id === scope.labelId)?.name ?? "label"}`;
  return VIEW_LABELS[scope.view];
}

export function isSameScope(a: TaskScope, b: TaskScope): boolean {
  return a.view === b.view && a.projectId === b.projectId && a.labelId === b.labelId;
}
