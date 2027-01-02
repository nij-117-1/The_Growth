// src/features/tools/tasks/components/TasksSidebar.tsx
/**
 * Tasks sidebar, modelled on Todoist: quick actions, the views with counts, projects and
 * labels (add inline, open to filter), and the tools that live in Tasks.
 * Views, projects and labels are links to /tasks?..., so the list state is in the URL.
 */
"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CalendarRange, Check, CheckSquare, Columns3, Folder, Inbox, Plus, Search, Sun, Tag, Timer, X, type LucideIcon } from "lucide-react";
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
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { SidebarBrand } from "@/components/layout/sidebar-brand";
import { VoiceInput } from "@/features/voice";
import { activeHref, TASKS_TOOL_ITEMS } from "@/features/navigation/lib/nav-index";
import { HABIT_VIEWS, HABIT_VIEW_LABELS, habitViewHref, parseHabitView } from "@/features/tools/daily-schedule/lib/views";
import { dateKey } from "../lib/dates";
import { isNameTaken } from "../lib/named-items";
import { scopeFromParams, scopeQuery, type TaskScope } from "../lib/scope";
import { filterTasks, TASK_VIEWS, VIEW_LABELS } from "../lib/tasks";
import type { NamedItem, TaskView } from "../types";
import { useTaskStore } from "../context/tasks-store-context";

const VIEW_ICONS: Record<TaskView, LucideIcon> = {
  inbox: Inbox,
  today: Sun,
  upcoming: CalendarDays,
  board: Columns3,
  calendar: CalendarRange,
  focus: Timer,
  completed: Check,
};
const VIEWS = TASK_VIEWS;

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

  /** Search and Add task keep the current list. Completed has no quick-add, so it falls back to Inbox. */
  const searchBase = onTasksPage && !managing ? scopeQuery(scope) : "view=inbox";
  const addBase = scope.view === "completed" ? "view=inbox" : searchBase;

  return (
    <Sidebar collapsible="offcanvas" aria-label="Tasks navigation">
      <SidebarBrand title="Tasks" icon={CheckSquare} href="/tasks" />
      <SidebarSeparator />
      <SidebarHeader>
        <div className="flex flex-col gap-1 px-2">
          <Button
            type="button"
            className="h-11 w-full justify-start md:h-9"
            onClick={() => {
              close();
              router.push(`/tasks?${addBase}&new=${Date.now()}`);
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

      <SidebarContent role="navigation" aria-label="Task lists and tools">
        {/* Tools first: Promises, Reminders, Counters and Daily Schedule sit above the task views. */}
        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {TASKS_TOOL_ITEMS.map((item) => (
                <NavItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                  active={activeHref(pathname, [item.href]) !== null}
                  onNavigate={close}
                >
                  {item.href === SCHEDULE_HREF && pathname === SCHEDULE_HREF ? (
                    <ScheduleViews current={parseHabitView(params.get("view"))} onNavigate={close} />
                  ) : null}
                </NavItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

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
            <SidebarMenu aria-busy={!store.loaded || undefined}>
              {!store.loaded && <SidebarMenuSkeleton showIcon />}
              {store.loaded && store.projects.length === 0 && (
                <li className="px-2 py-1 text-xs text-muted-foreground">No projects yet.</li>
              )}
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
            <InlineAdd noun="project" items={store.projects} onAdd={store.addProject} />
            <Link
              href="/tasks?manage=1"
              onClick={close}
              aria-current={managing ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center px-2 text-xs md:min-h-8 underline-offset-4 hover:underline",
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
            <SidebarMenu aria-busy={!store.loaded || undefined}>
              {!store.loaded && <SidebarMenuSkeleton showIcon />}
              {store.loaded && store.labels.length === 0 && (
                <li className="px-2 py-1 text-xs text-muted-foreground">No labels yet.</li>
              )}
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
            <InlineAdd noun="label" items={store.labels} onAdd={store.addLabel} />
          </SidebarGroupContent>
        </SidebarGroup>

      </SidebarContent>
    </Sidebar>
  );
}

const SCHEDULE_HREF = "/tasks/daily-schedule";

/** Daily Schedule's views, listed under it while it is open. Today is the default. */
function ScheduleViews({ current, onNavigate }: { current: string; onNavigate: () => void }) {
  return (
    <SidebarMenuSub aria-label="Daily Schedule views">
      {HABIT_VIEWS.map((view) => {
        const active = current === view;
        return (
          <SidebarMenuSubItem key={view}>
            <SidebarMenuSubButton asChild isActive={active} className="h-11 md:h-8 pointer-coarse:h-11">
              <Link href={habitViewHref(view)} onClick={onNavigate} aria-current={active ? "page" : undefined}>
                <span className="truncate">{HABIT_VIEW_LABELS[view]}</span>
              </Link>
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        );
      })}
    </SidebarMenuSub>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  active,
  count,
  onNavigate,
  children,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  count?: number | null;
  onNavigate: () => void;
  children?: ReactNode;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={label} className="h-11 md:h-8 pointer-coarse:h-11">
        <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}>
          <Icon />
          <span className="truncate">{label}</span>
        </Link>
      </SidebarMenuButton>
      {typeof count === "number" && count > 0 ? <SidebarMenuBadge>{count}</SidebarMenuBadge> : null}
      {children}
    </SidebarMenuItem>
  );
}

/** Adds a project or label from the sidebar. The field shows only when asked for. */
function InlineAdd({ noun, items, onAdd }: { noun: "project" | "label"; items: NamedItem[]; onAdd: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const trimmed = name.trim();
  const taken = isNameTaken(items, trimmed);
  const errorId = `new-${noun}-error`;

  function reset() {
    setName("");
    setOpen(false);
  }

  if (!open) {
    return (
      <Button type="button" variant="ghost" className="h-11 w-full justify-start px-2 text-muted-foreground md:h-8" onClick={() => setOpen(true)}>
        <Plus />
        New {noun}
      </Button>
    );
  }

  return (
    <form
      className="space-y-1 px-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!trimmed || taken) return;
        onAdd(trimmed);
        reset();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") reset();
      }}
    >
      <div className="flex items-center gap-1">
        <VoiceInput
          wrapperClassName="min-w-0 flex-1"
          autoFocus
          value={name}
          className="h-11 md:h-8"
          maxLength={60}
          aria-label={`New ${noun} name`}
          aria-invalid={taken || undefined}
          aria-describedby={taken ? errorId : undefined}
          placeholder={`${noun === "project" ? "Project" : "Label"} name`}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" disabled={!trimmed || taken} aria-label={`Add ${noun}`}>
          <Check />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" onClick={reset} aria-label="Cancel">
          <X />
        </Button>
      </div>
      {taken ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          A {noun} with this name already exists.
        </p>
      ) : null}
    </form>
  );
}
