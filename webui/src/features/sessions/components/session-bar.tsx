// src/features/sessions/components/session-bar.tsx
/**
 * Session switcher. A compact button shows the active session; it opens a
 * panel (bottom sheet on phones, side panel on larger screens) to switch,
 * create, rename, duplicate or delete sessions. Renders nothing when the page
 * is not wrapped in `ToolSessions`.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, Copy, FolderClock, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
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

const CONFIRM_WINDOW_MS = 4000;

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

export function SessionBar({ className }: { className?: string }) {
  const sessions = useSessions();
  const wide = useIsWide();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = setTimeout(() => setConfirmDeleteId(null), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);

  // Picker pages show the session list on the main page instead of the navbar.
  if (!sessions || sessions.picker) return null;
  const { active, label } = sessions;

  function startRename(id: string, name: string) {
    setEditingId(id);
    setDraftName(name);
  }

  function commitRename() {
    if (editingId) sessions?.rename(editingId, draftName);
    setEditingId(null);
  }

  return (
    <InNavbar>
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "relative size-10 shrink-0 gap-2 px-0 md:h-9 2xl:w-auto 2xl:max-w-48 2xl:px-2.5",
            className
          )}
          aria-label={`Sessions. Current: ${active.name}${sessions.offline ? ". Saved on this device only" : ""}`}
        >
          <FolderClock className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="hidden min-w-0 truncate text-left 2xl:inline">{active.name}</span>
          <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-primary-foreground 2xl:static 2xl:min-w-0 2xl:rounded 2xl:bg-muted 2xl:text-xs 2xl:text-muted-foreground">
            {sessions.sessions.length}
          </span>
          <ChevronsUpDown className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground md:block" />
          {sessions.offline && (
            <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-warning" />
          )}
        </Button>
      </SheetTrigger>

      <SheetContent side={wide ? "right" : "bottom"} className="max-h-[85dvh] gap-0 p-0 max-md:[&>[data-slot=sheet-close]]:size-11 md:max-h-none">
        <SheetHeader className="border-b p-4 max-md:pr-14">
          <SheetTitle>Sessions</SheetTitle>
          <SheetDescription>
            Each {label} session keeps its own inputs and results. Sessions are saved to your account, so they follow you to any device.
          </SheetDescription>
        </SheetHeader>

        {sessions.offline && (
          <p role="status" className="border-b border-warning/40 bg-warning/10 px-4 py-2 text-xs">
            Can&apos;t reach the server, so this work is saved on this device only.
          </p>
        )}

        <div className="border-b p-3">
          <Button
            type="button"
            disabled={sessions.busy}
            className="h-11 sm:h-11 w-full gap-2 md:h-9"
            onClick={() => {
              sessions.create();
              setOpen(false);
            }}
          >
            <Plus className="h-4 w-4" />
            New session
          </Button>
        </div>

        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {sessions.sessions.map((session) => {
            const isActive = session.id === sessions.activeId;
            const isEditing = editingId === session.id;
            const confirming = confirmDeleteId === session.id;
            return (
              <li
                key={session.id}
                className={cn(
                  "rounded-lg border p-2",
                  isActive ? "border-primary/40 bg-primary/5" : "border-transparent hover:bg-muted/50"
                )}
              >
                {isEditing ? (
                  <form
                    className="flex items-center gap-2"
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
                      className="h-11 sm:h-11 md:h-8"
                      maxLength={60}
                    />
                    <Button type="submit" size="icon" className="size-11 md:size-9" aria-label="Save name">
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-11 md:size-9"
                      aria-label="Cancel rename"
                      onClick={() => setEditingId(null)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="flex min-h-11 min-w-0 flex-1 flex-col items-start justify-center rounded-md px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => {
                        sessions.switchTo(session.id);
                        setOpen(false);
                      }}
                    >
                      <span className="flex w-full items-center gap-1.5">
                        <span className="truncate text-sm font-medium">{session.name}</span>
                        {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Active" />}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Used {relativeTime(session.updatedAt)}
                      </span>
                    </button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-11 md:size-8"
                      aria-label={`Rename ${session.name}`}
                      onClick={() => startRename(session.id, session.name)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-11 md:size-8"
                      aria-label={`Duplicate ${session.name}`}
                      onClick={() => {
                        sessions.duplicate(session.id);
                        setOpen(false);
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size={confirming ? "default" : "icon"}
                      variant={confirming ? "destructive" : "ghost"}
                      className={cn(confirming ? "h-11 sm:h-11 px-3 md:h-8" : "size-11 md:size-8")}
                      aria-label={confirming ? `Confirm deleting ${session.name}` : `Delete ${session.name}`}
                      onClick={() => {
                        if (confirming) {
                          setConfirmDeleteId(null);
                          sessions.remove(session.id);
                        } else {
                          setConfirmDeleteId(session.id);
                        }
                      }}
                    >
                      {confirming ? "Delete?" : <Trash2 className="h-4 w-4" />}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
    </InNavbar>
  );
}
