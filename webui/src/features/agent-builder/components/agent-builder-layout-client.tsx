/**
 * Client layout for the Agent Builder subapp. Provides the sidebar context. The sidebar
 * follows the app-wide open or collapsed choice. Below md the navbar drawer lists its pages.
 */
"use client";

import type { ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useSidebarPreference } from "@/components/layout/sidebar-preference";
import { Breadcrumbs } from "@/features/navigation/components/Breadcrumbs";
import { AgentBuilderSidebar } from "./AgentBuilderSidebar";

export function AgentBuilderLayoutClient({ children, isAdmin }: { children: ReactNode; isAdmin: boolean }) {
  const preference = useSidebarPreference();

  return (
    <SidebarProvider {...preference} className="min-h-0">
      <AgentBuilderSidebar isAdmin={isAdmin} />
      {/* A div, not <SidebarInset>: the page already has its <main>. */}
      <div className="flex min-w-0 w-full flex-1 flex-col">
        <Breadcrumbs />
        {children}
      </div>
    </SidebarProvider>
  );
}
