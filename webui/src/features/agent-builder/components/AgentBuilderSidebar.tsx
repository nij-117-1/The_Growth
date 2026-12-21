// src/features/agent-builder/components/AgentBuilderSidebar.tsx
/**
 * Sidebar navigation for the Agent Builder subapp. Add or remove entries in navItems
 * to change the menu. The shared <SubappSidebar> draws it and highlights the active route
 * by prefix.
 */
"use client";

import { Activity, Bot, Brain, MessagesSquare, Network, Puzzle, ScrollText, ShieldCheck } from "lucide-react";
import { SubappSidebar } from "@/components/layout/subapp-sidebar";

const navItems = [
  { title: "Agent Setup", url: "/agent-builder/setup", icon: Bot },
  { title: "A2A Agents", url: "/agent-builder/a2a", icon: Network },
  { title: "Prompt Studio", url: "/agent-builder/prompts", icon: ScrollText },
  { title: "Skill Studio", url: "/agent-builder/skills", icon: Puzzle },
  { title: "Chat", url: "/chat", icon: MessagesSquare },
  { title: "Agent Memory", url: "/agent-builder/memory", icon: Brain },
  { title: "Admin Approvals", url: "/agent-builder/admin-approvals", icon: ShieldCheck },
  { title: "Agent Traces", url: "/agent-builder/traces", icon: Activity },
];

export function AgentBuilderSidebar() {
  return (
    <SubappSidebar
      title="Agent Builder"
      subtitle="Agents, chat and traces"
      icon={Bot}
      items={navItems}
      ariaLabel="Agent Builder navigation"
    />
  );
}
