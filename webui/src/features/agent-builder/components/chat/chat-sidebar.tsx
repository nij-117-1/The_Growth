// src/features/agent-builder/components/chat/chat-sidebar.tsx
/**
 * Conversation navigation for the chat page: agent picker plus the history of
 * the selected agent. Used in the desktop sidebar and the mobile sheet.
 */
"use client";

import { Bot, MessagesSquare } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AgentConfig } from "../../lib/agent-store";
import type { ChatThread } from "../../lib/chat-threads";
import { ThreadList } from "./thread-list";

interface ChatSidebarProps {
  agents: (Pick<AgentConfig, "id" | "name"> & { kind?: "agent" | "a2a" })[];
  threads: ChatThread[];
  selectedAgent: string;
  selectedThread: string;
  onAgentChange: (agentId: string) => void;
  onSelectThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onNewThread: () => void;
}

export function ChatSidebar({
  agents,
  threads,
  selectedAgent,
  selectedThread,
  onAgentChange,
  onSelectThread,
  onDeleteThread,
  onNewThread,
}: ChatSidebarProps) {
  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col bg-muted/20">
      <div className="border-b px-4 py-4">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessagesSquare className="size-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-heading text-sm font-semibold">Conversations</h1>
            <p className="text-xs text-muted-foreground">
              {threads.length} {threads.length === 1 ? "thread" : "threads"}
            </p>
          </div>
        </div>

        <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Active agent
        </label>
        <Select value={selectedAgent || undefined} onValueChange={onAgentChange}>
          <SelectTrigger className="h-10 w-full bg-background shadow-xs">
            <Bot className="size-4 text-primary" />
            <SelectValue placeholder="Select an agent" />
          </SelectTrigger>
          <SelectContent>
            {agents.map((agent) => (
              <SelectItem key={agent.id} value={agent.id}>
                {agent.name}
                {agent.kind === "a2a" && <span className="ml-2 text-xs text-muted-foreground">A2A</span>}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedAgent ? (
        <ThreadList
          threads={threads}
          selectedThread={selectedThread}
          onSelect={onSelectThread}
          onDelete={onDeleteThread}
          onNewThread={onNewThread}
        />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <Bot className="mb-3 size-7 text-muted-foreground/60" />
          <p className="text-sm font-medium">Choose an agent</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Select an agent above to view its conversations.
          </p>
        </div>
      )}
    </div>
  );
}
