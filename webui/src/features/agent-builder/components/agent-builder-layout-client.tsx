// src/features/agent-builder/components/agent-builder-layout-client.tsx
/**
 * Client layout for the Agent Builder subapp. Provides the sidebar context and
 * offsets the sidebar below the 4rem navbar with scoped CSS.
 */
"use client";

import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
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
          <SidebarInset className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">{children}</SidebarInset>
        </SidebarProvider>
      </div>
    </>
  );
}
