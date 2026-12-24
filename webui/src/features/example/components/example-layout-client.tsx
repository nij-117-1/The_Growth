/** Client layout for the Example subapp. Provides the sidebar context. */
"use client";

import type { ReactNode } from "react";
import { PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { useSidebarPreference } from "@/components/layout/sidebar-preference";
import { ExampleSidebar } from "./example-sidebar";

/** Phones: a labelled button opens the Example menu. From md the sidebar is on screen. */
function ExampleMenuButton() {
  const { toggleSidebar, openMobile } = useSidebar();
  return (
    <Button
      type="button"
      variant="outline"
      className="mb-3 h-11 self-start md:hidden"
      onClick={toggleSidebar}
      aria-expanded={openMobile}
    >
      <PanelLeftIcon />
      Example menu
    </Button>
  );
}

export function ExampleLayoutClient({ children }: { children: ReactNode }) {
  const preference = useSidebarPreference();

  return (
    <SidebarProvider {...preference} className="min-h-0">
      <ExampleSidebar />
      <div className="flex min-w-0 w-full flex-1 flex-col">
        <ExampleMenuButton />
        {children}
      </div>
    </SidebarProvider>
  );
}
