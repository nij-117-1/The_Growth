// src/features/sessions/components/session-list.tsx
/**
 * Main-page session table for picker tools. The user picks a session here
 * before the tool form appears. Each row opens the session; the icon buttons
 * rename, duplicate or delete it. Delete uses a two-tap confirm.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  return (
    <section aria-labelledby="session-list-heading" className="mx-auto w-full max-w-4xl space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 id="session-list-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
            Your {label} sessions
          </h2>
          {description && <p className="max-w-2xl text-sm text-foreground">{description}</p>}
          <p className="max-w-2xl text-sm text-muted-foreground">
            Pick a session to continue, or start a new one. Each session keeps its own inputs and results, and
            follows you to any device.
          </p>
        </div>
        <Button type="button" disabled={busy} className="h-11 shrink-0 gap-2 sm:h-9" onClick={onCreate}>
          <Plus className="h-4 w-4" aria-hidden />
          New session
        </Button>
      </header>

      {offline && (
        <p role="status" className="rounded-md border border-warning/40 bg-warning/10 px-4 py-2 text-xs">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      )}

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div
          aria-hidden
          className="hidden grid-cols-[minmax(0,1fr)_12rem_8.5rem] gap-3 border-b border-border bg-muted/40 px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground sm:grid"
        >
          <span>Name</span>
          <span>Last used</span>
          <span className="text-right">Actions</span>
        </div>

        {sessions.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No sessions yet. Start a new one to begin.
          </p>
        )}

        <ul role="list" className="divide-y divide-border">
          {sessions.map((session) => {
            const isEditing = editingId === session.id;
            const confirming = confirmDeleteId === session.id;
            const isLast = session.id === activeId;

            return (
              <li
                key={session.id}
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 sm:grid-cols-[minmax(0,1fr)_12rem_8.5rem]",
                  isLast && "bg-primary/5"
                )}
              >
                {isEditing ? (
                  <form
                    className="col-span-2 flex items-center gap-2 sm:col-span-3"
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
                      className="h-11 sm:h-9"
                      maxLength={60}
                    />
                    <Button type="submit" size="icon" className="size-11 sm:size-9" aria-label="Save name">
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-11 sm:size-9"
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
                      className="flex min-h-11 min-w-0 flex-col items-start justify-center rounded-md px-1 text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
                    >
                      <span className="flex w-full min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-medium">{session.name}</span>
                        {isLast && (
                          <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                            Last opened
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground sm:hidden">
                        Used {formatUpdated(session.updatedAt)}
                      </span>
                    </button>

                    <time dateTime={session.updatedAt} className="hidden text-sm text-muted-foreground sm:block">
                      {formatUpdated(session.updatedAt)}
                    </time>

                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-11 sm:size-8"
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
                        className="size-11 sm:size-8"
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
                        className={cn(confirming ? "h-11 px-3 sm:h-8" : "size-11 sm:size-8")}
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
    </section>
  );
}
