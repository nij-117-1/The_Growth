// src/features/learning/learning-tasks/hooks/useLearningTaskList.ts
/**
 * The saved Learning Tasks list. A removed task is hidden at once and kept as
 * pending. It is deleted for real when the undo toast closes, when a second
 * delete replaces it, or when the page unmounts.
 *
 * Every change is shown at once and then saved. If a save fails, the list is
 * read again from the server and `saveFailure` is set, so the screen never keeps
 * a change the server does not have.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { addGeneratedTasks, loadLearningTaskList, saveLearningTaskList } from "../actions";
import { moveTask, removeTask, renameTask, toggleTask, validateTaskTitle } from "../lib/learning-tasks";
import type { LearningTask } from "../types";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";

const UNDO_MS = 5000;
const undoToastId = (taskId: string) => `learning-task-delete-${taskId}`;

export function useLearningTaskList() {
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [pending, setPending] = useState<LearningTask | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFailure, setSaveFailure] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const latest = useRef<LearningTask[]>([]);
  const pendingRef = useRef<LearningTask | null>(null);
  const subjectRef = useRef<string | null>(null);
  const shownSubjectRef = useRef<string | null | undefined>(undefined);

  /** A failed save: keep the message, then read the list from the server again. */
  const onSaveFailed = useCallback((reason: string) => {
    setSaveFailure(reason);
    setReloadKey((key) => key + 1);
  }, []);

  /** Saves the whole list. Resolves to true when the server accepted it. */
  const save = useCallback(
    (next: LearningTask[]): Promise<boolean> => {
      latest.current = next;
      setTasks(next);
      return saveLearningTaskList(next, subjectRef.current ?? "").then(
        (result) => {
          if (result.ok) {
            setSaveFailure(null);
            return true;
          }
          onSaveFailed(result.error);
          return false;
        },
        () => {
          onSaveFailed("Network error.");
          return false;
        },
      );
    },
    [onSaveFailed],
  );

  useEffect(() => {
    if (!subjectsLoaded) return;
    let active = true;
    subjectRef.current = activeId;
    // A delete still waiting for undo belongs to the previous subject. Drop it, so it is not saved under the new one.
    if (shownSubjectRef.current !== activeId) {
      shownSubjectRef.current = activeId;
      pendingRef.current = null;
      setPending(null);
    }
    loadLearningTaskList().then((result) => {
      if (!active) return;
      if (result.ok) {
        latest.current = result.data;
        setTasks(result.data);
        setError(null);
      } else {
        setError(result.error);
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [activeId, subjectsLoaded, reloadKey]);

  /** Fetches the list again after a failed first load. The list stays on screen during a save resync. */
  const reload = useCallback(() => {
    setError(null);
    setLoaded(false);
    setReloadKey((key) => key + 1);
  }, []);

  /** Deletes the pending task, but only if it is still the pending one. */
  const commitIfPending = useCallback(
    (id?: string) => {
      const task = pendingRef.current;
      if (!task || (id !== undefined && task.id !== id)) return;
      pendingRef.current = null;
      setPending(null);
      void save(removeTask(latest.current, task.id));
    },
    [save],
  );

  const undo = useCallback(() => {
    pendingRef.current = null;
    setPending(null);
  }, []);

  useEffect(
    () => () => {
      const id = pendingRef.current?.id;
      commitIfPending();
      // Undo can no longer work once the page is gone.
      if (id) toast.dismiss(undoToastId(id));
    },
    [commitIfPending],
  );

  const remove = useCallback(
    (id: string) => {
      const task = latest.current.find((item) => item.id === id);
      if (!task || pendingRef.current?.id === id) return;
      commitIfPending();
      pendingRef.current = task;
      setPending(task);
      toast(`Deleted task ${task.title}`, {
        id: undoToastId(task.id),
        duration: UNDO_MS,
        action: { label: "Undo", onClick: undo },
        onAutoClose: () => commitIfPending(task.id),
        onDismiss: () => commitIfPending(task.id),
      });
    },
    [commitIfPending, undo],
  );

  /** Moves a task one step up or down in the saved order. A task waiting for undo is skipped. */
  const move = useCallback(
    (id: string, direction: -1 | 1) => {
      const hidden = pendingRef.current ? new Set([pendingRef.current.id]) : undefined;
      void save(moveTask(latest.current, id, direction, hidden));
    },
    [save],
  );

  /** Saves a new title for a task. Resolves to true when saved. On failure the caller keeps its draft text. */
  const rename = useCallback((id: string, title: string) => save(renameTask(latest.current, id, title)), [save]);

  /** Adds a task the user typed. Resolves to a message when it was not added, else null. */
  const add = useCallback(async (title: string): Promise<string | null> => {
    const problem = validateTaskTitle(title, latest.current, "");
    if (problem) return problem;
    try {
      const result = await addGeneratedTasks([
        { title: title.trim(), description: "", difficulty: "", learningOutcomes: [], estimatedHours: null },
      ]);
      if (!result.ok) return result.error;
      latest.current = result.data.tasks;
      setTasks(result.data.tasks);
      return null;
    } catch {
      return "Could not add the task. Check your connection and try again.";
    }
  }, []);

  return {
    add,
    tasks: pending ? tasks.filter((task) => task.id !== pending.id) : tasks,
    loaded,
    noSubject: subjectsLoaded && activeId === null,
    error,
    saveFailure,
    dismissSaveFailure: () => setSaveFailure(null),
    reload,
    toggle: (id: string) => void save(toggleTask(latest.current, id)),
    remove,
    move,
    rename,
  };
}
