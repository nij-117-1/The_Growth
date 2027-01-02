// src/features/agent-builder/components/chat/chat-header.tsx
/**
 * Top bar of the chat. The agent picker switches agents: a popover on desktop, a
 * bottom sheet on phones. New chat and the canvas controls sit in the bar, so they
 * are one click away without scrolling to the composer. On a branch, a link leads
 * back to the conversation it came from.
 */
"use client";

import { Brain, Target, X, ChevronDown, Download, GitBranch, MessagesSquare, MoreHorizontal, PanelLeft, Pencil, Plus, SquarePen, Undo2 } from "lucide-react";
import Link from "next/link";
import type { Ref } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBackLayer } from "../use-back-layer";
import { AgentPicker } from "./agent-picker";
import type { HeaderAgent } from "./agent-groups";
import { PhoneSheet, SHEET_ROW } from "./phone-sheet";

export type { HeaderAgent } from "./agent-groups";

interface ChatHeaderProps {
  agents: HeaderAgent[];
  activeAgentId: string;
  title: string;
  /** Title of the conversation this one branched from, when it is a branch. */
  parentTitle?: string;
  onOpenParent?: () => void;
  /** The skill and subskill this chat is about, linking back to the skill page. */
  place?: { label: string; href: string };
  /** Goes to a chat with no skill. */
  onLeavePlace?: () => void;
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
  /** Where the conversation's Tools and Workspace buttons are drawn. */
  controlsRef?: Ref<HTMLDivElement>;
  /** An open conversation has Memory in its Tools menu, so the bar does not repeat it. */
  hasConversation?: boolean;
}

export function ChatHeader({
  agents,
  activeAgentId,
  title,
  parentTitle,
  onOpenParent,
  place,
  onLeavePlace,
  onAgentChange,
  onOpenHistory,
  onNewThread,
  onOpenMemory,
  onExport,
  onToggleSidebar,
  editHref,
  controlsRef,
  hasConversation,
}: ChatHeaderProps) {
  const active = agents.find((agent) => agent.id === activeAgentId);
  const hasAgent = Boolean(active);
  const [agentsOpen, setAgentsOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const agentsLayer = useBackLayer(() => setAgentsOpen(false));
  const actionsLayer = useBackLayer(() => setActionsOpen(false));
  const modelName = active?.kind === "a2a" ? "Remote agent" : active?.model;

  return (
    <header className="shrink-0 border-b bg-background">
      <div className="flex h-14 items-center justify-between gap-2 px-1.5 md:px-4">
        <div className="flex min-w-0 items-center gap-1 max-md:flex-1">
          <Button variant="ghost" size="icon" className="size-11 md:hidden" onClick={onOpenHistory} aria-label="Open conversation history">
            <MessagesSquare />
          </Button>
          {onToggleSidebar && (
            <Button variant="ghost" size="icon" className="hidden size-9 md:inline-flex" onClick={onToggleSidebar} aria-label="Show or hide conversation list" title="Show or hide conversation list">
              <PanelLeft />
            </Button>
          )}

          {/* Phones: agent name over the conversation title, one large target that opens the picker. */}
          <button
            type="button"
            onClick={() => {
              agentsLayer.enter();
              setAgentsOpen(true);
            }}
            aria-label={`Switch agent. ${active ? active.name : "None chosen"}`}
            aria-haspopup="dialog"
            className="flex h-12 min-w-0 flex-1 flex-col justify-center rounded-lg px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-accent md:hidden"
          >
            <span className="flex w-full items-center gap-1 text-base font-semibold">
              <span className="truncate">{active?.name ?? "Choose an agent"}</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </span>
            {active && <span className="w-full truncate text-xs text-muted-foreground">{title || modelName}</span>}
          </button>

          {/* Desktop: a searchable popover, so a long list of agents can be filtered. */}
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="hidden h-9 max-w-xs gap-1.5 px-2.5 font-semibold md:inline-flex" aria-label={`Switch agent. ${active ? active.name : "None chosen"}`}>
                <span className="truncate">{active?.name ?? "Choose an agent"}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            {/* Fixed width and a capped height: the list scrolls, and the footer stays in view. */}
            <PopoverContent align="start" className="flex max-h-[min(32rem,calc(100dvh-6rem))] w-96 max-w-[calc(100vw-2rem)] flex-col overflow-hidden p-2">
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                <AgentPicker
                  variant="popover"
                  agents={agents}
                  activeAgentId={activeAgentId}
                  onPick={(id) => {
                    setPickerOpen(false);
                    if (id !== activeAgentId) onAgentChange(id);
                  }}
                />
              </div>
              <div className="mt-1 shrink-0 border-t pt-1">
                <Link href="/agent-builder/setup" className="block rounded-md px-2 py-2 text-sm font-medium text-primary hover:underline">
                  Manage agents
                </Link>
              </div>
            </PopoverContent>
          </Popover>

          {hasAgent && title && (
            <span className="hidden min-w-0 truncate text-sm text-muted-foreground md:inline" aria-hidden="true">
              / {title}
            </span>
          )}
        </div>

        {hasAgent && (
          <div className="flex shrink-0 items-center gap-1">
            {onOpenMemory && !hasConversation && (
              <Button variant="ghost" className="hidden h-9 md:inline-flex" onClick={onOpenMemory}>
                <Brain />
                Memory
              </Button>
            )}
            {/* Tools and Workspace. Drawn by the conversation, which owns that state. */}
            <div ref={controlsRef} className="flex items-center gap-1" />
            <Button variant="outline" size="sm" className="hidden h-9 gap-1.5 md:inline-flex" onClick={onNewThread}>
              <SquarePen aria-hidden="true" />
              New chat
            </Button>
            <Button variant="ghost" size="icon" className="size-11 md:hidden" onClick={onNewThread} aria-label="New chat">
              <Plus />
            </Button>
            {/* Without anything to list there is no menu to open. */}
            <Button
              variant="ghost"
              size="icon"
              className="size-11 md:hidden"
              onClick={() => {
                actionsLayer.enter();
                setActionsOpen(true);
              }}
              aria-label="More actions"
              aria-haspopup="dialog"
              disabled={!onOpenMemory && !editHref && !onExport}
            >
              <MoreHorizontal />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden size-11 md:inline-flex" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {editHref && (
                  <DropdownMenuItem asChild className="min-h-8">
                    <Link href={editHref}>
                      <Pencil /> Edit agent
                    </Link>
                  </DropdownMenuItem>
                )}
                {onExport && (
                  <DropdownMenuItem onSelect={onExport} className="min-h-8">
                    <Download /> Export as Markdown
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      {place && (
        <div className="flex items-center gap-2 border-t bg-primary/5 px-4 text-xs text-muted-foreground">
          <Target className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="shrink-0">Chatting about</span>
          <Link href={place.href} className="min-w-0 truncate py-1.5 font-semibold text-foreground underline-offset-4 hover:underline">
            {place.label}
          </Link>
          {onLeavePlace && (
            <Button variant="ghost" className="ml-auto h-11 gap-1 px-3 text-xs md:h-8" onClick={onLeavePlace}>
              <X aria-hidden="true" />
              Leave skill
            </Button>
          )}
        </div>
      )}

      {onOpenParent && (
        <div className="flex items-center gap-2 border-t bg-muted/40 px-4 text-xs md:py-1.5 text-muted-foreground">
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

      <PhoneSheet open={agentsOpen} onOpenChange={(open) => !open && agentsLayer.leave()} title="Choose an agent" description="Your conversations are kept per agent.">
        <AgentPicker
          variant="sheet"
          agents={agents}
          activeAgentId={activeAgentId}
          onPick={(id) => agentsLayer.leave(id !== activeAgentId ? () => onAgentChange(id) : undefined)}
        />
        <Link href="/agent-builder/setup" className={SHEET_ROW}>
          Manage agents
        </Link>
      </PhoneSheet>

      <PhoneSheet open={actionsOpen} onOpenChange={(open) => !open && actionsLayer.leave()} title={title || active?.name || "Chat"} description="Actions for this chat.">
        {active && <p className="px-3 pb-2 text-xs text-muted-foreground">{active.name} · {modelName}</p>}
        {onOpenMemory && (
          <button
            type="button"
            className={SHEET_ROW}
            onClick={() => actionsLayer.leave(onOpenMemory)}
          >
            <Brain aria-hidden="true" /> Memory
          </button>
        )}
        {editHref && (
          <Link href={editHref} replace className={SHEET_ROW}>
            <Pencil className="size-5 text-muted-foreground" aria-hidden="true" /> Edit agent
          </Link>
        )}
        {onExport && (
          <button
            type="button"
            className={SHEET_ROW}
            onClick={() => actionsLayer.leave(onExport)}
          >
            <Download aria-hidden="true" /> Export as Markdown
          </button>
        )}
      </PhoneSheet>
    </header>
  );
}
