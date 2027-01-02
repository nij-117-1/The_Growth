// src/features/sessions/components/session-bar.tsx
/**
 * Session switcher. A compact button shows the active session; it opens a
 * panel (bottom sheet on phones, side panel on larger screens) with the
 * sessions grouped by when they were used. Each has a menu to rename,
 * duplicate or delete it, and a search box appears once the list is long. Renders nothing when the page
 * is not wrapped in `ToolSessions`.
 */
"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Check, ChevronsUpDown, Copy, FolderClock, MoreVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { InNavbar } from "@/features/navigation/components/NavbarSlot";
import { useSessions } from "./tool-sessions";
import { PLACE_FILTER_ALL, parsePlaceValue, placeLabel, placeMatchesFilter, placeValue } from "../lib/session-place";

/** Lists longer than this get a search box. */
const SEARCH_FROM = 6;

function groupOf(iso: string): string {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const time = new Date(iso).getTime();
  if (time >= start.getTime()) return "Today";
  return time >= start.getTime() - 6 * 86_400_000 ? "This week" : "Earlier";
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 60_000) return "just now";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

function useIsWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

/** `inline` renders the button where it is placed, with the session's name, instead of in the navbar. */
export function SessionBar({ className, inline = false }: { className?: string; inline?: boolean }) {
  const sessions = useSessions();
  const wide = useIsWide();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  // Shows only the sessions of one skill, one subskill, or General.
  const [placeFilter, setPlaceFilter] = useState(PLACE_FILTER_ALL);
  // Rename starts from a menu, which would otherwise take the focus back from the name field.
  const renaming = useRef(false);

  // Picker pages show the session list on the main page instead of the navbar.
  if (!sessions || sessions.picker) return null;
  const { active, label } = sessions;
  // Only tools that are per skill have places, so only they show one.
  const placeText = sessions.places.length > 0 ? placeLabel(active.place, sessions.places) : "";
  const needle = query.trim().toLowerCase();
  const shown = sessions.sessions
    .filter((item) => item.name.toLowerCase().includes(needle) && placeMatchesFilter(item.place, placeFilter))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const groups = ["Today", "This week", "Earlier"]
    .map((title) => ({ title, items: shown.filter((item) => groupOf(item.updatedAt) === title) }))
    .filter((group) => group.items.length > 0);

  function startRename(id: string, name: string) {
    setEditingId(id);
    setDraftName(name);
  }

  function commitRename() {
    if (editingId) sessions?.rename(editingId, draftName);
    setEditingId(null);
  }

  const Placement = inline ? Fragment : InNavbar;

  return (
    <Placement>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "relative gap-2",
            inline ? "h-11 min-w-0 max-w-full shrink px-2.5 md:max-w-96 lg:h-9" : "size-10 shrink-0 px-0 md:h-9 2xl:w-auto 2xl:max-w-48 2xl:px-2.5",
            className
          )}
          aria-label={`Sessions. Current: ${active.name}${sessions.offline ? ". Saved on this device only" : ""}`}
        >
          <FolderClock className="h-4 w-4 shrink-0 text-muted-foreground" />
          {inline && <span className="hidden shrink-0 text-muted-foreground sm:inline">Session</span>}
          <span className={cn("min-w-0 truncate text-left", inline ? "font-semibold" : "hidden 2xl:inline")}>{active.name}</span>
          {inline && placeText && <span className="hidden min-w-0 truncate text-xs text-muted-foreground md:inline">{placeText}</span>}
          <span
            className={cn(
              inline
                ? "shrink-0 rounded bg-muted px-1 text-xs text-muted-foreground"
                : "absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-primary-foreground 2xl:static 2xl:min-w-0 2xl:rounded 2xl:bg-muted 2xl:text-xs 2xl:text-muted-foreground"
            )}
          >
            {sessions.sessions.length}
          </span>
          <ChevronsUpDown className={cn("h-3.5 w-3.5 shrink-0 text-muted-foreground", !inline && "hidden md:block")} />
          {sessions.offline && (
            <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-warning" />
          )}
        </Button>
      </SheetTrigger>

      <SheetContent side={wide ? "right" : "bottom"} className="max-h-[85dvh] gap-0 p-0 max-md:[&>[data-slot=sheet-close]]:size-11 md:max-h-none">
        <SheetHeader className="gap-3 border-b p-4">
          <div className="pr-12">
            <SheetTitle>Your {label}s</SheetTitle>
            <SheetDescription>Saved to your account, on every device.</SheetDescription>
          </div>
          <Button
            type="button"
            disabled={sessions.busy}
            className="h-11 w-full gap-2 sm:h-11 md:h-9"
            onClick={() => {
              // A new session starts where this one is: the same skill and subskill.
              sessions.create(undefined, active.place ?? null);
              setOpen(false);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden />
            New {label}
          </Button>
          {sessions.places.length > 0 && (
            <div className="space-y-1">
              <label htmlFor="session-place" className="text-sm font-medium">
                This {label} is for
              </label>
              <select
                id="session-place"
                value={placeValue(active.place)}
                disabled={sessions.busy}
                onChange={(event) => {
                  const next = parsePlaceValue(event.target.value);
                  if (next !== undefined) sessions.setPlace(active.id, next);
                }}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm md:h-9"
              >
                <option value="general">General (no skill)</option>
                {sessions.places.map((skill) => (
                  <Fragment key={skill.skillId}>
                    <option value={placeValue({ skillId: skill.skillId, subskillId: null })}>{skill.name}</option>
                    {skill.subskills
                      .filter((item) => !item.archived)
                      .map((item) => (
                        <option key={item.id} value={placeValue({ skillId: skill.skillId, subskillId: item.id })}>
                          {`${skill.name} · ${item.name}`}
                        </option>
                      ))}
                  </Fragment>
                ))}
              </select>
              {placeText && <p className="text-xs text-muted-foreground">Saved work stays with the skill it was made for.</p>}
            </div>
          )}
          {sessions.places.length > 0 && (
            <div className="space-y-1">
              <label htmlFor="session-filter" className="text-sm font-medium">
                Show {label}s for
              </label>
              <select
                id="session-filter"
                value={placeFilter}
                onChange={(event) => setPlaceFilter(event.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm md:h-9"
              >
                <option value={PLACE_FILTER_ALL}>All {label}s</option>
                <option value="general">General (no skill)</option>
                {sessions.places.map((skill) => (
                  <Fragment key={skill.skillId}>
                    <option value={`skill:${skill.skillId}`}>{`${skill.name} (all subtopics)`}</option>
                    {skill.subskills
                      .filter((item) => !item.archived)
                      .map((item) => (
                        <option key={item.id} value={`sub:${skill.skillId}:${item.id}`}>
                          {`${skill.name} · ${item.name}`}
                        </option>
                      ))}
                  </Fragment>
                ))}
              </select>
            </div>
          )}
          {sessions.sessions.length > SEARCH_FROM && (
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={`Search your ${label}s`}
              placeholder="Search by name"
              className="h-11 md:h-9"
            />
          )}
        </SheetHeader>

        {sessions.offline && (
          <p role="status" className="border-b border-warning/40 bg-warning/10 px-4 py-2 text-xs">
            Can&apos;t reach the server, so this work is saved on this device only.
          </p>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {groups.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches that name.</p>}
          {groups.map((group) => (
            <section key={group.title} aria-label={group.title}>
              <h3 className="px-3 pt-3 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{group.title}</h3>
              <ul className="space-y-0.5">
                {group.items.map((session) => {
                  const isActive = session.id === sessions.activeId;
                  return (
                    <li
                      key={session.id}
                      className={cn(
                        "relative rounded-lg",
                        isActive
                          ? "bg-primary/12 before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-primary"
                          : "hover:bg-muted"
                      )}
                    >
                      {editingId === session.id ? (
                        <form
                          className="flex items-center gap-1 p-1"
                          onSubmit={(event) => {
                            event.preventDefault();
                            commitRename();
                          }}
                        >
                          <VoiceInput
                            autoFocus
                            value={draftName}
                            onChange={(event) => setDraftName(event.target.value)}
                            aria-label="Session name"
                            wrapperClassName="min-w-0 flex-1"
                            className="h-11 sm:h-11 md:h-9"
                            maxLength={60}
                          />
                          <Button type="submit" size="icon" className="size-11 md:size-9" aria-label="Save name">
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button type="button" size="icon" variant="ghost" className="size-11 md:size-9" aria-label="Cancel rename" onClick={() => setEditingId(null)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </form>
                      ) : confirmDeleteId === session.id ? (
                        <div className="flex flex-wrap items-center gap-2 p-2">
                          <p className="min-w-0 flex-1 basis-40 break-words text-sm">Delete “{session.name}”? This cannot be undone.</p>
                          <Button
                            type="button"
                            variant="destructive"
                            className="h-11 md:h-8"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              sessions.remove(session.id);
                            }}
                          >
                            Delete
                          </Button>
                          <Button type="button" variant="ghost" className="h-11 md:h-8" onClick={() => setConfirmDeleteId(null)}>
                            Keep
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            className="flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-lg px-3 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-current={isActive ? "true" : undefined}
                            onClick={() => {
                              sessions.switchTo(session.id);
                              setOpen(false);
                            }}
                          >
                            <span className={cn("w-full truncate text-sm", isActive ? "font-semibold" : "font-medium")}>{session.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {sessions.places.length > 0 && `${placeLabel(session.place, sessions.places)} · `}
                              {isActive ? "Open now" : `Used ${relativeTime(session.updatedAt)}`}
                            </span>
                          </button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" size="icon" variant="ghost" className="mr-1 size-11 md:size-8" aria-label={`Actions for ${session.name}`}>
                                <MoreVertical className="h-4 w-4" aria-hidden />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              onCloseAutoFocus={(event) => {
                                if (!renaming.current) return;
                                renaming.current = false;
                                event.preventDefault();
                              }}
                            >
                              <DropdownMenuItem
                                className="max-md:min-h-11"
                                onSelect={() => {
                                  renaming.current = true;
                                  startRename(session.id, session.name);
                                }}
                              >
                                <Pencil aria-hidden /> Rename
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="max-md:min-h-11"
                                onSelect={() => {
                                  sessions.duplicate(session.id);
                                  setOpen(false);
                                }}
                              >
                                <Copy aria-hidden /> Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuItem className="max-md:min-h-11" variant="destructive" onSelect={() => setConfirmDeleteId(session.id)}>
                                <Trash2 aria-hidden /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
    </Placement>
  );
}
