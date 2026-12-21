// src/components/layout/subapp-sidebar.tsx
/**
 * Sidebar for a subapp (Agent Builder, Example). It uses the same header, rail, and
 * icon-only mode as the area sidebars in <AreaShell>, with a "back to applications" link in
 * the footer. Each subapp passes its own item list.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { SidebarBrand } from "@/components/layout/sidebar-brand";

export interface SubappNavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

interface SubappSidebarProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  items: SubappNavItem[];
  /** Screen-reader name for the sidebar landmark. */
  ariaLabel: string;
}

export function SubappSidebar({ title, subtitle, icon, items, ariaLabel }: SubappSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" aria-label={ariaLabel}>
      <SidebarBrand title={title} subtitle={subtitle} icon={icon} />
      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                const isActive = pathname === item.url || pathname.startsWith(`${item.url}/`);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.title} className="h-9">
                      <Link href={item.url} aria-current={isActive ? "page" : undefined}>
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

      <SidebarRail />
    </Sidebar>
  );
}
