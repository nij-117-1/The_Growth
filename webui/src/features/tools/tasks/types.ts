// src/features/tools/tasks/types.ts

/** 1 is the most urgent, 4 is the default. */
export type TaskPriority = 1 | 2 | 3 | 4;

/** The built-in lists. Board and Calendar show the open tasks in another shape; Focus is a timer. */
export type TaskView = "inbox" | "today" | "upcoming" | "board" | "calendar" | "focus" | "completed";

export type Recurrence = "none" | "daily" | "weekly" | "monthly" | "yearly";

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface NamedItem {
  id: string;
  name: string;
  createdAt: string;
}

export type Project = NamedItem;
export type Label = NamedItem;

/** Links a task to a to-do line in a note ("- [ ] text ^t-key"). */
export interface TaskSource {
  type: "note";
  /** Root-relative path of the note, such as "Projects/Plan.md". */
  path: string;
  key: string;
  /** The line text at the last sync, used to tell which side was edited. */
  text: string;
  /** The box state at the last sync, used to tell which side was ticked. */
  checked: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  /** Local calendar day as YYYY-MM-DD, or null when no date is set. */
  dueDate: string | null;
  priority: TaskPriority;
  projectId: string | null;
  labelIds: string[];
  subtasks: Subtask[];
  recurrence: Recurrence;
  /** Local reminder time as an ISO string, or null when no reminder is set. */
  reminderAt: string | null;
  completed: boolean;
  completedAt: string | null;
  /** When a repeating task last finished a round. It stays open, so completedAt cannot hold this. */
  lastDoneAt?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Set when the task was created from a to-do line in a note. */
  source?: TaskSource;
  /** Set when the task mirrors a Topic of the Day topic. Its completion follows the topic. */
  topicId?: string;
}

export type TaskPatch = Partial<Omit<Task, "id" | "createdAt" | "completed" | "completedAt">>;

/** Which tasks a view shows. A null project or label means "any". */
export interface TaskFilter {
  view: TaskView;
  projectId: string | null;
  labelId: string | null;
}

/** Everything the Task Manager stores for one user. Saved server-side as one document. */
export interface TaskDocument {
  tasks: Task[];
  projects: Project[];
  labels: Label[];
}
