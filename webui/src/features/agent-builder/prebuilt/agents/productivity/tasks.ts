/** Task and reminder tools. Writes go through the same operations and locks as the pages. */
import type { Tool } from "@mastra/core/tools";
import { z } from "zod";
import { skillProjectId } from "@/features/skill-workspace/lib/board";
import { withLock } from "@/features/tools/tasks/lib/lock";
import { normalizeNamedItems } from "@/features/tools/tasks/lib/named-items";
import { shiftReminder } from "@/features/tools/tasks/lib/recurrence";
import { applyTaskOp, type TaskOp } from "@/features/tools/tasks/lib/task-ops";
import { newId } from "@/features/tools/tasks/lib/ids";
import { scopeHref } from "@/features/tools/tasks/lib/scope";
import {
  createTask,
  normalizeTasks,
  searchTasks,
  sortOpenTasks,
  toggleTaskCompletion,
  VIEW_LABELS,
} from "@/features/tools/tasks/lib/tasks";
import type { Label, Project, Task, TaskDocument, TaskPriority } from "@/features/tools/tasks/types";
import { describeRepeat } from "./reminder-text";
import {
  MAX_REMINDERS,
  normalizeReminders,
  REMINDERS_NAMESPACE,
  validateReminderInput,
  type ReminderInput,
} from "@/features/tools/reminders/lib/validate";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { readTool, writeTool } from "../../define";
import { clip, dateInput, requireDate, todayKey } from "./shared";

function toDocument(value: unknown): TaskDocument {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    tasks: normalizeTasks(raw.tasks),
    projects: normalizeNamedItems<Project>(raw.projects),
    labels: normalizeNamedItems<Label>(raw.labels),
  };
}

const readDocument = async (username: string) => toDocument(await readUserData<unknown>(username, "tasks", {}));

/** One change under the same per-user lock as the Tasks actions, plus the file lock. */
async function changeTasks(username: string, plan: (doc: TaskDocument) => TaskOp): Promise<void> {
  await withLock(username, () =>
    updateUserData<unknown>(username, "tasks", {}, (stored) => {
      const doc = toDocument(stored);
      return applyTaskOp(doc, plan(doc));
    }),
  );
}

function findTask(doc: TaskDocument, id: string): Task {
  const task = doc.tasks.find((item) => item.id === id);
  if (!task) throw new Error("No task has that id. Call tasks_list first.");
  return task;
}

function findProject(doc: TaskDocument, name: string): Project {
  const project = doc.projects.find((item) => item.name.toLowerCase() === name.trim().toLowerCase());
  if (!project) {
    const names = doc.projects.map((item) => item.name).join(", ") || "none";
    throw new Error(`No project is called "${name}". Projects: ${names}.`);
  }
  return project;
}

const priorityInput = z.number().int().min(1).max(4).describe("1 urgent, 2 high, 3 medium, 4 normal.");

export function taskTools(username: string): Record<string, Tool> {
  return {
    tasks_list: readTool({
      id: "tasks_list",
      description: "List tasks with their ids, plus the project names.",
      input: z.object({
        view: z.enum(["open", "today", "overdue", "completed"]).optional().describe("Default open. today includes overdue."),
        search: z.string().optional().describe("Text to find in title, notes or subtasks."),
      }),
      run: async ({ view = "open", search = "" }) => {
        const doc = await readDocument(username);
        const today = todayKey();
        const found = searchTasks(doc.tasks, search);
        const open = sortOpenTasks(found.filter((task) => !task.completed));
        const list =
          view === "completed"
            ? found.filter((task) => task.completed).sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
            : view === "today"
              ? open.filter((task) => task.dueDate !== null && task.dueDate <= today)
              : view === "overdue"
                ? open.filter((task) => task.dueDate !== null && task.dueDate < today)
                : open;
        return {
          total: list.length,
          tasks: list.slice(0, 40).map((task) => ({
            id: task.id,
            title: clip(task.title, 200),
            due: task.dueDate,
            priority: task.priority,
            project: doc.projects.find((item) => item.id === task.projectId)?.name,
            repeats: task.recurrence === "none" ? undefined : task.recurrence,
            notes: task.notes ? clip(task.notes, 200) : undefined,
            completed: task.completed || undefined,
          })),
          projects: doc.projects.slice(0, 40).map((item) => item.name),
        };
      },
    }),
    tasks_add: writeTool({
      id: "tasks_add",
      description: "Add a task.",
      input: z.object({
        title: z.string().trim().min(1).max(500),
        due: dateInput.optional(),
        priority: priorityInput.optional(),
        project: z.string().optional().describe("Name of an existing project."),
        notes: z.string().max(2000).optional(),
        repeat: z.enum(["daily", "weekly", "monthly", "yearly"]).optional().describe("Needs a due date."),
      }),
      run: async ({ title, due, priority, project, notes, repeat }) => {
        const dueDate = due ? requireDate(due) : null;
        if (repeat && !dueDate) throw new Error("A repeating task needs a due date.");
        await changeTasks(username, (doc) => {
          const task = createTask({
            title,
            dueDate,
            priority: (priority ?? 4) as TaskPriority,
            projectId: project ? findProject(doc, project).id : null,
          });
          return { type: "taskAdd", task: { ...task, notes: notes ?? "", recurrence: repeat ?? "none" } };
        });
        return { message: `Added task "${title}"${dueDate ? `, due ${dueDate}` : ""}.`, link: "/tasks" };
      },
    }),
    tasks_update: writeTool({
      id: "tasks_update",
      description: "Change or reschedule a task. Only the fields you give are changed.",
      input: z.object({
        id: z.string().describe("Task id from tasks_list."),
        title: z.string().trim().min(1).max(500).optional(),
        due: z.string().optional().describe("New day as YYYY-MM-DD, or none to remove the date."),
        priority: priorityInput.optional(),
        project: z.string().optional().describe("Existing project name, or none to remove."),
        notes: z.string().max(2000).optional().describe("Replaces the notes."),
      }),
      run: async ({ id, title, due, priority, project, notes }) => {
        let name = "";
        await changeTasks(username, (doc) => {
          const task = findTask(doc, id);
          name = title ?? task.title;
          const patch: Partial<Task> = { updatedAt: new Date().toISOString() };
          if (title) patch.title = title;
          if (notes !== undefined) patch.notes = notes;
          if (priority) patch.priority = priority as TaskPriority;
          if (project) patch.projectId = project.toLowerCase() === "none" ? null : findProject(doc, project).id;
          if (due) {
            patch.dueDate = due.toLowerCase() === "none" ? null : requireDate(due);
            // A reminder keeps its distance from the due date.
            if (patch.dueDate && task.dueDate && task.reminderAt) {
              patch.reminderAt = shiftReminder(task.reminderAt, task.dueDate, patch.dueDate);
            }
          }
          return { type: "taskPatch", id, patch };
        });
        return { message: `Updated task "${name}".`, link: "/tasks" };
      },
    }),
    tasks_complete: writeTool({
      id: "tasks_complete",
      description: "Complete an open task. A repeating task moves to its next date.",
      input: z.object({ id: z.string().describe("Task id from tasks_list.") }),
      run: async ({ id }) => {
        let message = "";
        await changeTasks(username, (doc) => {
          const task = findTask(doc, id);
          if (task.completed) throw new Error("That task is already completed.");
          const after = toggleTaskCompletion(task, todayKey());
          message = after.completed
            ? `Completed "${task.title}".`
            : `Completed "${task.title}" for now. Next due ${after.dueDate}.`;
          return { type: "taskPatch", id, patch: after };
        });
        return { message, link: "/tasks" };
      },
    }),
    tasks_get: readTool({
      id: "tasks_get",
      description: "Read one task in full: notes, steps, project, labels, due date and repeat.",
      input: z.object({ id: z.string().describe("Task id from tasks_list.") }),
      run: async ({ id }) => {
        const doc = await readDocument(username);
        const task = findTask(doc, id);
        return {
          id: task.id,
          title: clip(task.title, 500),
          status: task.completed ? "completed" : "open",
          due: task.dueDate ?? undefined,
          priority: task.priority,
          project: doc.projects.find((item) => item.id === task.projectId)?.name,
          labels: doc.labels.filter((item) => task.labelIds.includes(item.id)).map((item) => item.name),
          repeats: task.recurrence === "none" ? undefined : task.recurrence,
          notes: task.notes ? clip(task.notes, 1000) : undefined,
          steps: task.subtasks.map((item) => ({ id: item.id, title: clip(item.title, 200), done: item.completed })),
        };
      },
    }),
    tasks_subtask_add: writeTool({
      id: "tasks_subtask_add",
      description: "Add a step under a task.",
      input: z.object({
        id: z.string().describe("Task id from tasks_list."),
        title: z.string().trim().min(1).max(200),
      }),
      run: async ({ id, title }) => {
        let name = "";
        await changeTasks(username, (doc) => {
          const task = findTask(doc, id);
          name = task.title;
          return {
            type: "taskPatch",
            id,
            patch: {
              subtasks: [...task.subtasks, { id: newId(), title, completed: false }],
              updatedAt: new Date().toISOString(),
            },
          };
        });
        return { message: `Added step "${title}" to "${name}".`, link: "/tasks" };
      },
    }),
    projects_create: writeTool({
      id: "projects_create",
      description: "Create a project to group tasks under.",
      input: z.object({ name: z.string().trim().min(1).max(80) }),
      run: async ({ name }) => {
        await changeTasks(username, (doc) => {
          if (doc.projects.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
            throw new Error(`A project called "${name}" already exists.`);
          }
          return { type: "projectSave", project: { id: newId(), name, createdAt: new Date().toISOString() } };
        });
        return { message: `Created project "${name}".`, link: "/tasks" };
      },
    }),
    tasks_open: readTool({
      id: "tasks_open",
      description:
        "Show the user one of their task views (Inbox, Today, Upcoming, Board, Calendar, Focus, Completed), or one project by name. Use it when they ask to see or switch to a list.",
      input: z.object({
        view: z.enum(["inbox", "today", "upcoming", "board", "calendar", "focus", "completed"]).optional(),
        project: z.string().optional().describe("Existing project name. Takes precedence over view."),
      }),
      run: async ({ view = "inbox", project }) => {
        if (project) {
          const found = findProject(await readDocument(username), project);
          return {
            message: `Opening project "${found.name}".`,
            navigate: scopeHref({ view: "inbox", projectId: found.id, labelId: null }),
          };
        }
        return {
          message: `Opening ${VIEW_LABELS[view]}.`,
          navigate: scopeHref({ view, projectId: null, labelId: null }),
        };
      },
    }),
    ...reminderTools(username),
  };
}

const WEEKDAY_HELP = "Days as digits, 0 Sunday to 6 Saturday, for example 12345 for Monday to Friday.";
const unitInput = z.enum(["minutes", "hours", "days"]);
const toWeekdays = (value: string) => (value.match(/[0-6]/g) ?? []).map(Number);

function checked(input: ReminderInput) {
  const result = validateReminderInput(input);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function reminderTools(username: string): Record<string, Tool> {
  return {
    reminders_list: readTool({
      id: "reminders_list",
      description: "List repeating reminders with their ids.",
      input: z.object({}),
      run: async () => {
        const list = normalizeReminders(await readUserData<unknown>(username, REMINDERS_NAMESPACE, []));
        return {
          reminders: list.map((item) => ({ id: item.id, name: item.name, repeat: describeRepeat(item), enabled: item.enabled })),
        };
      },
    }),
    reminders_add: writeTool({
      id: "reminders_add",
      description: "Add a repeating reminder. It alerts while the app is open in the browser.",
      input: z.object({
        name: z.string().trim().min(1).max(80),
        every: z.number().int().describe("Repeat every this many units."),
        unit: unitInput,
        window_start: z.string().optional().describe("HH:mm, default 09:00."),
        window_end: z.string().optional().describe("HH:mm, default 21:00."),
        weekdays: z.string().optional().describe(`${WEEKDAY_HELP} Default every day.`),
      }),
      run: async (input) => {
        const value = checked({
          name: input.name,
          every: String(input.every),
          unit: input.unit,
          windowStart: input.window_start ?? "09:00",
          windowEnd: input.window_end ?? "21:00",
          weekdays: toWeekdays(input.weekdays ?? "0123456"),
        });
        await updateUserData<unknown>(username, REMINDERS_NAMESPACE, [], (stored) => {
          const current = normalizeReminders(stored);
          if (current.length >= MAX_REMINDERS) throw new Error(`The limit is ${MAX_REMINDERS} reminders.`);
          return [...current, { ...value, id: crypto.randomUUID(), enabled: true, createdAt: new Date().toISOString() }];
        });
        return { message: `Added reminder "${value.name}" (${describeRepeat(value)}).`, link: "/tasks/reminders" };
      },
    }),
    reminders_update: writeTool({
      id: "reminders_update",
      description: "Reschedule, rename, pause or resume a reminder. Only the fields you give are changed.",
      input: z.object({
        id: z.string().describe("Reminder id from reminders_list."),
        name: z.string().trim().min(1).max(80).optional(),
        every: z.number().int().optional(),
        unit: unitInput.optional(),
        window_start: z.string().optional().describe("HH:mm"),
        window_end: z.string().optional().describe("HH:mm"),
        weekdays: z.string().optional().describe(WEEKDAY_HELP),
        enabled: z.boolean().optional().describe("false pauses it."),
      }),
      run: async (input) => {
        let message = "";
        await updateUserData<unknown>(username, REMINDERS_NAMESPACE, [], (stored) => {
          const current = normalizeReminders(stored);
          const old = current.find((item) => item.id === input.id);
          if (!old) throw new Error("No reminder has that id. Call reminders_list first.");
          const value = checked({
            name: input.name ?? old.name,
            every: String(input.every ?? old.every),
            unit: input.unit ?? old.unit,
            windowStart: input.window_start ?? old.windowStart,
            windowEnd: input.window_end ?? old.windowEnd,
            weekdays: input.weekdays === undefined ? old.weekdays : toWeekdays(input.weekdays),
          });
          const next = { ...old, ...value, enabled: input.enabled ?? old.enabled };
          message = `Updated reminder "${next.name}" (${describeRepeat(next)}${next.enabled ? "" : ", paused"}).`;
          return current.map((item) => (item.id === old.id ? next : item));
        });
        return { message, link: "/tasks/reminders" };
      },
    }),
  };
}

/** The tasks of one skill only: the same project its board's Tasks box shows. */
export function skillTaskTools(username: string, subjectId: string, skillName: string): Record<string, Tool> {
  const projectId = skillProjectId(subjectId);
  return {
    coach_tasks_list: readTool({
      id: "coach_tasks_list",
      description: "The learner's tasks for this skill: open ones, and the last few completed.",
      input: z.object({}),
      run: async () => {
        const mine = (await readDocument(username)).tasks.filter((task) => task.projectId === projectId);
        const view = (task: Task) => ({ title: clip(task.title, 200), due: task.dueDate, completedAt: task.completedAt ?? undefined });
        return {
          open: sortOpenTasks(mine.filter((task) => !task.completed)).slice(0, 30).map(view),
          completed: mine
            .filter((task) => task.completed)
            .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
            .slice(0, 10)
            .map(view),
        };
      },
    }),
    coach_task_add: writeTool({
      id: "coach_task_add",
      description: "Add a practice task for this skill. It appears on the skill's board.",
      input: z.object({ title: z.string().trim().min(1).max(500), due: dateInput.optional() }),
      run: async ({ title, due }) => {
        const dueDate = due ? requireDate(due) : null;
        // Made with the first task, and renamed if the skill was renamed since, as the board does.
        await changeTasks(username, (doc) => {
          const existing = doc.projects.find((item) => item.id === projectId);
          return { type: "projectSave", project: { id: projectId, name: skillName, createdAt: existing?.createdAt ?? new Date().toISOString() } };
        });
        await changeTasks(username, () => ({ type: "taskAdd", task: createTask({ title, dueDate, priority: 4, projectId }) }));
        return { message: `Added task "${title}"${dueDate ? `, due ${dueDate}` : ""}.`, link: "/tasks" };
      },
    }),
  };
}
