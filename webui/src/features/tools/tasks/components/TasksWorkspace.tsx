// src/features/tools/tasks/components/TasksWorkspace.tsx
/**
 * Shell for the Tasks area: a sidebar (views, projects, labels, and the tools that
 * live here) beside the page. Loads the task store once, so the sidebar counts and
 * the pages share it. On phones the sidebar opens as a drawer.
 */
"use client";

import { Suspense } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TasksStoreProvider } from "../context/tasks-store-context";
import { useReminderSync } from "../hooks/useReminderSync";
import { useTasks } from "../hooks/useTasks";
import { TasksSidebar } from "./TasksSidebar";

export function TasksWorkspace({ children }: { children: React.ReactNode }) {
  const store = useTasks();
  useReminderSync(store.tasks, store.loaded);

  return (
    <TasksStoreProvider value={store}>
      <SidebarProvider defaultOpen>
        <Suspense fallback={null}>
          <TasksSidebar />
        </Suspense>
        <div className="flex min-w-0 w-full flex-1 flex-col">
          <div className="mb-3 flex items-center">
            <SidebarTrigger aria-label="Open or close the task menu" />
          </div>
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </SidebarProvider>
    </TasksStoreProvider>
  );
}
