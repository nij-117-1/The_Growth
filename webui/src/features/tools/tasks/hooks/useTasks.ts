// src/features/tools/tasks/hooks/useTasks.ts
/**
 * Tasks, projects, and labels for the signed-in user. Loaded once. Each change shows on
 * screen at once and is queued as a small operation, which is sent to the server in order.
 * A failed send keeps the queue and shows an error; it retries on Retry, when the browser
 * comes back online, or on the next change. The page warns before closing while changes
 * are unsaved.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadTaskDocument, saveTaskOps, setNoteTaskChecked, type ActionResult } from "../actions";
import { dateKey } from "../lib/dates";
import { newId } from "../lib/ids";
import { applyTaskOp, MAX_OPS_PER_REQUEST, type TaskOp } from "../lib/task-ops";
import { toggleTaskCompletion } from "../lib/tasks";
import type { Label, Project, Task, TaskDocument, TaskPatch } from "../types";

const EMPTY: TaskDocument = { tasks: [], projects: [], labels: [] };

const SAVE_FAILED = "Your last change could not be saved. It is still on this screen.";

export type SaveState = "saved" | "saving" | "error";

export function useTasks() {
  const [doc, setDoc] = useState<TaskDocument>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);

  /** The latest document, updated at once so several changes in one tick build on each other. */
  const docRef = useRef<TaskDocument>(EMPTY);
  /** Operations not yet confirmed by the server, in order. */
  const queue = useRef<TaskOp[]>([]);
  const sending = useRef(false);

  const show = useCallback((next: TaskDocument) => {
    docRef.current = next;
    setDoc(next);
  }, []);

  /** A failed load leaves the page locked (loaded stays false), so an empty document is never saved. */
  const applyLoad = useCallback(
    (result: ActionResult<TaskDocument>) => {
      if (result.ok) {
        show(result.data);
        setLoadError(null);
        setLoaded(true);
      } else {
        setLoadError(result.error);
      }
    },
    [show],
  );

  useEffect(() => {
    let active = true;
    loadTaskDocument().then((result) => {
      if (active) applyLoad(result);
    });
    return () => {
      active = false;
    };
  }, [applyLoad]);

  const retry = useCallback(() => {
    setLoadError(null);
    loadTaskDocument().then(applyLoad);
  }, [applyLoad]);

  /** Sends queued operations in order. One request runs at a time; later changes join the queue. */
  const flush = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (queue.current.length > 0) {
        const batch = queue.current.slice(0, MAX_OPS_PER_REQUEST);
        setSaveError(null);
        let result: ActionResult<TaskDocument>;
        try {
          result = await saveTaskOps(batch);
        } catch {
          result = { ok: false, error: SAVE_FAILED };
        }
        if (!result.ok) {
          setSaveError(SAVE_FAILED);
          return;
        }
        queue.current = queue.current.slice(batch.length);
        setPending(queue.current.length);
        // Once everything is confirmed, the stored copy is the truth (it includes other tabs' changes).
        if (queue.current.length === 0) show(result.data);
      }
    } finally {
      sending.current = false;
    }
  }, [show]);

  const retrySave = useCallback(() => {
    void flush();
  }, [flush]);

  /** Loads the stored copy again, for changes made on the server (such as by the assistant). Skipped while local changes are waiting. */
  const refresh = useCallback(() => {
    if (queue.current.length > 0 || sending.current) return;
    loadTaskDocument().then((result) => {
      if (result.ok && queue.current.length === 0 && !sending.current) show(result.data);
    });
  }, [show]);

  useEffect(() => {
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [flush]);

  // Closing or reloading with unsaved changes asks the browser to confirm.
  useEffect(() => {
    if (pending === 0) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);

  // Tasks can change elsewhere (a to-do ticked in a note, or another tab). Reload when the tab
  // is shown again, but never while a local change is waiting to be saved.
  useEffect(() => {
    if (!loaded) return;
    const refresh = () => {
      if (document.visibilityState !== "visible" || queue.current.length > 0 || sending.current) return;
      loadTaskDocument().then((result) => {
        if (result.ok && queue.current.length === 0 && !sending.current) show(result.data);
      });
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loaded, show]);

  /** Shows the change at once, queues it, and starts sending. */
  const commit = useCallback(
    (op: TaskOp) => {
      show(applyTaskOp(docRef.current, op));
      queue.current.push(op);
      setPending(queue.current.length);
      void flush();
    },
    [flush, show],
  );

  /** The newest copy of one task, including changes made a moment ago in the same event. */
  const getTask = useCallback((id: string) => docRef.current.tasks.find((task) => task.id === id), []);

  const addTask = useCallback((task: Task) => commit({ type: "taskAdd", task }), [commit]);

  const updateTask = useCallback(
    (id: string, patch: TaskPatch) => commit({ type: "taskPatch", id, patch: { ...patch, updatedAt: new Date().toISOString() } }),
    [commit],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const today = dateKey(new Date());
      const current = docRef.current.tasks.find((task) => task.id === id);
      if (!current) return;
      const after = toggleTaskCompletion(current, today);
      // A task that came from a note: also tick or untick the box in the note file.
      if (current.source && after.completed !== current.completed) {
        void setNoteTaskChecked({ path: current.source.path, key: current.source.key, checked: after.completed });
      }
      commit({
        type: "taskPatch",
        id,
        patch: {
          completed: after.completed,
          completedAt: after.completedAt,
          dueDate: after.dueDate,
          reminderAt: after.reminderAt,
          subtasks: after.subtasks,
          lastDoneAt: after.lastDoneAt ?? null,
          updatedAt: after.updatedAt,
        },
      });
    },
    [commit],
  );

  const removeTask = useCallback((id: string) => commit({ type: "taskRemove", id }), [commit]);

  const addProject = useCallback(
    (name: string) =>
      commit({ type: "projectSave", project: { id: newId(), name: name.trim(), createdAt: new Date().toISOString() } }),
    [commit],
  );

  const renameProject = useCallback(
    (id: string, name: string) => {
      const existing = docRef.current.projects.find((item) => item.id === id);
      if (existing) commit({ type: "projectSave", project: { ...existing, name: name.trim() } });
    },
    [commit],
  );

  /** Saves a project under a chosen id, for projects another part of the app owns (a skill). */
  const renameOrAddProject = useCallback(
    (id: string, name: string) => {
      const existing = docRef.current.projects.find((item) => item.id === id);
      commit({ type: "projectSave", project: { id, createdAt: existing?.createdAt ?? new Date().toISOString(), name: name.trim() } });
    },
    [commit],
  );

  const removeProject = useCallback((id: string) => commit({ type: "projectRemove", id }), [commit]);

  const addLabel = useCallback(
    (name: string) =>
      commit({ type: "labelSave", label: { id: newId(), name: name.trim(), createdAt: new Date().toISOString() } }),
    [commit],
  );

  const renameLabel = useCallback(
    (id: string, name: string) => {
      const existing = docRef.current.labels.find((item) => item.id === id);
      if (existing) commit({ type: "labelSave", label: { ...existing, name: name.trim() } });
    },
    [commit],
  );

  const removeLabel = useCallback((id: string) => commit({ type: "labelRemove", id }), [commit]);

  return {
    tasks: doc.tasks,
    projects: doc.projects as Project[],
    labels: doc.labels as Label[],
    loaded,
    loadError,
    retry,
    saveStatus: {
      state: (saveError ? "error" : pending > 0 ? "saving" : "saved") as SaveState,
      pending,
      error: saveError,
    },
    retrySave,
    refresh,
    getTask,
    addTask,
    updateTask,
    toggleTask,
    removeTask,
    addProject,
    renameProject,
    renameOrAddProject,
    removeProject,
    addLabel,
    renameLabel,
    removeLabel,
  };
}

export type TaskStore = ReturnType<typeof useTasks>;
