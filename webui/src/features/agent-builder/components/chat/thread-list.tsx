// src/features/agent-builder/components/chat/thread-list.tsx
/**
 * History of the selected agent's conversations, grouped by date and filtered by a
 * search box. Branches are marked with the conversation they came from.
 */
"use client";

import { GitBranch, MessageSquare, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { cn, relativeTime } from "@/lib/utils";
import type { ChatThread } from "../../lib/chat-threads";
import { groupThreadsByDate } from "../../lib/chat-branches";

interface ThreadListProps {
  threads: ChatThread[];
  selectedThread: string;
  onSelect: (threadId: string) => void;
  onDelete: (threadId: string) => void;
}

export function ThreadList({ threads, selectedThread, onSelect, onDelete }: ThreadListProps) {
  const [query, setQuery] = useState("");
  const titles = useMemo(() => new Map(threads.map((thread) => [thread.id, thread.title])), [threads]);

  const search = query.trim().toLowerCase();
  const visible = search ? threads.filter((thread) => thread.title.toLowerCase().includes(search)) : threads;
  const groups = groupThreadsByDate(visible);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <VoiceInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
            className="h-11 bg-background pl-8 text-base md:h-9 md:text-sm"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {threads.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">No conversations yet</p>
        )}
        {threads.length > 0 && visible.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">No chats match “{query.trim()}”</p>
        )}

        {groups.map((group) => (
          <section key={group.label} className="mb-3">
            <h3 className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted-foreground">{group.label}</h3>
            <ul className="space-y-0.5">
              {group.threads.map((thread) => {
                const selected = selectedThread === thread.id;
                const parentTitle = thread.parentThreadId ? titles.get(thread.parentThreadId) : undefined;
                const isBranch = Boolean(thread.parentThreadId);
                return (
                  <li key={thread.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-current={selected ? "true" : undefined}
                      className={cn(
                        "group flex w-full cursor-pointer min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected && "bg-accent",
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
                      {isBranch ? (
                        <GitBranch className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <MessageSquare className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{thread.title || "Untitled conversation"}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {isBranch
                            ? `Branch${parentTitle ? ` of ${parentTitle}` : ""} · ${relativeTime(thread.updatedAt)}`
                            : relativeTime(thread.updatedAt)}
                        </span>
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 text-muted-foreground opacity-100 hover:text-destructive md:size-8 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:focus-visible:opacity-100"
                        aria-label={`Delete ${thread.title || "conversation"}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (confirm("Delete this conversation?")) onDelete(thread.id);
                        }}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
