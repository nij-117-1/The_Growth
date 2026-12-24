// src/features/learning/tutor-chat/components/sessions/SessionCard.tsx
/**
 * A single saved session row for the picker: shows the master topic, how long
 * ago it was updated, the message count, and a preview of the last message.
 * Clicking opens the session; a delete button is exposed to the parent.
 */
"use client";

import { MessagesSquare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { TutorChatSessionSummary } from "../../types";

/** Compact relative time, e.g. "3h ago", "2d ago", "Aug 1". */
function relativeTime(iso: string, asOf: number): string {
  const date = new Date(iso);
  const diffMs = asOf - date.getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface SessionCardProps {
  session: TutorChatSessionSummary;
  asOf: number;
  onOpen: (id: string) => void;
  onDelete: (session: TutorChatSessionSummary) => void;
  disabled?: boolean;
}

export function SessionCard({ session, asOf, onOpen, onDelete, disabled }: SessionCardProps) {
  const relative = relativeTime(session.updatedAt, asOf);

  // The open target and the delete button are siblings: nesting a button inside
  // another interactive element is invalid for keyboard and screen reader users.
  return (
    <Card className="group transition-colors hover:border-primary/50 hover:bg-muted/30 focus-within:border-primary/50">
      <CardContent className="flex items-start gap-3 p-4">
        <button
          type="button"
          onClick={() => onOpen(session.id)}
          aria-label={`Open session: ${session.title || session.master_topic}`}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MessagesSquare className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 space-y-1">
            <span className="block truncate text-sm font-semibold">
              {session.title || session.master_topic}
            </span>
            <span className="line-clamp-2 block text-sm text-muted-foreground">
              {session.lastMessage || "No messages yet."}
            </span>
            <span className="block text-xs text-muted-foreground/70">
              {session.messageCount} {session.messageCount === 1 ? "message" : "messages"}
              {" · "}
              <span suppressHydrationWarning>{relative}</span>
            </span>
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Delete session ${session.title || session.master_topic}`}
          className="size-11 shrink-0 text-muted-foreground hover:text-destructive md:size-7"
          disabled={disabled}
          onClick={() => onDelete(session)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}
