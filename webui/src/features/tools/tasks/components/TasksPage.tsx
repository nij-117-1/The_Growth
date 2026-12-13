// src/features/tools/tasks/components/TasksPage.tsx
/**
 * Task Manager screen. Switches between the task list, one task's editor, and
 * the projects and labels manager.
 */
"use client";

import { useState } from "react";
import { useTasks } from "../hooks/useTasks";
import { useReminderSync } from "../hooks/useReminderSync";
import { dateKey } from "../lib/dates";
import { ManageLists } from "./ManageLists";
import { TaskComposer } from "./TaskComposer";
import { TaskEditor } from "./TaskEditor";
import { TasksList } from "./TasksList";

export function TasksPage() {
  const store = useTasks();
  useReminderSync(store.tasks, store.loaded);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [managing, setManaging] = useState(false);
  const selected = store.tasks.find((task) => task.id === selectedId) ?? null;
  const today = dateKey(new Date());

  let body: React.ReactNode;
  if (managing) {
    body = <ManageLists store={store} onBack={() => setManaging(false)} />;
  } else if (selected) {
    body = (
      <TaskEditor
        key={selected.id}
        task={selected}
        projects={store.projects}
        labels={store.labels}
        onBack={() => setSelectedId(null)}
        onSave={(patch) => store.updateTask(selected.id, patch)}
        onToggle={() => store.toggleTask(selected.id)}
        onDelete={() => {
          store.removeTask(selected.id);
          setSelectedId(null);
        }}
      />
    );
  } else {
    body = (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Task Manager</h1>
        <TaskComposer store={store} />
        <TasksList store={store} today={today} onOpen={setSelectedId} onManage={() => setManaging(true)} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 md:p-6">
      {store.error ? <p role="alert" className="text-sm text-destructive">{store.error}</p> : null}
      {store.loaded ? body : <p className="text-sm text-muted-foreground">Loading tasks…</p>}
    </div>
  );
}
