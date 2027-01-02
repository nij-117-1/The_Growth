"use client";

/**
 * The Tasks tab on a skill: the tasks in this skill's project, and nothing else. It uses the same
 * store as /tasks, so a task added or ticked in either place shows in both.
 */
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { skillProjectId } from "@/features/skill-workspace/lib/board";
import { useTasks } from "@/features/tools/tasks/hooks/useTasks";
import { createTask, sortOpenTasks } from "@/features/tools/tasks/lib/tasks";
import type { Task } from "@/features/tools/tasks/types";
import { CARD } from "./skill-ui";

export function SkillTasksTab({ skillId, skillName }: { skillId: string; skillName: string }) {
  const store = useTasks();
  const [title, setTitle] = useState("");
  const [showDone, setShowDone] = useState(false);
  const projectId = skillProjectId(skillId);

  if (store.loadError) {
    return (
      <div role="alert" className={`${CARD} space-y-2 text-sm`}>
        <p>Tasks could not be loaded. Nothing has been changed.</p>
        <Button variant="outline" className="h-11 sm:h-9" onClick={store.retry}>Try again</Button>
      </div>
    );
  }
  if (!store.loaded) return <p role="status" className="text-sm text-muted-foreground">Loading tasks…</p>;

  const mine = store.tasks.filter((task) => task.projectId === projectId);
  const open = sortOpenTasks(mine.filter((task) => !task.completed));
  const done = mine.filter((task) => task.completed).sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));

  function add() {
    const text = title.trim();
    if (!text) return;
    const project = store.projects.find((item) => item.id === projectId);
    // The project is made with the first task if it is missing, and renamed if the skill was renamed.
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

  return (
    <section aria-label="Tasks for this skill" className={`${CARD} space-y-3`}>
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
        <p className="text-sm text-muted-foreground">No open tasks for {skillName}. Add the next thing to do, such as “Practise for 15 minutes”.</p>
      ) : (
        <ul className="divide-y divide-border">
          {open.map((task) => (
            <li key={task.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm sm:min-h-9">
                <Checkbox checked={false} onCheckedChange={() => complete(task)} />
                <span className="min-w-0 break-words">{task.title}</span>
                {task.dueDate && <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">{task.dueDate}</span>}
              </label>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <div className="space-y-2">
          <button type="button" className="min-h-11 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground sm:min-h-9" aria-expanded={showDone} onClick={() => setShowDone((value) => !value)}>
            {showDone ? "Hide" : "Show"} {done.length} done
          </button>
          {showDone && (
            <ul className="divide-y divide-border">
              {done.map((task) => (
                <li key={task.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted-foreground sm:min-h-9">
                    <Checkbox checked onCheckedChange={() => store.toggleTask(task.id)} />
                    <span className="min-w-0 break-words line-through">{task.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {store.saveStatus.state === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {store.saveStatus.error} <button type="button" className="underline" onClick={store.retrySave}>Retry</button>
        </p>
      )}

      <Link href={`/tasks?project=${encodeURIComponent(projectId)}`} className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground sm:min-h-9">
        Open in Tasks
      </Link>
    </section>
  );
}
