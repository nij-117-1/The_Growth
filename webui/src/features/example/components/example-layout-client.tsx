/** Client layout for the Example subapp. Provides the sidebar context. */
"use client";

import type { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useSidebarPreference } from "@/components/layout/sidebar-preference";
import { ExampleSidebar } from "./example-sidebar";

export function ExampleLayoutClient({ children }: { children: ReactNode }) {
  const preference = useSidebarPreference();

  return (
    <SidebarProvider {...preference} className="min-h-0">
      <ExampleSidebar />
      <div className="flex min-w-0 w-full flex-1 flex-col">
        <SidebarTrigger className="mb-2 size-11 md:hidden" aria-label="Open Example menu" />
        {children}
      </div>
    </SidebarProvider>
  );
}
