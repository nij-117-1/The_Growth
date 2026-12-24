// src/features/agent-builder/components/chat/chat-header.tsx
/**
 * Top bar of the chat. The agent dropdown is the place to switch agents (the
 * equivalent of a model picker). On a branch, a link leads back to the conversation
 * it came from. Memory and new chat are buttons on wide screens and move into the
 * overflow menu on phones.
 */
"use client";

import { Brain, ChevronDown, Download, GitBranch, MoreHorizontal, PanelLeft, Pencil, Plus, Undo2 } from "lucide-react";
import Link from "next/link";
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
  /** Model name shown next to the agent so the reader knows what answers. */
  model?: string;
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
  /** Downloads the open conversation. Omitted when no conversation is open. */
  onExport?: () => void;
  /** Shows or hides the history list on desktop. */
  onToggleSidebar?: () => void;
  /** Opens the agent in the builder. Omitted for remote agents and for users who only chat. */
  editHref?: string;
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
  onExport,
  onToggleSidebar,
  editHref,
}: ChatHeaderProps) {
  const active = agents.find((agent) => agent.id === activeAgentId);
  const hasAgent = Boolean(active);

  return (
    <header className="shrink-0 border-b bg-background">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-1">
          <Button variant="ghost" size="icon" className="size-11 md:hidden" onClick={onOpenHistory} aria-label="Open conversation history">
            <PanelLeft />
          </Button>
          {onToggleSidebar && (
            <Button variant="ghost" size="icon" className="hidden size-9 md:inline-flex" onClick={onToggleSidebar} aria-label="Show or hide conversation list" title="Show or hide conversation list">
              <PanelLeft />
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-11 max-w-[11rem] gap-1.5 px-2.5 font-semibold sm:max-w-xs md:h-9" aria-label="Switch agent">
                <span className="truncate">{active?.name ?? "Choose an agent"}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-56">
              {agents.map((agent) => (
                <DropdownMenuItem key={agent.id} onSelect={() => onAgentChange(agent.id)} className={agent.id === activeAgentId ? "min-h-11 font-semibold md:min-h-8" : "min-h-11 md:min-h-8"}>
                  <span className="min-w-0 truncate">{agent.name}</span>
                  {(agent.kind === "a2a" || agent.model) && (
                    <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">
                      {agent.kind === "a2a" ? "Remote" : agent.model}
                    </span>
                  )}
                </DropdownMenuItem>
              ))}
              {agents.length === 0 && <DropdownMenuItem disabled>No agents yet</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>

          {active && (
            <span className="hidden max-w-[10rem] shrink-0 truncate rounded-full border bg-muted/50 px-2 py-0.5 text-xs text-muted-foreground sm:inline" title={active.model}>
              {active.kind === "a2a" ? "Remote agent" : active.model}
            </span>
          )}

          {hasAgent && title && (
            <span className="hidden min-w-0 truncate text-sm text-muted-foreground md:inline" aria-hidden="true">
              / {title}
            </span>
          )}
        </div>

        {hasAgent && (
          <div className="flex shrink-0 items-center gap-1">
            {onOpenMemory && (
              <Button variant="ghost" className="hidden h-9 md:inline-flex" onClick={onOpenMemory}>
                <Brain />
                Memory
              </Button>
            )}
            <Button variant="ghost" size="icon" className="size-11 md:hidden" onClick={onNewThread} aria-label="New chat">
              <Plus />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onOpenMemory && (
                  <DropdownMenuItem onSelect={onOpenMemory} className="min-h-11 md:hidden">
                    <Brain /> Memory
                  </DropdownMenuItem>
                )}
                {editHref && (
                  <DropdownMenuItem asChild className="min-h-11 md:min-h-8">
                    <Link href={editHref}>
                      <Pencil /> Edit agent
                    </Link>
                  </DropdownMenuItem>
                )}
                {onExport && (
                  <DropdownMenuItem onSelect={onExport} className="min-h-11 md:min-h-8">
                    <Download /> Export as Markdown
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {/* Phones have no room for the title in the bar, so it gets its own line. */}
      {hasAgent && title && (
        <p className="truncate border-t px-4 py-1 text-xs text-muted-foreground md:hidden" title={title}>
          {title}
        </p>
      )}

      {onOpenParent && (
        <div className="flex items-center gap-2 border-t bg-muted/40 px-4 py-1.5 text-xs text-muted-foreground">
          <GitBranch className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">
            Branch of <span className="font-medium text-foreground">{parentTitle || "conversation"}</span>
          </span>
          <Button variant="ghost" className="ml-auto h-11 px-3 text-xs md:h-8" onClick={onOpenParent}>
            <Undo2 />
            Go to parent
          </Button>
        </div>
      )}
    </header>
  );
}
