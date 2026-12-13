// src/features/agent-builder/components/AgentBuilderSidebar.tsx
/**
 * Sidebar navigation for the Agent Builder subapp. Add or remove entries in navItems
 * to change the menu. Active routes are matched by prefix.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ArrowLeft, Bot, Brain, MessagesSquare, Network, Puzzle, ScrollText, ShieldCheck } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const navItems = [
  { title: "Agent Setup", url: "/agent-builder/setup", icon: Bot },
  { title: "A2A Agents", url: "/agent-builder/a2a", icon: Network },
  { title: "Prompt Studio", url: "/agent-builder/prompts", icon: ScrollText },
  { title: "Skill Studio", url: "/agent-builder/skills", icon: Puzzle },
  { title: "Chat", url: "/agent-builder/chat", icon: MessagesSquare },
  { title: "Agent Memory", url: "/agent-builder/memory", icon: Brain },
  { title: "Admin Approvals", url: "/agent-builder/admin-approvals", icon: ShieldCheck },
  { title: "Agent Traces", url: "/agent-builder/traces", icon: Activity },
];

export function AgentBuilderSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link href="/agent-builder" className="flex items-center gap-2 px-2 py-1.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Bot className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block text-sm font-semibold leading-tight">Agent Builder</span>
            <span className="block text-xs text-muted-foreground">Subapp</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = pathname === item.url || pathname.startsWith(`${item.url}/`);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
                      <Link href={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Back to applications">
              <Link href="/dashboard">
                <ArrowLeft />
                <span>Back to applications</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
