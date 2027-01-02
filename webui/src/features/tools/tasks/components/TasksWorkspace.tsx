// src/features/tools/tasks/components/TasksWorkspace.tsx
/**
 * Shell for the Tasks area: a sidebar (views, projects, labels, and the tools that
 * live here) beside the page. Loads the task store once, so the sidebar counts and
 * the pages share it. The sidebar follows the app-wide open choice, and is a drawer
 * on phones (opened with a labelled button).
 */
"use client";

import { Suspense } from "react";
import { PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useSidebarPreference } from "@/components/layout/sidebar-preference";
import { Breadcrumbs } from "@/features/navigation/components/Breadcrumbs";
import { TasksStoreProvider } from "../context/tasks-store-context";
import { useReminderSync } from "../hooks/useReminderSync";
import { useTasks } from "../hooks/useTasks";
import { TasksAssistant } from "./TasksAssistant";
import { TasksSidebar } from "./TasksSidebar";

/** Phones: a labelled button opens the Tasks menu. Desktop: reopens a closed sidebar. */
function MenuRow() {
  const { toggleSidebar, open, openMobile, isMobile } = useSidebar();
  // On desktop the open sidebar has its own toggle, so this row shows only when it is closed.
  return (
    <div className={cn("mb-3 flex items-center gap-2", open && "md:hidden")}>
      <Button
        type="button"
        variant="outline"
        className="h-11 md:hidden"
        onClick={toggleSidebar}
        aria-expanded={isMobile ? openMobile : open}
      >
        <PanelLeftIcon />
        Projects, labels &amp; tools
      </Button>
      <SidebarTrigger aria-label="Open or close the task menu" className="hidden md:inline-flex" />
    </div>
  );
}

export function TasksWorkspace({ children }: { children: React.ReactNode }) {
  const store = useTasks();
  useReminderSync(store.tasks, store.loaded);
  const preference = useSidebarPreference();

  return (
    <TasksStoreProvider value={store}>
      <SidebarProvider {...preference} className="min-h-0">
        <Suspense fallback={null}>
          <TasksSidebar />
        </Suspense>
        <div className="flex min-w-0 w-full flex-1 flex-col">
          <MenuRow />
          <Breadcrumbs />
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </SidebarProvider>
      <TasksAssistant />
    </TasksStoreProvider>
  );
}
