// src/features/agent-builder/components/chat/chat-sidebar.tsx
/**
 * History sidebar: a pinned New chat button above the conversation list. Used in
 * the desktop sidebar and the mobile drawer. The agent is chosen in the top bar.
 */
"use client";

import { SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatThread } from "../../lib/chat-threads";
import { ThreadList } from "./thread-list";

interface ChatSidebarProps {
  agentId: string;
  threads: ChatThread[];
  selectedThread: string;
  hasAgent: boolean;
  onSelectThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onRenameThread: (threadId: string, title: string) => void;
  onNewThread: () => void;
}

export function ChatSidebar({
  agentId,
  threads,
  selectedThread,
  hasAgent,
  onSelectThread,
  onDeleteThread,
  onRenameThread,
  onNewThread,
}: ChatSidebarProps) {
  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col bg-muted/30">
      {/* Right padding on phones leaves room for the drawer's close button. */}
      <div className="px-3 pb-2 pt-3 pr-12 md:pr-3">
        <Button variant="outline" className="h-11 w-full justify-start gap-2 bg-background font-normal" onClick={onNewThread} disabled={!hasAgent}>
          <SquarePen className="size-4" aria-hidden="true" />
          New chat
        </Button>
      </div>
      <ThreadList
        agentId={agentId}
        threads={threads}
        selectedThread={selectedThread}
        onSelect={onSelectThread}
        onDelete={onDeleteThread}
        onRename={onRenameThread}
      />
    </div>
  );
}
