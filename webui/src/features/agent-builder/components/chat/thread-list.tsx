// src/features/agent-builder/components/chat/thread-list.tsx
/**
 * History list of conversations for the selected agent, with new, select,
 * delete and sort actions.
 */
"use client";

import { ArrowDownUp, MessageSquare, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn, relativeTime } from "@/lib/utils";
import type { ChatThread } from "../../lib/chat-threads";

interface ThreadListProps {
  threads: ChatThread[];
  selectedThread: string;
  onSelect: (threadId: string) => void;
  onDelete: (threadId: string) => void;
  onNewThread: () => void;
}

export function ThreadList({
  threads,
  selectedThread,
  onSelect,
  onDelete,
  onNewThread,
}: ThreadListProps) {
  const [newestFirst, setNewestFirst] = useState(true);
  const sortedThreads = [...threads].sort((a, b) => {
    const comparison = b.updatedAt.localeCompare(a.updatedAt);
    return newestFirst ? comparison : -comparison;
  });

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-3 py-3">
        <Button variant="outline" size="sm" className="flex-1 shadow-sm" onClick={onNewThread}>
          <Plus aria-hidden="true" />
          New chat
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Sort ${newestFirst ? "oldest" : "newest"} first`}
          title={newestFirst ? "Newest first" : "Oldest first"}
          onClick={() => setNewestFirst((current) => !current)}
        >
          <ArrowDownUp aria-hidden="true" />
        </Button>
      </div>
      <div className="flex items-center justify-between px-4 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <span>History</span>
        <span>{newestFirst ? "Newest" : "Oldest"}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="space-y-1 px-2 pb-3">
          {threads.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No conversations yet</p>
          ) : (
            sortedThreads.map((thread) => (
              <div
                role="button"
                tabIndex={0}
                aria-current={selectedThread === thread.id ? "true" : undefined}
                key={thread.id}
                className={cn(
                  "group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selectedThread === thread.id && "bg-background shadow-sm ring-1 ring-border",
                )}
                onClick={() => onSelect(thread.id)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(thread.id);
                  }
                }}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
                    selectedThread === thread.id && "bg-primary/10 text-primary",
                  )}
                >
                  <MessageSquare className="size-3.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {thread.title || "Untitled conversation"}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {relativeTime(thread.updatedAt)}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 opacity-60 transition-opacity hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  aria-label={`Delete ${thread.title || "conversation"}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (confirm("Delete this conversation?")) {
                      onDelete(thread.id);
                    }
                  }}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
