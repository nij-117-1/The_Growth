// src/features/agent-builder/components/AgentBuilderSidebar.tsx
/**
 * Sidebar navigation for the Agent Builder subapp. The entries live in
 * features/navigation/lib/nav-index.ts, so the drawer and search list the same pages.
 */
"use client";

import { Bot } from "lucide-react";
import { SubappSidebar } from "@/components/layout/subapp-sidebar";
import { agentGroups } from "@/features/navigation/lib/nav-index";

export function AgentBuilderSidebar({ isAdmin }: { isAdmin: boolean }) {
  const items = agentGroups(isAdmin).flatMap((group) =>
    group.items.map((item) => ({ title: item.label, url: item.href, icon: item.icon, section: group.label }))
  );
  return (
    <SubappSidebar
      title="Agent Builder"
      subtitle="Build and test agents"
      icon={Bot}
      items={items}
      homeHref="/agent-builder"
      ariaLabel="Agent Builder navigation"
    />
  );
}
