"use client";

// src/features/tools/live-transcription/components/SessionList.tsx
/** Saved sessions, newest first. Shows which one is recording and lets the user delete one. */
import { Mic, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TranscriptSession } from "../types";

interface Props {
  sessions: TranscriptSession[];
  selectedId: string | null;
  recordingId: string | null;
  locked: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export function SessionList({ sessions, selectedId, recordingId, locked, onSelect, onDelete }: Props) {
  if (sessions.length === 0) {
    return <p className="px-1 text-sm text-muted-foreground">Your sessions will appear here.</p>;
  }

  return (
    <ul className="space-y-1" aria-label="Sessions">
      {sessions.map((session) => {
        const active = session.id === selectedId;
        const recording = session.id === recordingId;
        return (
          <li key={session.id} className="group flex items-stretch gap-1">
            <button
              type="button"
              onClick={() => onSelect(session.id)}
              disabled={locked && !active}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex min-w-0 flex-1 flex-col gap-0.5 rounded-md px-3 py-2 text-left text-sm transition-colors",
                "hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60",
                active && "bg-accent font-medium",
              )}
            >
              <span className="flex items-center gap-2 truncate">
                {recording && <Mic className="size-3 shrink-0 text-red-500" aria-label="Recording" />}
                <span className="truncate">{session.title}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                {formatDate(session.updatedAt)} · {session.segments.length} {session.segments.length === 1 ? "segment" : "segments"}
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={`Delete ${session.title}`}
              disabled={recording}
              onClick={() => onDelete(session.id)}
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
