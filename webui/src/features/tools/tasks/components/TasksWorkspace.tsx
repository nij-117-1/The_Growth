// src/features/tools/tasks/components/TasksWorkspace.tsx
/**
 * Shell for the Tasks area: a sidebar (views, projects, labels, and the tools that
 * live here) beside the page. Loads the task store once, so the sidebar counts and
 * the pages share it. The sidebar opens by default from 1280 px up, and is a drawer
 * on phones (opened with a labelled button).
 */
"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { TasksStoreProvider } from "../context/tasks-store-context";
import { useReminderSync } from "../hooks/useReminderSync";
import { useTasks } from "../hooks/useTasks";
import { TasksSidebar } from "./TasksSidebar";

const WIDE_QUERY = "(min-width: 1280px)";

function subscribeWide(callback: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/** Phones: a labelled button opens the Tasks menu. Desktop: the collapse toggle. */
function MenuRow() {
  const { toggleSidebar, open, openMobile, isMobile } = useSidebar();
  return (
    <div className="mb-3 flex items-center gap-2">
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
  // Wide screens start with the sidebar open; the user's own choice wins after that.
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
  const [choice, setChoice] = useState<boolean | null>(null);

  return (
    <TasksStoreProvider value={store}>
      <SidebarProvider open={choice ?? wide} onOpenChange={setChoice}>
        <Suspense fallback={null}>
          <TasksSidebar />
        </Suspense>
        <div className="flex min-w-0 w-full flex-1 flex-col">
          <MenuRow />
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </SidebarProvider>
    </TasksStoreProvider>
  );
}
