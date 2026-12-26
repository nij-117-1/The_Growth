"use client";

/**
 * The skill's view of the main Tasks app: tasks in the skill's project only. It uses the same
 * store as /tasks, so both always show the same tasks.
 */
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { TaskStore } from "@/features/tools/tasks/hooks/useTasks";
import { createTask } from "@/features/tools/tasks/lib/tasks";
import type { Task } from "@/features/tools/tasks/types";
import { skillProjectId } from "../lib/board";

const SHOWN = 6;

export function TasksBox({ store, subjectId, skillName }: { store: TaskStore; subjectId: string; skillName: string }) {
  const [title, setTitle] = useState("");
  const projectId = skillProjectId(subjectId);
  const mine = store.tasks.filter((task) => task.projectId === projectId);
  const open = mine.filter((task) => !task.completed);
  const done = mine.length - open.length;
  const hasProject = store.projects.some((project) => project.id === projectId);

  function add() {
    const text = title.trim();
    if (!text || !store.loaded) return;
    const project = store.projects.find((item) => item.id === projectId);
    // Made with the first task, and renamed if the skill was renamed since.
    if (project?.name !== skillName) store.renameOrAddProject(projectId, skillName);
    store.addTask(createTask({ title: text, dueDate: null, priority: 4, projectId }));
    setTitle("");
  }

  function complete(task: Task) {
    store.toggleTask(task.id);
    toast.success(`Done: ${task.title}`, {
      action: {
        label: "Undo",
        onClick: () => {
          // A repeating task stays open and moves on, so its old dates are put back instead.
          if (task.recurrence === "none") store.toggleTask(task.id);
          else store.updateTask(task.id, { dueDate: task.dueDate, reminderAt: task.reminderAt, subtasks: task.subtasks, lastDoneAt: task.lastDoneAt ?? null });
        },
      },
    });
  }

  if (store.loadError) {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p>Tasks could not be loaded. Nothing has been changed.</p>
        <Button variant="outline" className="h-11 sm:h-9" onClick={store.retry}>Try again</Button>
      </div>
    );
  }
  if (!store.loaded) return <p role="status" className="text-sm text-muted-foreground">Loading tasks…</p>;

  return (
    <div className="flex flex-1 flex-col gap-2">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={500} aria-label={`New task for ${skillName}`} placeholder="Add a task" className="h-11 sm:h-9" />
        <Button type="submit" variant="outline" className="h-11 sm:h-9" disabled={!title.trim()}>Add</Button>
      </form>
      {open.length === 0 ? (
        <p className="text-sm text-muted-foreground">No open tasks. Add the next thing to do, such as “Practise for 15 minutes”.</p>
      ) : (
        <ul>
          {open.slice(0, SHOWN).map((task) => (
            <li key={task.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:min-h-8">
                <Checkbox checked={false} onCheckedChange={() => complete(task)} />
                <span className="min-w-0 break-words">{task.title}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {store.saveStatus.state === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {store.saveStatus.error} <button type="button" className="underline" onClick={store.retrySave}>Retry</button>
        </p>
      )}
      <Link href={hasProject ? `/tasks?project=${encodeURIComponent(projectId)}` : "/tasks"} className="mt-auto inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground sm:min-h-8">
        {open.length > SHOWN ? `${open.length - SHOWN} more in Tasks` : "Open in Tasks"}
        {done > 0 && ` · ${done} done`}
      </Link>
    </div>
  );
}
