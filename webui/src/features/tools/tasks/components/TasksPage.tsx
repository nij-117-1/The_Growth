// src/features/tools/tasks/components/TasksPage.tsx
/**
 * Tasks list screen. The sidebar (TasksWorkspace) picks the view, project or label
 * through the URL. This page shows that list, one task's editor (?task=<id>), or the
 * manage screen. Opening a task is a URL change, so Back and refresh keep the user's place.
 */
"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { useTaskStore } from "../context/tasks-store-context";
import { toastCompleted } from "../lib/completion-toast";
import { addDays, dateKey } from "../lib/dates";
import { scopeFromParams, scopeHref, scopeQuery, scopeTitle } from "../lib/scope";
import { toggleTaskCompletion, type TaskSort } from "../lib/tasks";
import type { Task } from "../types";
import { BulkBar } from "./BulkBar";
import { ConfirmDialog } from "./ConfirmDialog";
import { ManageLists } from "./ManageLists";
import { QUICK_ADD_ID, TaskComposer } from "./TaskComposer";
import { TaskEditor } from "./TaskEditor";
import { SEARCH_ID, TasksList } from "./TasksList";

/** Shortcuts: "n" adds a task, "/" searches. They are ignored while the user is typing somewhere. */
function useTaskShortcuts() {
  const router = useRouter();
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const typing =
        !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing) return;
      if (event.key === "n") {
        event.preventDefault();
        const composer = document.getElementById(QUICK_ADD_ID);
        if (composer) composer.focus();
        else router.push(`/tasks?new=${Date.now()}`);
      } else if (event.key === "/") {
        event.preventDefault();
        document.getElementById(SEARCH_ID)?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);
}

export function TasksPage() {
  const store = useTaskStore();
  const router = useRouter();
  const params = useSearchParams();
  useTaskShortcuts();

  const scope = scopeFromParams(params, store.projects, store.labels);
  const scopeKey = scopeQuery(scope);
  const managing = params.get("manage") === "1";
  const newNonce = params.get("new");
  const searchNonce = params.get("search");
  const taskId = params.get("task");
  const selected = taskId ? (store.tasks.find((task) => task.id === taskId) ?? null) : null;
  const now = new Date();
  const today = dateKey(now);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<TaskSort>("smart");
  /** Bulk selection. It belongs to one list (scopeKey), so it resets when the user changes list. */
  const [bulk, setBulk] = useState<{ key: string; ids: string[] } | null>(null);
  /** Task ids waiting for delete confirmation. */
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const bulkActive = bulk !== null && bulk.key === scopeKey && !selected && !managing;
  const selectedIds = bulkActive && bulk ? bulk.ids : [];

  useEffect(() => {
    if (newNonce) document.getElementById(QUICK_ADD_ID)?.focus();
  }, [newNonce]);

  useEffect(() => {
    if (searchNonce) document.getElementById(SEARCH_ID)?.focus();
  }, [searchNonce]);

  function openTask(id: string) {
    setBulk(null);
    router.push(`/tasks?${scopeKey}&task=${encodeURIComponent(id)}`);
  }

  function closeTask() {
    router.push(scopeHref(scope));
  }

  /** Completes or reopens a task. A completion offers an Undo that restores the previous state. */
  function toggleWithUndo(task: Task) {
    if (task.completed) {
      store.toggleTask(task.id);
      return;
    }
    const after = toggleTaskCompletion(task, today);
    store.toggleTask(task.id);
    toastCompleted(task, after, today, () => {
      if (task.recurrence === "none") store.toggleTask(task.id);
      else store.updateTask(task.id, { dueDate: task.dueDate, reminderAt: task.reminderAt, subtasks: task.subtasks });
    });
  }

  function reschedule(ids: string[], dueDate: string | null) {
    for (const id of ids) store.updateTask(id, { dueDate });
  }

  function confirmDelete() {
    if (!deleting) return;
    for (const id of deleting) store.removeTask(id);
    setBulk((prev) => (prev ? { ...prev, ids: prev.ids.filter((id) => !deleting.includes(id)) } : prev));
    setDeleting(null);
  }

  const selectedTasks = store.tasks.filter((task) => selectedIds.includes(task.id));
  const bulkMarkDone = !selectedTasks.every((task) => task.completed);

  function completeSelected() {
    let changed = 0;
    for (const task of selectedTasks) {
      if (task.completed !== bulkMarkDone) {
        store.toggleTask(task.id);
        changed += 1;
      }
    }
    toast.success(`${changed} ${changed === 1 ? "task" : "tasks"} ${bulkMarkDone ? "completed" : "reopened"}`);
    setBulk(null);
  }

  const pageTitle = managing ? "Manage projects & labels" : selected ? selected.title : scopeTitle(scope, store.projects, store.labels);

  let content: React.ReactNode;
  if (store.loadError) {
    content = (
      <div role="alert" className="mx-auto flex w-full max-w-md flex-col items-start gap-3 rounded-md border p-4">
        <p className="text-sm">Your tasks could not be loaded: {store.loadError}</p>
        <p className="text-sm text-muted-foreground">Nothing has been changed. Try again to see your list.</p>
        <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={store.retry}>
          Try again
        </Button>
      </div>
    );
  } else if (!store.loaded) {
    // Skeleton with the same shape as the composer and the list, so nothing jumps when it loads.
    content = (
      <div role="status" aria-live="polite" className="mx-auto w-full max-w-3xl space-y-4">
        <span className="sr-only">Loading tasks…</span>
        <Skeleton className="h-11 w-full" />
        <Card className="divide-y overflow-hidden p-0" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center gap-3 px-4 py-3.5">
              <Skeleton className="size-4 shrink-0 rounded-sm" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </Card>
      </div>
    );
  } else if (managing) {
    content = <ManageLists store={store} onBack={() => router.push(scopeHref(scope))} />;
  } else if (selected) {
    content = (
      <TaskEditor
        key={selected.id}
        task={selected}
        projects={store.projects}
        labels={store.labels}
        saveStatus={store.saveStatus}
        onRetrySave={store.retrySave}
        onBack={closeTask}
        onSave={(patch) => store.updateTask(selected.id, patch)}
        onToggle={() => toggleWithUndo(selected)}
        onDelete={() => {
          store.removeTask(selected.id);
          closeTask();
        }}
      />
    );
  } else {
    content = (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{scopeTitle(scope, store.projects, store.labels)}</h1>
          <p className="hidden text-sm text-muted-foreground md:block">
            Press <kbd className="rounded border px-1 text-xs">n</kbd> to add a task or <kbd className="rounded border px-1 text-xs">/</kbd> to search.
          </p>
        </header>
        <TaskComposer store={store} onOpen={openTask} />
        {bulkActive ? (
          <BulkBar
            count={selectedTasks.length}
            markDone={bulkMarkDone}
            options={[
              { value: "today", label: "Today", dueDate: today },
              { value: "tomorrow", label: "Tomorrow", dueDate: dateKey(addDays(now, 1)) },
              { value: "next-week", label: "Next week", dueDate: dateKey(addDays(now, 7)) },
              { value: "none", label: "No date", dueDate: null },
            ]}
            onComplete={completeSelected}
            onReschedule={(dueDate) => {
              reschedule(selectedIds, dueDate);
              setBulk(null);
            }}
            onDelete={() => setDeleting(selectedIds)}
            onCancel={() => setBulk(null)}
          />
        ) : null}
        <TasksList
          store={store}
          today={today}
          now={now}
          scope={scope}
          scopeLabel={scopeTitle(scope, store.projects, store.labels)}
          query={query}
          sort={sort}
          selecting={bulkActive}
          selectedIds={selectedIds}
          onQueryChange={setQuery}
          onSortChange={setSort}
          onToggleSelecting={() => setBulk(bulkActive ? null : { key: scopeKey, ids: [] })}
          onToggleSelect={(id) =>
            setBulk((prev) => {
              const current = prev && prev.key === scopeKey ? prev.ids : [];
              const ids = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
              return { key: scopeKey, ids };
            })
          }
          onOpen={openTask}
          onToggle={toggleWithUndo}
          onReschedule={(id, dueDate) => reschedule([id], dueDate)}
          onRequestDelete={(id) => setDeleting([id])}
        />
      </div>
    );
  }

  const saving = store.saveStatus.state === "saving";
  const saveFailed = store.saveStatus.state === "error";

  return (
    <div className="w-full space-y-4 p-4 md:p-6">
      <SetPageTitle title={pageTitle} />
      {saveFailed ? (
        <div
          role="alert"
          className="sticky top-[calc(var(--navbar-height)+0.5rem)] z-20 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/50 bg-background p-3 shadow-sm"
        >
          <p className="text-sm">Your last change could not be saved. It is still on this screen. Check your connection.</p>
          <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={store.retrySave}>
            Try again
          </Button>
        </div>
      ) : saving ? (
        <p role="status" className="text-xs text-muted-foreground">
          Saving…
        </p>
      ) : null}
      {content}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={
          deleting && deleting.length > 1
            ? `Delete ${deleting.length} tasks?`
            : `Delete “${store.tasks.find((task) => task.id === deleting?.[0])?.title ?? "this task"}”?`
        }
        description={
          deleting && deleting.length > 1
            ? "These tasks and their subtasks will be removed."
            : "This task and its subtasks will be removed."
        }
        onConfirm={confirmDelete}
      />
    </div>
  );
}
