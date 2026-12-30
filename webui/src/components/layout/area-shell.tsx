"use client";

// src/components/layout/area-shell.tsx
/**
 * Shared sidebar shell for every area (Learning, Practice, Linguistic, Tools, Admin).
 * A listed app gets its catalogue category's sidebar; other pages get the area's, from
 * src/config/navigation-areas.ts. With neither, the page is shown without a sidebar.
 * The authenticated layout already pads the page, so this adds no padding of its own.
 * Long areas get a filter box. Below md the sidebar is hidden and the navbar drawer lists
 * the same links.
 */
import { Fragment, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Search, X } from "lucide-react";
import { PinAction } from "@/components/layout/pin-action";
import { usePins } from "@/features/navigation/hooks/usePins";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { useActiveSkillId } from "@/features/master-subject/components/active-skill";
import { useSidebarPreference } from "@/components/layout/sidebar-preference";
import { Breadcrumbs } from "@/features/navigation/components/Breadcrumbs";
import { activeItemHref } from "@/features/navigation/lib/nav-index";
import { categoryArea } from "@/features/navigation/lib/category-nav";
import { AREAS, type AreaDefinition, type AreaId, type NavGroup, type NavItem } from "@/config/navigation-areas";
import { SkillFocusBar, useSkillFocus } from "@/features/skill-workspace/components/SkillFocus";
import { filterGroupsForFocus } from "@/features/skill-workspace/lib/focus";

/** Areas with more links than this get a filter box. */
const FILTER_FROM = 10;

/**
 * A labelled group whose links fold away behind a dropdown label. It opens by default when it
 * holds the current page, and opens again whenever navigation lands inside it.
 */
function CollapsibleNavGroup({ group, current, comfortable }: { group: NavGroup; current: string | null; comfortable: boolean }) {
  const holdsCurrentPage = group.items.some((item) => item.href === current);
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
            <NavLinks items={group.items} current={current} comfortable={comfortable} />
          </SidebarGroupContent>
        </CollapsibleContent>
      </Collapsible>
    </SidebarGroup>
  );
}

function NavLinks({ items, current, comfortable = false }: { items: NavItem[]; current: string | null; comfortable?: boolean }) {
  return (
    <SidebarMenu>
      {items.map((item) => (
        <SidebarMenuItem key={`${item.href}-${item.label}`}>
          <SidebarMenuButton
            asChild
            isActive={item.href === current}
            tooltip={item.label}
            className={cn("pointer-coarse:h-11", comfortable && "h-10")}
          >
            <Link href={item.href} aria-current={item.href === current ? "page" : undefined}>
              <item.icon />
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
          <PinAction href={item.href} title={item.label} />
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
function groupDivider(area: AreaDefinition, groups: NavGroup[], index: number) {
  if (!groups[index - 1].label) return <SidebarSeparator />;
  if (area.comfortableNav) return <SidebarSeparator className="hidden group-data-[collapsible=icon]:block" />;
  return null;
}

export function AreaShell({ areaId, children }: { areaId?: AreaId; children: React.ReactNode }) {
  const pathname = usePathname();
  const area = categoryArea(pathname) ?? (areaId ? AREAS[areaId] : null);
  return area ? <SidebarShell area={area}>{children}</SidebarShell> : children;
}

function SidebarShell({ area, children }: { area: AreaDefinition; children: React.ReactNode }) {
  const pathname = usePathname();
  const skillId = useActiveSkillId();
  const preference = useSidebarPreference();
  // With a skill in focus, only the links for that skill's apps are listed.
  const focus = useSkillFocus();
  const groups = useMemo(() => (focus ? filterGroupsForFocus(area.groups, focus.hrefs) : area.groups), [focus, area]);
  const items = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const current = activeItemHref(pathname, items);
  const { pins } = usePins();
  // This area's pinned pages, listed again at the top. Other areas' pins are in search and "More".
  const pinned = pins.flatMap((pin) => items.find((item) => item.href === pin.href) ?? []);
  const [query, setQuery] = useState("");
  const [queryPath, setQueryPath] = useState(pathname);
  if (queryPath !== pathname) {
    setQueryPath(pathname);
    setQuery("");
  }
  const needle = query.trim().toLowerCase();
  const matches = needle ? items.filter((item) => item.label.toLowerCase().includes(needle)) : null;

  // Bring the marked link into view in a long list. A callback ref, because on phones the
  // list mounts only when the drawer opens.
  const contentRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (current) node?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
    },
    [current]
  );

  return (
    <SidebarProvider
      open={preference.open}
      onOpenChange={(open) => {
        setQuery(""); // the filter box is hidden in icon mode
        preference.onOpenChange(open);
      }}
      className="min-h-0"
    >
      <Sidebar collapsible="icon" variant="sidebar" aria-label={`${area.title} navigation`}>
        <SidebarBrand
          title={area.title}
          icon={area.icon}
          href={area.homeHref}
          linkLabel={`${area.title}: see all apps`}
        />
        <SkillFocusBar />
        <SidebarSeparator />
        {items.length > FILTER_FROM && (
          <div role="search" className="relative px-2 pt-2 group-data-[collapsible=icon]:hidden">
            <Search className="pointer-events-none absolute top-1/2 left-4 mt-1 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <SidebarInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.key === "Escape" && setQuery("")}
              aria-label={`Filter ${area.title} pages`}
              placeholder="Filter..."
              autoComplete="off"
              className="pr-8 pl-8 pointer-coarse:h-11 pointer-coarse:pr-12 pointer-coarse:text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear filter"
                className="absolute top-1/2 right-3 mt-1 flex size-6 -translate-y-1/2 items-center justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:right-2 pointer-coarse:size-11"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        <SidebarContent ref={contentRef} role="navigation" aria-label={`${area.title} pages`}>
          {matches ? (
            <SidebarGroup>
              <SidebarGroupContent>
                <NavLinks items={matches} current={current} comfortable={!!area.comfortableNav} />
                <p role="status" className={matches.length ? "sr-only" : "px-2 py-4 text-sm text-muted-foreground"}>
                  {matches.length ? `${matches.length} pages` : `No ${area.title} page matches “${query.trim()}”.`}
                </p>
              </SidebarGroupContent>
            </SidebarGroup>
          ) : (
            <>
              {focus && items.length === 0 && (
                <p className="px-2 py-4 text-sm text-muted-foreground">No {area.title} apps on this skill yet. Add them from the skill board.</p>
              )}
              {pinned.length > 0 && (
                <>
                  <SidebarGroup>
                    <SidebarGroupLabel>Pinned</SidebarGroupLabel>
                    <SidebarGroupContent>
                      <NavLinks items={pinned} current={current} comfortable={!!area.comfortableNav} />
                    </SidebarGroupContent>
                  </SidebarGroup>
                  <SidebarSeparator />
                </>
              )}
              {groups.map((group, index) => (
            <Fragment key={group.label ?? index}>
              {index > 0 && groupDivider(area, groups, index)}
              {group.collapsible ? (
                <CollapsibleNavGroup group={group} current={current} comfortable={!!area.comfortableNav} />
              ) : (
                <SidebarGroup>
                  {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
                  <SidebarGroupContent>
                    <NavLinks items={group.items} current={current} comfortable={!!area.comfortableNav} />
                  </SidebarGroupContent>
                </SidebarGroup>
              )}
            </Fragment>
              ))}
            </>
          )}
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <div className="flex min-w-0 w-full flex-1 flex-col">
        <Breadcrumbs />
        {/* A skill switch restarts the page, so nothing typed or generated carries into the other skill. */}
        <Fragment key={skillId ?? "none"}>{children}</Fragment>
      </div>
    </SidebarProvider>
  );
}
