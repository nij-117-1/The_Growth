// src/features/sessions/components/session-list.tsx
/**
 * Main-page session list for picker tools. The user picks a session here
 * before the tool form appears. The last opened session comes first, marked
 * "Continue". Each row opens the session; the icon buttons rename, duplicate
 * or delete it. Delete uses a two-tap confirm.
 */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: one heading, a "continue" row instead of a table.
"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Copy, MoreVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { VoiceInput } from "@/features/voice";
import { cn } from "@/lib/utils";
import type { SessionMeta } from "./tool-sessions";

const CONFIRM_WINDOW_MS = 4000;

function formatUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

interface SessionListProps {
  label: string;
  /** The app's name. Shown as the page heading, with the list heading under it. */
  title?: string;
  /** What the tool is for. */
  description?: string | null;
  sessions: SessionMeta[];
  activeId: string;
  busy: boolean;
  offline: boolean;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onRename: (id: string, name: string) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
}

export function SessionList({
  label,
  title,
  description,
  sessions,
  activeId,
  busy,
  offline,
  onOpen,
  onCreate,
  onRename,
  onDuplicate,
  onRemove,
}: SessionListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = setTimeout(() => setConfirmDeleteId(null), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);

  function commitRename() {
    if (editingId) onRename(editingId, draftName);
    setEditingId(null);
  }

  // Phones: the row actions live in a bottom sheet, so the name gets the full width.
  const [menuId, setMenuId] = useState<string | null>(null);
  const menuSession = sessions.find((session) => session.id === menuId) ?? null;
  // Rename starts after the sheet has closed, or its focus trap would take the focus back.
  const renameAfterClose = useRef<SessionMeta | null>(null);

  function closeMenu() {
    setMenuId(null);
    setConfirmDeleteId(null);
  }

  // The session to carry on with comes first.
  const ordered = [...sessions].sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId));
  const ListHeading = title ? "h2" : "h1";

  return (
    <section
      aria-labelledby="session-list-heading"
      className="mx-auto w-full max-w-4xl space-y-5 max-md:flex max-md:flex-col max-md:gap-4 max-md:space-y-0"
    >
      <header className="flex flex-col gap-3 border-border max-md:contents sm:flex-row sm:items-end sm:justify-between sm:gap-6 md:border-b md:pb-4">
        <div className="min-w-0 space-y-1">
          {title && <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>}
          <ListHeading
            id="session-list-heading"
            className={title ? "sr-only" : "text-2xl font-semibold tracking-tight"}
          >
            Your {label} sessions
          </ListHeading>
          {description && <p className="max-w-2xl text-sm text-foreground">{description}</p>}
          {!description && (
            <p className="max-w-2xl text-sm text-muted-foreground">
              Pick up where you left off or start a new one. Each session keeps its own inputs and results, on every device.
            </p>
          )}
        </div>
        <Button
          type="button"
          disabled={busy}
          className="h-11 shrink-0 gap-2 max-md:sticky max-md:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-md:z-10 max-md:order-last max-md:h-12 max-md:text-base max-md:shadow-lg max-md:disabled:opacity-100 sm:h-11 md:h-9"
          onClick={onCreate}
        >
          <Plus className="h-4 w-4" aria-hidden />
          New session
        </Button>
      </header>

      {offline && (
        <p role="status" className="rounded-md border border-warning/40 bg-warning/10 px-4 py-2 text-xs">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      )}

      <div>
        {sessions.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            No sessions yet. Start a new one to begin.
          </p>
        )}

        <ul role="list" className="space-y-2">
          {ordered.map((session) => {
            const isEditing = editingId === session.id;
            const confirming = confirmDeleteId === session.id;
            const isLast = session.id === activeId;

            return (
              <li
                key={session.id}
                className={cn(
                  "flex items-center gap-2 rounded-xl border bg-card py-1.5 pr-2 pl-3 transition-colors focus-within:border-ring hover:border-primary/50 sm:pr-3",
                  isLast ? "border-primary/50 bg-primary/5 py-3" : "border-border"
                )}
              >
                {isEditing ? (
                  <form
                    className="flex min-w-0 flex-1 items-center gap-2"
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
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onOpen(session.id)}
                      className="group flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex w-full min-w-0 items-center gap-2 max-md:flex-wrap max-md:gap-x-2 max-md:gap-y-0.5">
                          <span className={cn("truncate text-sm font-medium group-hover:underline max-md:line-clamp-2 max-md:whitespace-normal max-md:break-words", isLast && "text-base font-semibold")}>
                            {session.name}
                          </span>
                          {isLast && (
                            <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                              Last opened
                            </span>
                          )}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Used <time dateTime={session.updatedAt}>{formatUpdated(session.updatedAt)}</time>
                        </span>
                      </span>
                      {isLast && (
                        <span aria-hidden className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground max-sm:hidden">
                          Continue
                          <ArrowRight className="size-4" />
                        </span>
                      )}
                    </button>

                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-11 md:hidden"
                      aria-label={`Actions for ${session.name}`}
                      aria-haspopup="dialog"
                      disabled={busy}
                      onClick={() => setMenuId(session.id)}
                    >
                      <MoreVertical className="h-5 w-5" aria-hidden />
                    </Button>

                    <div className="flex items-center justify-end gap-1 max-md:hidden">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-11 md:size-8"
                        aria-label={`Rename ${session.name}`}
                        disabled={busy}
                        onClick={() => {
                          setEditingId(session.id);
                          setDraftName(session.name);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-11 md:size-8"
                        aria-label={`Duplicate ${session.name}`}
                        disabled={busy}
                        onClick={() => onDuplicate(session.id)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size={confirming ? "default" : "icon"}
                        variant={confirming ? "destructive" : "ghost"}
                        className={cn(confirming ? "h-11 px-3 sm:h-11 md:h-8" : "size-11 md:size-8")}
                        aria-label={confirming ? `Confirm deleting ${session.name}` : `Delete ${session.name}`}
                        disabled={busy}
                        onClick={() => {
                          if (confirming) {
                            setConfirmDeleteId(null);
                            onRemove(session.id);
                          } else {
                            setConfirmDeleteId(session.id);
                          }
                        }}
                      >
                        {confirming ? "Delete?" : <Trash2 className="h-4 w-4" />}
                      </Button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <Sheet open={menuSession !== null} onOpenChange={(next) => !next && closeMenu()}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] gap-0 overflow-y-auto pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>[data-slot=sheet-close]]:size-11"
          onCloseAutoFocus={(event) => {
            const target = renameAfterClose.current;
            if (!target) return;
            renameAfterClose.current = null;
            event.preventDefault();
            setEditingId(target.id);
            setDraftName(target.name);
          }}
        >
          {menuSession && (
            <>
              <SheetHeader className="pr-14">
                <SheetTitle className="break-words">{menuSession.name}</SheetTitle>
                <SheetDescription>Used {formatUpdated(menuSession.updatedAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-2 px-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 justify-start gap-3 text-base"
                  disabled={busy}
                  onClick={() => {
                    renameAfterClose.current = menuSession;
                    closeMenu();
                  }}
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                  Rename
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 justify-start gap-3 text-base"
                  disabled={busy}
                  onClick={() => {
                    closeMenu();
                    onDuplicate(menuSession.id);
                  }}
                >
                  <Copy className="h-4 w-4" aria-hidden />
                  Duplicate
                </Button>
                <Button
                  type="button"
                  variant={confirmDeleteId === menuSession.id ? "destructive" : "outline"}
                  className="mt-2 h-12 justify-start gap-3 text-base text-destructive"
                  disabled={busy}
                  onClick={() => {
                    if (confirmDeleteId !== menuSession.id) {
                      setConfirmDeleteId(menuSession.id);
                      return;
                    }
                    closeMenu();
                    onRemove(menuSession.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  {confirmDeleteId === menuSession.id ? "Tap again to delete" : "Delete"}
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
