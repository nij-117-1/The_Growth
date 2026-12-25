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
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { PinAction } from "@/components/layout/pin-action";
import { activeHref } from "@/features/navigation/lib/nav-index";

export interface SubappNavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  /** Optional group heading. Consecutive items with the same section are listed together. */
  section?: string;
}

interface SubappSidebarProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  items: SubappNavItem[];
  /** Screen-reader name for the sidebar landmark. */
  ariaLabel: string;
  /** The subapp's start page, linked from the title. */
  homeHref?: string;
}

export function SubappSidebar({ title, subtitle, icon, items, ariaLabel, homeHref }: SubappSidebarProps) {
  const pathname = usePathname();
  const current = activeHref(pathname, items.map((item) => item.url));
  const sections: [string, SubappNavItem[]][] = [];
  for (const item of items) {
    const section = item.section ?? "";
    const last = sections.at(-1);
    if (last && last[0] === section) last[1].push(item);
    else sections.push([section, [item]]);
  }

  return (
    <Sidebar collapsible="icon" aria-label={ariaLabel}>
      <SidebarBrand title={title} subtitle={subtitle} icon={icon} href={homeHref} />
      <SidebarSeparator />

      <SidebarContent role="navigation" aria-label={ariaLabel}>
        {sections.map(([section, entries]) => (
          <SidebarGroup key={section}>
            {section && <SidebarGroupLabel>{section}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {entries.map((item) => {
                  const isActive = item.url === current;
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={isActive} tooltip={item.title} className="h-9 pointer-coarse:h-11">
                        <Link href={item.url} aria-current={isActive ? "page" : undefined}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                      <PinAction href={item.url} title={item.title} />
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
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
