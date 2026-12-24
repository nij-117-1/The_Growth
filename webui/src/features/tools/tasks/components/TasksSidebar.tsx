// src/features/tools/tasks/components/TasksSidebar.tsx
/**
 * Tasks sidebar, modelled on Todoist: quick actions, the views with counts, projects and
 * labels (add inline, open to filter), and the tools that live in Tasks.
 * Views, projects and labels are links to /tasks?..., so the list state is in the URL.
 */
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bell, CalendarDays, Check, Flame, Folder, Inbox, Plus, Search, Sun, Tag, Timer, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { VoiceInput } from "@/features/voice";
import { dateKey } from "../lib/dates";
import { scopeFromParams, scopeQuery, type TaskScope } from "../lib/scope";
import { filterTasks, VIEW_LABELS } from "../lib/tasks";
import type { TaskView } from "../types";
import { useTaskStore } from "../context/tasks-store-context";

const VIEW_ICONS: Record<TaskView, LucideIcon> = {
  inbox: Inbox,
  today: Sun,
  upcoming: CalendarDays,
  completed: Check,
};
const VIEWS: TaskView[] = ["inbox", "today", "upcoming", "completed"];

export function TasksSidebar() {
  const store = useTaskStore();
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const { isMobile, setOpenMobile } = useSidebar();
  const today = dateKey(new Date());

  const onTasksPage = pathname === "/tasks";
  const scope: TaskScope = scopeFromParams(params, store.projects, store.labels);
  const managing = onTasksPage && params.get("manage") === "1";

  /** Phones: close the drawer once a link is chosen. */
  const close = () => {
    if (isMobile) setOpenMobile(false);
  };

  const countOf = (filter: TaskScope) => (store.loaded ? filterTasks(store.tasks, filter, today).length : null);

  const viewActive = (view: TaskView) =>
    onTasksPage && !managing && scope.view === view && !scope.projectId && !scope.labelId;

  /** Search keeps the current list; Add task opens the Inbox with the composer focused. */
  const searchBase = onTasksPage && !managing ? scopeQuery(scope) : "view=inbox";

  return (
    <Sidebar collapsible="offcanvas" aria-label="Tasks navigation">
      <SidebarHeader>
        <div className="flex flex-col gap-2 px-2 py-1">
          <Button
            type="button"
            className="h-11 w-full justify-start md:h-9"
            onClick={() => {
              close();
              router.push(`/tasks?new=${Date.now()}`);
            }}
          >
            <Plus />
            Add task
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11 w-full justify-start md:h-9"
            onClick={() => {
              close();
              router.push(`/tasks?${searchBase}&search=${Date.now()}`);
            }}
          >
            <Search />
            Search
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {VIEWS.map((view) => (
                <NavItem
                  key={view}
                  href={`/tasks?view=${view}`}
                  label={VIEW_LABELS[view]}
                  icon={VIEW_ICONS[view]}
                  active={viewActive(view)}
                  count={countOf({ view, projectId: null, labelId: null })}
                  onNavigate={close}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Projects</SidebarGroupLabel>
          <SidebarGroupContent className="space-y-1">
            <InlineAdd
              noun="project"
              onAdd={(name) => store.addProject(name)}
            />
            <SidebarMenu>
              {store.projects.map((project) => (
                <NavItem
                  key={project.id}
                  href={`/tasks?project=${project.id}`}
                  label={project.name}
                  icon={Folder}
                  active={onTasksPage && !managing && scope.projectId === project.id}
                  count={countOf({ view: "inbox", projectId: project.id, labelId: null })}
                  onNavigate={close}
                />
              ))}
            </SidebarMenu>
            <Link
              href="/tasks?manage=1"
              onClick={close}
              aria-current={managing ? "page" : undefined}
              className={cn(
                "block px-2 pt-1 text-xs underline-offset-4 hover:underline",
                managing ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              Manage projects &amp; labels
            </Link>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Labels</SidebarGroupLabel>
          <SidebarGroupContent className="space-y-1">
            <InlineAdd
              noun="label"
              onAdd={(name) => store.addLabel(name)}
            />
            <SidebarMenu>
              {store.labels.map((label) => (
                <NavItem
                  key={label.id}
                  href={`/tasks?label=${label.id}`}
                  label={`@${label.name}`}
                  icon={Tag}
                  active={onTasksPage && !managing && scope.labelId === label.id}
                  count={countOf({ view: "inbox", projectId: null, labelId: label.id })}
                  onNavigate={close}
                />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <NavItem href="/tasks/reminders" label="Reminders" icon={Bell} active={pathname === "/tasks/reminders"} onNavigate={close} />
              <NavItem href="/tasks/counters" label="Counter & Countdown" icon={Timer} active={pathname === "/tasks/counters"} onNavigate={close} />
              <NavItem href="/tasks/habits" label="Habits" icon={Flame} active={pathname.startsWith("/tasks/habits")} onNavigate={close} />
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  count,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  count?: number | null;
  onNavigate: () => void;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={label} className="h-11 md:h-8">
        <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}>
          <Icon />
          <span className="truncate">{label}</span>
        </Link>
      </SidebarMenuButton>
      {typeof count === "number" ? <SidebarMenuBadge>{count}</SidebarMenuBadge> : null}
    </SidebarMenuItem>
  );
}

/** Adds a project or label from the sidebar without opening the manage screen. */
function InlineAdd({ noun, onAdd }: { noun: "project" | "label"; onAdd: (name: string) => void }) {
  const [name, setName] = useState("");
  const trimmed = name.trim();

  return (
    <form
      className="flex items-center gap-1 px-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!trimmed) return;
        onAdd(trimmed);
        setName("");
      }}
    >
      <VoiceInput
        wrapperClassName="min-w-0 flex-1"
        value={name}
        className="h-9 md:h-8"
        maxLength={60}
        aria-label={`New ${noun}`}
        placeholder={`New ${noun}`}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" variant="ghost" size="icon" className="size-9 shrink-0 md:size-8" disabled={!trimmed} aria-label={`Add ${noun}`}>
        <Plus />
      </Button>
    </form>
  );
}
