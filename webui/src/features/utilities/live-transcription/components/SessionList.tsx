"use client";

// src/features/utilities/live-transcription/components/SessionList.tsx
/** Saved sessions, newest first. Shows which one is recording and lets the user delete one. */
import { Mic, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TranscriptSession } from "../types";
import { useIsClient } from "../lib/use-is-client";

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
  const mounted = useIsClient();
  if (sessions.length === 0) {
    return <p className="px-1 text-sm text-muted-foreground">Your recordings are saved here, one per session.</p>;
  }

  return (
    <ul className="space-y-1" aria-label="Sessions">
      {sessions.map((session) => {
        const active = session.id === selectedId;
        const recording = session.id === recordingId;
        return (
          <li key={session.id} className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={() => onSelect(session.id)}
              disabled={locked && !active}
              aria-current={active ? "true" : undefined}
              className={cn(
                "flex min-w-0 flex-1 flex-col gap-0.5 rounded-md px-3 py-2 text-left text-sm transition-colors",
                "hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active && "bg-primary/10 font-medium ring-1 ring-inset ring-primary/30",
              )}
            >
              <span className="flex items-center gap-2 truncate">
                {recording && <Mic role="img" className="size-3 shrink-0 text-destructive" aria-label="Recording" />}
                <span className="truncate">{session.title}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                <time dateTime={session.updatedAt}>{mounted ? formatDate(session.updatedAt) : ""}</time> ·{" "}
                {session.segments.length} {session.segments.length === 1 ? "segment" : "segments"}
              </span>
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 text-muted-foreground hover:text-destructive sm:size-11 lg:size-8"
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
