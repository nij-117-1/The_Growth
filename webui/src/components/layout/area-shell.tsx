"use client";

// src/components/layout/area-shell.tsx
/**
 * Shared sidebar shell for every area (Learning, Practice, Linguistic, Tools, Admin).
 * Renders the sidebar from src/config/navigation-areas.ts and the page content beside it.
 * The authenticated layout already pads the page, so this adds no padding of its own.
 */
import { Fragment, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
import { AREAS, type AreaDefinition, type AreaId, type NavGroup, type NavItem } from "@/config/navigation-areas";

function isRouteActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * A labelled group whose links fold away behind a dropdown label. It opens by default when it
 * holds the current page, and opens again whenever navigation lands inside it.
 */
function CollapsibleNavGroup({ group, pathname, comfortable }: { group: NavGroup; pathname: string; comfortable: boolean }) {
  const holdsCurrentPage = group.items.some((item) => isRouteActive(pathname, item.href));
  const [open, setOpen] = useState(holdsCurrentPage);
  const [wasHolding, setWasHolding] = useState(holdsCurrentPage);

  // Adjust state during render when the current page moves into this group.
  if (holdsCurrentPage !== wasHolding) {
    setWasHolding(holdsCurrentPage);
    if (holdsCurrentPage) setOpen(true);
  }

  return (
    <SidebarGroup>
      <Collapsible open={open} onOpenChange={setOpen}>
        <SidebarGroupLabel asChild>
          <CollapsibleTrigger className="group/trigger flex w-full cursor-pointer items-center justify-between gap-2 rounded-md hover:text-sidebar-foreground">
            <span>{group.label}</span>
            <ChevronDown className="size-4 shrink-0 transition-transform duration-200 group-data-[state=open]/trigger:rotate-180" />
          </CollapsibleTrigger>
        </SidebarGroupLabel>
        {/* forceMount keeps the links in the DOM, so icon-only mode can still show them. */}
        <CollapsibleContent forceMount className="data-[state=closed]:hidden group-data-[collapsible=icon]:block!">
          <SidebarGroupContent>
            <NavLinks items={group.items} pathname={pathname} comfortable={comfortable} />
          </SidebarGroupContent>
        </CollapsibleContent>
      </Collapsible>
    </SidebarGroup>
  );
}

function NavLinks({ items, pathname, comfortable = false }: { items: NavItem[]; pathname: string; comfortable?: boolean }) {
  return (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={`${item.href}-${item.label}`}>
          <SidebarMenuButton
            asChild
            isActive={isRouteActive(pathname, item.href)}
            tooltip={item.label}
            className={comfortable ? "h-10" : undefined}
          >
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

/**
 * Divider before a group. Always shown after an unlabelled group, so its links do not
 * run into the next heading. In comfortable areas, the divider shows only in icon-only
 * mode, where the group labels are hidden and the icons would otherwise run together.
 */
function groupDivider(area: AreaDefinition, index: number) {
  if (!area.groups[index - 1].label) return <SidebarSeparator />;
  if (area.comfortableNav) return <SidebarSeparator className="hidden group-data-[collapsible=icon]:block" />;
  return null;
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
              {area.homeHref ? (
                <Link
                  href={area.homeHref}
                  aria-label={`${area.title}: open all tools`}
                  className="flex min-w-0 items-center gap-2 rounded-md hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <area.icon className="h-5 w-5 shrink-0 text-primary" />
                  <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">
                    {area.title}
                  </span>
                </Link>
              ) : (
                <>
                  <area.icon className="h-5 w-5 shrink-0 text-primary" />
                  <span className="truncate text-sm font-semibold group-data-[collapsible=icon]:hidden">
                    {area.title}
                  </span>
                </>
              )}
            </div>
            <SidebarTrigger aria-label="Collapse or expand sidebar" />
          </div>
        </SidebarHeader>
        <SidebarSeparator />
        <SidebarContent>
          {area.groups.map((group, index) => (
            <Fragment key={group.label ?? index}>
              {index > 0 && groupDivider(area, index)}
              {group.collapsible ? (
                <CollapsibleNavGroup group={group} pathname={pathname} comfortable={!!area.comfortableNav} />
              ) : (
                <SidebarGroup>
                  {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
                  <SidebarGroupContent>
                    <NavLinks items={group.items} pathname={pathname} comfortable={!!area.comfortableNav} />
                  </SidebarGroupContent>
                </SidebarGroup>
              )}
            </Fragment>
          ))}
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <div className="flex min-w-0 w-full flex-1 flex-col">{children}</div>
    </SidebarProvider>
  );
}
