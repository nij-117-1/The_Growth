// src/features/agent-builder/components/chat/chat-header.tsx
/**
 * Top bar of the chat. The agent dropdown is the place to switch agents (the
 * equivalent of a model picker). On a branch, a link leads back to the conversation
 * it came from. Phones get one bar with the chat list, the agent and conversation
 * title, and new chat; the agent picker and the other actions open as bottom sheets.
 */
"use client";

import { Brain, Check, ChevronDown, Download, GitBranch, MessagesSquare, MoreHorizontal, PanelLeft, Pencil, Plus, Undo2 } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBackLayer } from "../use-back-layer";
import { PhoneSheet, SHEET_ROW } from "./phone-sheet";
import { PersonaBadge } from "./persona-badge";

export interface HeaderAgent {
  id: string;
  name: string;
  kind: "agent" | "a2a";
  /** Model name shown next to the agent so the reader knows what answers. */
  model?: string;
  prebuilt?: boolean;
  personal?: boolean;
  /** Talk-only agent: no tools. Shows a Persona badge. */
  persona?: boolean;
  disabled?: boolean;
}

const GROUPS = [
  { label: "Prebuilt", has: (agent: HeaderAgent) => Boolean(agent.prebuilt) && !agent.disabled },
  { label: "Your own", has: (agent: HeaderAgent) => Boolean(agent.personal) },
  { label: "Shared", has: (agent: HeaderAgent) => !agent.prebuilt && !agent.personal },
  { label: "Turned off", has: (agent: HeaderAgent) => Boolean(agent.disabled) },
];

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
  const [agentsOpen, setAgentsOpen] = useState(false);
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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="hidden h-9 max-w-xs gap-1.5 px-2.5 font-semibold md:inline-flex" aria-label="Switch agent">
                <span className="truncate">{active?.name ?? "Choose an agent"}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-56">
              {GROUPS.filter((group) => agents.some(group.has)).map((group) => (
                <Fragment key={group.label}>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">{group.label}</DropdownMenuLabel>
                  {agents.filter(group.has).map((agent) => (
                    <DropdownMenuItem key={agent.id} onSelect={() => onAgentChange(agent.id)} className={agent.id === activeAgentId ? "min-h-8 font-semibold" : "min-h-8"}>
                      <span className="min-w-0 truncate">{agent.name}</span>
                      {agent.persona && <PersonaBadge />}
                      {(agent.kind === "a2a" || agent.model) && (
                        <span className="ml-auto truncate pl-3 text-xs text-muted-foreground">
                          {agent.kind === "a2a" ? "Remote" : agent.model}
                        </span>
                      )}
                    </DropdownMenuItem>
                  ))}
                </Fragment>
              ))}
              {agents.length === 0 && <DropdownMenuItem disabled>No agents yet</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="min-h-8">
                <Link href="/agent-builder/setup">Manage agents</Link>
              </DropdownMenuItem>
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
        {agents.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No agents yet</p>}
        {GROUPS.filter((group) => agents.some(group.has)).map((group) => (
          <Fragment key={group.label}>
            <p className="px-3 pt-2 text-xs font-medium text-muted-foreground">{group.label}</p>
            <ul>
              {agents.filter(group.has).map((agent) => (
                <li key={agent.id}>
                  <button
                    type="button"
                    aria-current={agent.id === activeAgentId ? "true" : undefined}
                    className={SHEET_ROW}
                    onClick={() => agentsLayer.leave(agent.id !== activeAgentId ? () => onAgentChange(agent.id) : undefined)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="block truncate font-medium">{agent.name}</span>
                        {agent.persona && <PersonaBadge />}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {agent.kind === "a2a" ? "Remote agent" : agent.model}
                      </span>
                    </span>
                    {agent.id === activeAgentId && <Check aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          </Fragment>
        ))}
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
