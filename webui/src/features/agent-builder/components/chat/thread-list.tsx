// src/features/agent-builder/components/chat/thread-list.tsx
/**
 * History of the selected agent's conversations, grouped by date. The search box
 * matches titles at once, and message text after a short pause (the server
 * searches the saved messages). Branches are marked with the conversation they came from.
 */
"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { searchChatThreads } from "../../actions/chat-actions";
import { groupThreadsByDate } from "../../lib/chat-branches";
import type { ChatThread } from "../../lib/chat-threads";
import { VoiceInput } from "@/features/voice";
import { ThreadRow } from "./thread-row";

const SEARCH_PAUSE_MS = 300;
/** Message search starts at this many characters, so a single letter doesn't scan every conversation. */
const MIN_MESSAGE_SEARCH = 2;

interface ThreadListProps {
  agentId: string;
  threads: ChatThread[];
  selectedThread: string;
  onSelect: (threadId: string) => void;
  onDelete: (threadId: string) => void;
  onRename: (threadId: string, title: string) => void;
}

export function ThreadList({ agentId, threads, selectedThread, onSelect, onDelete, onRename }: ThreadListProps) {
  const [query, setQuery] = useState("");
  const [messageMatches, setMessageMatches] = useState<{ query: string; ids: string[] } | null>(null);
  const [, startSearch] = useTransition();
  const titles = useMemo(() => new Map(threads.map((thread) => [thread.id, thread.title])), [threads]);

  const search = query.trim();
  const needle = search.toLowerCase();
  const searchesMessages = search.length >= MIN_MESSAGE_SEARCH;

  useEffect(() => {
    if (!searchesMessages) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      startSearch(async () => {
        try {
          const ids = await searchChatThreads(agentId, search);
          if (!cancelled) setMessageMatches({ query: search, ids });
        } catch {
          if (!cancelled) setMessageMatches({ query: search, ids: [] });
        }
      });
    }, SEARCH_PAUSE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [agentId, search, searchesMessages]);

  // Message results belong only to the query they were run for, so a stale list never shows.
  const contentIds = messageMatches && messageMatches.query === search ? new Set(messageMatches.ids) : null;
  const searchingMessages = searchesMessages && contentIds === null;
  const visible = needle
    ? threads.filter((thread) => thread.title.toLowerCase().includes(needle) || (contentIds?.has(thread.id) ?? false))
    : threads;
  const groups = groupThreadsByDate(visible);

  return (
    <div className="flex min-h-0 flex-1 flex-col max-md:pt-3">
      <div className="px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <VoiceInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            aria-label="Search chats by title or message text"
            className="h-11 bg-background pl-8 text-base md:h-9 md:text-sm"
          />
        </div>
        {searchingMessages && (
          <p role="status" className="px-1 pt-1.5 text-xs text-muted-foreground">
            Searching messages...
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-2 pb-3">
        {threads.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground max-md:text-sm">No conversations yet</p>
        )}
        {threads.length > 0 && visible.length === 0 && !searchingMessages && (
          <p className="px-3 py-6 text-center text-xs text-muted-foreground">No chats match “{search}”</p>
        )}

        {groups.map((group) => (
          <section key={group.label} className="mb-3">
            <h3 className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted-foreground">{group.label}</h3>
            <ul className="space-y-0.5">
              {group.threads.map((thread) => (
                <ThreadRow
                  key={thread.id}
                  thread={thread}
                  selected={selectedThread === thread.id}
                  parentTitle={thread.parentThreadId ? titles.get(thread.parentThreadId) : undefined}
                  onSelect={() => onSelect(thread.id)}
                  onRename={(title) => onRename(thread.id, title)}
                  onDelete={() => onDelete(thread.id)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
