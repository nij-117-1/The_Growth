"use client";

// src/components/layout/area-shell.tsx
/**
 * Shared sidebar shell for every area (Learning, Practice, Linguistic, Tools, Admin).
 * Renders the sidebar from src/config/navigation-areas.ts and the page content beside it.
 * The authenticated layout already pads the page, so this adds no padding of its own.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AREAS, type AreaId, type NavItem } from "@/config/navigation-areas";

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={`${item.href}-${item.label}`}>
          <SidebarMenuButton asChild isActive={isRouteActive(pathname, item.href)} tooltip={item.label}>
            <Link href={item.href}>
              <item.icon />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

export function AreaShell({ areaId, children }: { areaId: AreaId; children: React.ReactNode }) {
  const pathname = usePathname();
  const area = AREAS[areaId];

  return (
    <SidebarProvider defaultOpen={true}>
      <Sidebar collapsible="icon" variant="sidebar" aria-label={`${area.title} navigation`}>
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-0">
            <div className="flex min-w-0 flex-1 items-center gap-2 group-data-[collapsible=icon]:flex-none">
              <area.icon className="h-5 w-5 shrink-0 text-primary" />
              <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">
                {area.title}
              </span>
            </div>
            <SidebarTrigger aria-label="Collapse or expand sidebar" />
          </div>
        </SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
          {area.groups.map((group, index) => (
            <SidebarGroup key={group.label ?? index}>
              {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <NavLinks items={group.items} pathname={pathname} />
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <div className="flex min-w-0 w-full flex-1 flex-col">{children}</div>
    </SidebarProvider>
  );
}
