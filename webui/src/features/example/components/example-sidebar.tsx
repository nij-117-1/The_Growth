// src/features/example/components/example-sidebar.tsx
/**
 * Sidebar navigation for the Example subapp. Add or remove entries in navItems to change
 * the menu. The shared <SubappSidebar> draws it and highlights the active route.
 */
"use client";

import { LayoutDashboard, Settings } from "lucide-react";
import { SubappSidebar } from "@/components/layout/subapp-sidebar";

const navItems = [
  { title: "Overview", url: "/example", icon: LayoutDashboard },
  { title: "Settings", url: "/example/settings", icon: Settings },
];

export function ExampleSidebar() {
  return (
    <SubappSidebar
      title="Example App"
      subtitle="Reference subapp"
      icon={LayoutDashboard}
      items={navItems}
      ariaLabel="Example app navigation"
    />
  );
}
