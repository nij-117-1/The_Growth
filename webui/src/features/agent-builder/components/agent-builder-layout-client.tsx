// src/features/agent-builder/components/agent-builder-layout-client.tsx
/**
 * Client layout for the Agent Builder subapp. Provides the sidebar context and
 * offsets the sidebar below the 4rem navbar with scoped CSS. The sidebar starts
 * open from 1280 px and collapsed below that, so smaller laptops keep their
 * width for the content. A toggle overrides the default.
 */
"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AgentBuilderSidebar } from "./AgentBuilderSidebar";

const WIDE_QUERY = "(min-width: 1280px)";

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function isWide() {
  return window.matchMedia(WIDE_QUERY).matches;
}

export function AgentBuilderLayoutClient({ children }: { children: ReactNode }) {
  // The server renders the sidebar open. The first client render matches that, then the real width takes over.
  const wide = useSyncExternalStore(subscribeWide, isWide, () => true);
  // null means the user has not chosen, so the width decides.
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const open = userOpen ?? wide;

  return (
    <>
      <style>{`
        .agent-builder-sidebar-shell [data-slot="sidebar-container"] {
          top: 4rem !important;
          height: calc(100svh - 4rem) !important;
        }
      `}</style>
      <div className="agent-builder-sidebar-shell flex flex-1">
        <SidebarProvider open={open} onOpenChange={setUserOpen}>
          <AgentBuilderSidebar />
          <SidebarInset className="min-w-0 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            {/* Phones and tablets open the menu from here. On desktop the sidebar header has the toggle. */}
            <div className="mb-2 flex items-center gap-2 md:hidden">
              <SidebarTrigger className="size-11" aria-label="Open Agent Builder menu" />
              <span className="text-sm text-muted-foreground">Agent Builder menu</span>
            </div>
            {children}
          </SidebarInset>
        </SidebarProvider>
      </div>
    </>
  );
}
