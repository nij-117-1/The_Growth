// src/features/tools/tasks/components/TasksPage.tsx
/**
 * Tasks list screen. The sidebar (TasksWorkspace) picks the view, project or label
 * through the URL. This page shows that list, one task's editor, or the manage screen.
 */
"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useTaskStore } from "../context/tasks-store-context";
import { toastCompleted } from "../lib/completion-toast";
import { dateKey } from "../lib/dates";
import { scopeFromParams, scopeHref, scopeTitle } from "../lib/scope";
import type { TaskSort } from "../lib/tasks";
import type { Task } from "../types";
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
  // Any change to the URL (another view, a project, add, search, manage) closes the open editor.
  const scopeKey = params.toString();
  const managing = params.get("manage") === "1";
  const newNonce = params.get("new");
  const searchNonce = params.get("search");

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<TaskSort>("smart");
  const [opened, setOpened] = useState<{ id: string; key: string } | null>(null);
  const selected = opened && opened.key === scopeKey ? (store.tasks.find((task) => task.id === opened.id) ?? null) : null;
  const today = dateKey(new Date());

  useEffect(() => {
    if (newNonce) document.getElementById(QUICK_ADD_ID)?.focus();
  }, [newNonce]);

  useEffect(() => {
    if (searchNonce) document.getElementById(SEARCH_ID)?.focus();
  }, [searchNonce]);

  /** Completes or reopens a task. A one-off completion offers an Undo. */
  function toggleWithUndo(task: Task) {
    store.toggleTask(task.id);
    if (!task.completed) toastCompleted(task, () => store.toggleTask(task.id));
  }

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
    content = (
      <p role="status" className="text-sm text-muted-foreground">
        Loading tasks…
      </p>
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
        onBack={() => setOpened(null)}
        onSave={(patch) => store.updateTask(selected.id, patch)}
        onToggle={() => toggleWithUndo(selected)}
        onDelete={() => {
          store.removeTask(selected.id);
          setOpened(null);
        }}
      />
    );
  } else {
    content = (
      <div className="w-full space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{scopeTitle(scope, store.projects, store.labels)}</h1>
          <p className="hidden text-sm text-muted-foreground md:block">
            Press <kbd className="rounded border px-1 text-xs">n</kbd> to add a task or <kbd className="rounded border px-1 text-xs">/</kbd> to search.
          </p>
        </header>
        <TaskComposer store={store} onOpen={(id) => setOpened({ id, key: scopeKey })} />
        <TasksList
          store={store}
          today={today}
          scope={scope}
          query={query}
          sort={sort}
          onQueryChange={setQuery}
          onSortChange={setSort}
          onOpen={(id) => setOpened({ id, key: scopeKey })}
          onToggle={toggleWithUndo}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 p-4 md:p-6">
      {store.error ? <p role="alert" className="text-sm text-destructive">{store.error}</p> : null}
      {content}
    </div>
  );
}
