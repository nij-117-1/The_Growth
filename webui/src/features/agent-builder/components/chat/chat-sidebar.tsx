// src/features/agent-builder/components/chat/chat-sidebar.tsx
/**
 * History sidebar: a pinned New chat button and the conversation list. Used in the
 * desktop sidebar and the phone chat list, where the button sits at the bottom in
 * thumb reach. The agent is chosen in the top bar.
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
      <div className="px-3 pb-2 pt-3 max-md:order-last max-md:border-t max-md:bg-background max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          variant="outline"
          className="h-11 w-full justify-start gap-2 bg-background font-normal max-md:h-12 max-md:justify-center max-md:border-primary max-md:bg-primary max-md:text-base max-md:font-medium max-md:text-primary-foreground"
          onClick={onNewThread}
          disabled={!hasAgent}
        >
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
