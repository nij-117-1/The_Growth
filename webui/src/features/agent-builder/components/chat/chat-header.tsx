// src/features/agent-builder/components/chat/chat-header.tsx
/**
 * Top bar of the chat. The agent dropdown is the place to switch agents (the
 * equivalent of a model picker). On a branch, a link leads back to the conversation
 * it came from. Memory and new chat are buttons on wide screens and move into the
 * overflow menu on phones.
 */
"use client";

import { Brain, ChevronDown, GitBranch, MoreHorizontal, PanelLeft, Plus, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface HeaderAgent {
  id: string;
  name: string;
  kind: "agent" | "a2a";
}

interface ChatHeaderProps {
  agents: HeaderAgent[];
  activeAgentId: string;
  title: string;
  /** Title of the conversation this one branched from, when it is a branch. */
  parentTitle?: string;
  onOpenParent?: () => void;
  onAgentChange: (agentId: string) => void;
  onOpenHistory: () => void;
  onNewThread: () => void;
  /** Omitted for agents without memory, such as A2A agents. */
  onOpenMemory?: () => void;
}

export function ChatHeader({
  agents,
  activeAgentId,
  title,
  parentTitle,
  onOpenParent,
  onAgentChange,
  onOpenHistory,
  onNewThread,
  onOpenMemory,
}: ChatHeaderProps) {
  const active = agents.find((agent) => agent.id === activeAgentId);
  const hasAgent = Boolean(active);

  return (
    <header className="shrink-0 border-b bg-background">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-1">
          <Button variant="ghost" size="icon" className="size-10 md:hidden" onClick={onOpenHistory} aria-label="Open conversation history">
            <PanelLeft />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 max-w-[12rem] gap-1.5 px-2.5 font-semibold sm:max-w-xs" aria-label="Switch agent">
                <span className="truncate">{active?.name ?? "Choose an agent"}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-56">
              {agents.map((agent) => (
                <DropdownMenuItem key={agent.id} onSelect={() => onAgentChange(agent.id)} className={agent.id === activeAgentId ? "font-semibold" : undefined}>
                  {agent.name}
                  {agent.kind === "a2a" && <span className="ml-auto text-xs text-muted-foreground">Remote</span>}
                </DropdownMenuItem>
              ))}
              {agents.length === 0 && <DropdownMenuItem disabled>No agents yet</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>

          {hasAgent && title && (
            <span className="hidden min-w-0 truncate text-sm text-muted-foreground md:inline" aria-hidden="true">
              / {title}
            </span>
          )}
        </div>

        {hasAgent && (
          <div className="flex shrink-0 items-center gap-1">
            {onOpenMemory && (
              <Button variant="ghost" size="sm" className="hidden md:inline-flex" onClick={onOpenMemory}>
                <Brain />
                Memory
              </Button>
            )}
            <Button variant="ghost" size="icon" className="size-10 md:hidden" onClick={onNewThread} aria-label="New chat">
              <Plus />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-10 md:hidden" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onNewThread} className="md:hidden">
                  <Plus /> New chat
                </DropdownMenuItem>
                {onOpenMemory && (
                  <DropdownMenuItem onSelect={onOpenMemory}>
                    <Brain /> Memory
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {onOpenParent && (
        <div className="flex items-center gap-2 border-t bg-muted/40 px-4 py-1.5 text-xs text-muted-foreground">
          <GitBranch className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">
            Branch of <span className="font-medium text-foreground">{parentTitle || "conversation"}</span>
          </span>
          <Button variant="ghost" size="sm" className="ml-auto h-7 px-2 text-xs" onClick={onOpenParent}>
            <Undo2 />
            Go to parent
          </Button>
        </div>
      )}
    </header>
  );
}
