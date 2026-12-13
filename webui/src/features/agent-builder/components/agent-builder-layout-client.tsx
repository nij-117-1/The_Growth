// src/features/agent-builder/components/agent-builder-layout-client.tsx
/**
 * Client layout for the Agent Builder subapp. Provides the sidebar context and
 * offsets the sidebar below the 4rem navbar with scoped CSS.
 */
"use client";

import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AgentBuilderSidebar } from "./AgentBuilderSidebar";

export function AgentBuilderLayoutClient({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{`
        .agent-builder-sidebar-shell [data-slot="sidebar-container"] {
          top: 4rem !important;
          height: calc(100svh - 4rem) !important;
        }
      `}</style>
      <div className="agent-builder-sidebar-shell flex flex-1">
        <SidebarProvider defaultOpen>
          <AgentBuilderSidebar />
          <SidebarInset className="min-w-0 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            <div className="mb-3 flex items-center gap-2">
              <SidebarTrigger
                className="size-11 md:size-8"
                aria-label="Open Agent Builder menu"
              />
              <span className="text-sm text-muted-foreground md:hidden">Agent Builder menu</span>
            </div>
            {children}
          </SidebarInset>
        </SidebarProvider>
      </div>
    </>
  );
}
