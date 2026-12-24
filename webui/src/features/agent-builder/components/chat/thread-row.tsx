// src/features/agent-builder/components/chat/thread-row.tsx
/**
 * One conversation in the history list. The row's select button, rename, and
 * delete are siblings, never nested, so each has its own name and keyboard focus.
 * Rename edits the title in place: Enter saves, Escape cancels, and leaving the field saves.
 */
"use client";

import { useRef, useState } from "react";
import { GitBranch, MessageSquare, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, relativeTime } from "@/lib/utils";
import type { ChatThread } from "../../lib/chat-threads";
import { TwoTapDeleteButton } from "../two-tap-delete-button";

interface ThreadRowProps {
  thread: ChatThread;
  selected: boolean;
  parentTitle?: string;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}

// Always visible at reduced opacity, so rename and delete can be found without hovering.
const ACTION_REVEAL = "opacity-70 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100";

export function ThreadRow({ thread, selected, parentTitle, onSelect, onRename, onDelete }: ThreadRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(thread.title);
  // Set once a rename is saved or cancelled, so the blur that follows Enter or Escape does nothing.
  const finished = useRef(false);

  const isBranch = Boolean(thread.parentThreadId);
  const label = thread.title || "Untitled conversation";
  const meta = isBranch
    ? `Branch${parentTitle ? ` of ${parentTitle}` : ""} · ${relativeTime(thread.updatedAt)}`
    : relativeTime(thread.updatedAt);

  function startRename() {
    finished.current = false;
    setDraft(thread.title);
    setEditing(true);
  }

  function finishRename(save: boolean) {
    if (finished.current) return;
    finished.current = true;
    setEditing(false);
    const next = draft.trim();
    if (save && next && next !== thread.title) onRename(next);
  }

  if (editing) {
    return (
      <li className="px-1 py-1">
        <Input
          aria-label="Conversation title"
          value={draft}
          maxLength={80}
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              finishRename(true);
            } else if (event.key === "Escape") {
              finishRename(false);
            }
          }}
          onBlur={() => finishRename(true)}
          className="h-11 bg-background text-base md:h-9 md:text-sm"
        />
      </li>
    );
  }

  return (
    <li
      className={cn(
        "group flex items-center gap-0.5 rounded-lg transition-colors hover:bg-accent",
        selected && "bg-accent",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className="flex min-h-14 md:min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {isBranch ? (
          <GitBranch className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        ) : (
          <MessageSquare className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base md:text-sm">{label}</span>
          <span className="block truncate text-xs text-muted-foreground">{meta}</span>
        </span>
      </button>
      <div className={cn("flex shrink-0 items-center", ACTION_REVEAL)}>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-foreground md:size-8"
          onClick={startRename}
          aria-label={`Rename ${label}`}
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
        <TwoTapDeleteButton label={label} onConfirm={onDelete} compact />
      </div>
    </li>
  );
}
