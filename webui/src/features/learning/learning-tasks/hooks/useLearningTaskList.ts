// src/features/learning/learning-tasks/hooks/useLearningTaskList.ts
/**
 * The saved Learning Tasks list. A removed task is hidden at once and kept as
 * pending. It is deleted for real when the undo toast closes, when a second
 * delete replaces it, or when the page unmounts.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { loadLearningTaskList, saveLearningTaskList } from "../actions";
import { removeTask, toggleTask } from "../lib/learning-tasks";
import type { LearningTask } from "../types";
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";

const UNDO_MS = 5000;

export function useLearningTaskList() {
  const { activeId, loaded: subjectsLoaded } = useMasterSubjects();
  const [tasks, setTasks] = useState<LearningTask[]>([]);
  const [pending, setPending] = useState<LearningTask | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef<LearningTask[]>([]);
  const pendingRef = useRef<LearningTask | null>(null);
  const subjectRef = useRef<string | null>(null);

  const save = useCallback((next: LearningTask[]) => {
    latest.current = next;
    setTasks(next);
    void saveLearningTaskList(next, subjectRef.current ?? "").then((result) => {
      if (!result.ok) setError(result.error);
    });
  }, []);

  useEffect(() => {
    if (!subjectsLoaded) return;
    let active = true;
    subjectRef.current = activeId;
    // A delete still waiting for undo belongs to the previous subject. Drop it, so it is not saved under the new one.
    pendingRef.current = null;
    loadLearningTaskList().then((result) => {
      if (!active) return;
      setPending(null);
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
  }, [activeId, subjectsLoaded]);

  /** Deletes the pending task, but only if it is still the pending one. */
  const commitIfPending = useCallback(
    (id?: string) => {
      const task = pendingRef.current;
      if (!task || (id !== undefined && task.id !== id)) return;
      pendingRef.current = null;
      setPending(null);
      save(removeTask(latest.current, task.id));
    },
    [save],
  );

  const undo = useCallback(() => {
    pendingRef.current = null;
    setPending(null);
  }, []);

  useEffect(() => () => commitIfPending(), [commitIfPending]);

  const remove = useCallback(
    (id: string) => {
      const task = latest.current.find((item) => item.id === id);
      if (!task || pendingRef.current?.id === id) return;
      commitIfPending();
      pendingRef.current = task;
      setPending(task);
      toast(`Deleted task ${task.title}`, {
        duration: UNDO_MS,
        action: { label: "Undo", onClick: undo },
        onAutoClose: () => commitIfPending(task.id),
        onDismiss: () => commitIfPending(task.id),
      });
    },
    [commitIfPending, undo],
  );

  return {
    tasks: pending ? tasks.filter((task) => task.id !== pending.id) : tasks,
    loaded,
    noSubject: subjectsLoaded && activeId === null,
    error,
    toggle: (id: string) => save(toggleTask(latest.current, id)),
    remove,
  };
}
