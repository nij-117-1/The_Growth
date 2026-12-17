// src/features/tools/tasks/components/TasksPage.tsx
/**
 * Task Manager screen. Switches between the task list, one task's editor, and
 * the projects and labels manager.
 */
"use client";

import { useEffect, useState } from "react";
import { useTasks } from "../hooks/useTasks";
import { useReminderSync } from "../hooks/useReminderSync";
import { dateKey } from "../lib/dates";
import { ManageLists } from "./ManageLists";
import { QUICK_ADD_ID, TaskComposer } from "./TaskComposer";
import { TaskEditor } from "./TaskEditor";
import { SEARCH_ID, TasksList } from "./TasksList";

/** Shortcuts: "n" adds a task, "/" searches. They are ignored while the user is typing somewhere. */
function useTaskShortcuts() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const typing =
        !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing) return;
      if (event.key === "n") {
        event.preventDefault();
        document.getElementById(QUICK_ADD_ID)?.focus();
      } else if (event.key === "/") {
        event.preventDefault();
        document.getElementById(SEARCH_ID)?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export function TasksPage() {
  const store = useTasks();
  useTaskShortcuts();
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
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            Press <kbd className="rounded border px-1 text-xs">n</kbd> to add a task or <kbd className="rounded border px-1 text-xs">/</kbd> to search.
          </p>
        </header>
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
