// src/features/example/components/example-layout-client.tsx
/**
 * Client layout for the Example subapp. Provides the sidebar context and
 * offsets the sidebar below the 4rem navbar with scoped CSS.
 */
"use client";

import type { ReactNode } from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ExampleSidebar } from "./example-sidebar";

export function ExampleLayoutClient({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{`
        .example-sidebar-shell [data-slot="sidebar-container"] {
          top: 4rem !important;
          height: calc(100svh - 4rem) !important;
        }
      `}</style>
      <div className="example-sidebar-shell flex flex-1">
        <SidebarProvider defaultOpen>
          <ExampleSidebar />
          <SidebarInset className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">{children}</SidebarInset>
        </SidebarProvider>
      </div>
    </>
  );
}
