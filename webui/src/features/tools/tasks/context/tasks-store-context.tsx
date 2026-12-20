// src/features/tools/tasks/context/tasks-store-context.tsx
/** Shares one task store between the Tasks sidebar and the pages inside the Tasks area. */
"use client";

import { createContext, useContext } from "react";
import type { TaskStore } from "../hooks/useTasks";

const TasksStoreContext = createContext<TaskStore | null>(null);

export const TasksStoreProvider = TasksStoreContext.Provider;

export function useTaskStore(): TaskStore {
  const store = useContext(TasksStoreContext);
  if (!store) throw new Error("useTaskStore must be used inside TasksWorkspace.");
  return store;
}
