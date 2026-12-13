// src/features/agent-builder/components/chat/chat-header.tsx
/**
 * Context header for the active conversation. Shows the thread title and agent,
 * with mobile history navigation and the new-chat action.
 */
"use client";

import { Bot, Brain, PanelLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChatHeaderProps {
  title: string;
  agentName?: string;
  hasAgent: boolean;
  onOpenHistory: () => void;
  onNewThread: () => void;
  /** Omitted for agents without memory, such as A2A agents. */
  onOpenMemory?: () => void;
}

export function ChatHeader({
  title,
  agentName,
  hasAgent,
  onOpenHistory,
  onNewThread,
  onOpenMemory,
}: ChatHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b bg-background/90 px-3 backdrop-blur sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenHistory}
          aria-label="Open conversation history"
        >
          <PanelLeft />
        </Button>
        <div className="hidden size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-blue-500/10 text-primary sm:flex">
          <Bot className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {hasAgent && <span className="size-1.5 rounded-full bg-emerald-500" />}
            <span className="truncate">{agentName || "Agent chat"}</span>
          </div>
        </div>
      </div>

      {hasAgent && (
        <div className="flex shrink-0 items-center gap-2">
          {onOpenMemory && (
            <Button variant="outline" size="sm" onClick={onOpenMemory}>
              <Brain />
              <span className="hidden sm:inline">Memory</span>
              <span className="sr-only sm:hidden">Memory</span>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onNewThread}>
            <Plus />
            <span className="hidden sm:inline">New chat</span>
            <span className="sr-only sm:hidden">New chat</span>
          </Button>
        </div>
      )}
    </header>
  );
}
