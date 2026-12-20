// src/features/tools/tasks/hooks/useTasks.ts
/**
 * Tasks, projects, and labels for the signed-in user. Loaded from the server
 * once; every change is saved back as soon as the list updates.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadTaskDocument, saveTaskDocument, setNoteTaskChecked, type ActionResult } from "../actions";
import { dateKey } from "../lib/dates";
import { newId } from "../lib/ids";
import { toggleTaskCompletion } from "../lib/tasks";
import type { Label, Project, Task, TaskDocument, TaskPatch } from "../types";

const EMPTY: TaskDocument = { tasks: [], projects: [], labels: [] };

export function useTasks() {
  const [doc, setDoc] = useState<TaskDocument>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const pendingSave = useRef(false);

  /**
   * A failed load leaves the page locked (loaded stays false, loadError is set), so an
   * empty document is never saved over the user's real data.
   */
  const applyLoad = useCallback((result: ActionResult<TaskDocument>) => {
    if (result.ok) {
      setDoc(result.data);
      setLoadError(null);
      setLoaded(true);
    } else {
      setLoadError(result.error);
    }
  }, []);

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

  const saving = useRef(0);
  const docRef = useRef<TaskDocument>(EMPTY);
  useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  useEffect(() => {
    if (!loaded || !pendingSave.current) return;
    pendingSave.current = false;
    saving.current += 1;
    saveTaskDocument(doc).then((result) => {
      saving.current -= 1;
      setError(result.ok ? null : result.error);
    });
  }, [doc, loaded]);

  // Tasks can change elsewhere (a to-do ticked in a note). Reload when the tab is shown
  // again, but never while a local change is waiting to be saved.
  useEffect(() => {
    if (!loaded) return;
    const refresh = () => {
      if (document.visibilityState !== "visible" || pendingSave.current || saving.current > 0) return;
      loadTaskDocument().then((result) => {
        if (result.ok && !pendingSave.current && saving.current === 0) setDoc(result.data);
      });
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loaded]);

  const commit = useCallback((update: (prev: TaskDocument) => TaskDocument) => {
    pendingSave.current = true;
    setDoc((prev) => update(prev));
  }, []);

  const addTask = useCallback(
    (task: Task) => commit((prev) => ({ ...prev, tasks: [task, ...prev.tasks] })),
    [commit]
  );

  const updateTask = useCallback(
    (id: string, patch: TaskPatch) =>
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === id ? { ...task, ...patch, updatedAt: new Date().toISOString() } : task
        ),
      })),
    [commit]
  );

  const toggleTask = useCallback(
    (id: string) => {
      const today = dateKey(new Date());
      // A task that came from a note: also tick or untick the box in the note file.
      const current = docRef.current.tasks.find((task) => task.id === id);
      if (current?.source) {
        const after = toggleTaskCompletion(current, today);
        if (after.completed !== current.completed) {
          void setNoteTaskChecked({ path: current.source.path, key: current.source.key, checked: after.completed });
        }
      }
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => (task.id === id ? toggleTaskCompletion(task, today) : task)),
      }));
    },
    [commit]
  );

  const removeTask = useCallback(
    (id: string) => commit((prev) => ({ ...prev, tasks: prev.tasks.filter((task) => task.id !== id) })),
    [commit]
  );

  const addProject = useCallback(
    (name: string) =>
      commit((prev) => ({
        ...prev,
        projects: [...prev.projects, { id: newId(), name: name.trim(), createdAt: new Date().toISOString() }],
      })),
    [commit]
  );

  const renameProject = useCallback(
    (id: string, name: string) =>
      commit((prev) => ({
        ...prev,
        projects: prev.projects.map((item) => (item.id === id ? { ...item, name } : item)),
      })),
    [commit]
  );

  const removeProject = useCallback(
    (id: string) =>
      commit((prev) => ({
        ...prev,
        projects: prev.projects.filter((item) => item.id !== id),
        tasks: prev.tasks.map((task) => (task.projectId === id ? { ...task, projectId: null } : task)),
      })),
    [commit]
  );

  const addLabel = useCallback(
    (name: string) =>
      commit((prev) => ({
        ...prev,
        labels: [...prev.labels, { id: newId(), name: name.trim(), createdAt: new Date().toISOString() }],
      })),
    [commit]
  );

  const renameLabel = useCallback(
    (id: string, name: string) =>
      commit((prev) => ({
        ...prev,
        labels: prev.labels.map((item) => (item.id === id ? { ...item, name } : item)),
      })),
    [commit]
  );

  const removeLabel = useCallback(
    (id: string) =>
      commit((prev) => ({
        ...prev,
        labels: prev.labels.filter((item) => item.id !== id),
        tasks: prev.tasks.map((task) =>
          task.labelIds.includes(id) ? { ...task, labelIds: task.labelIds.filter((l) => l !== id) } : task
        ),
      })),
    [commit]
  );

  return {
    tasks: doc.tasks,
    projects: doc.projects as Project[],
    labels: doc.labels as Label[],
    loaded,
    error,
    loadError,
    retry,
    addTask,
    updateTask,
    toggleTask,
    removeTask,
    addProject,
    renameProject,
    removeProject,
    addLabel,
    renameLabel,
    removeLabel,
  };
}

export type TaskStore = ReturnType<typeof useTasks>;
