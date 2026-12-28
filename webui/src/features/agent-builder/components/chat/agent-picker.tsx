// src/features/agent-builder/components/chat/agent-picker.tsx
/**
 * The agent list used by the desktop popover and the phone sheet. Each agent shows
 * what it is for, not only its name, and a search box filters a long list.
 */
"use client";

import { Check, Search } from "lucide-react";
import { Fragment, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { SHEET_ROW } from "./phone-sheet";
import { PersonaBadge } from "./persona-badge";
import { type HeaderAgent, SEARCH_THRESHOLD, groupAgents } from "./agent-groups";

/** A compact row for the desktop popover. */
const POPOVER_ROW =
  "flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-accent";

interface AgentPickerProps {
  agents: HeaderAgent[];
  activeAgentId: string;
  onPick: (agentId: string) => void;
  /** Phones use large sheet rows; desktop uses compact popover rows. */
  variant: "sheet" | "popover";
}

export function AgentPicker({ agents, activeAgentId, onPick, variant }: AgentPickerProps) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const groups = groupAgents(agents, query);
  const row = variant === "sheet" ? SHEET_ROW : POPOVER_ROW;

  return (
    <div className="space-y-1">
      {agents.length > SEARCH_THRESHOLD && (
        <div className="relative px-1 pb-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor={searchId} className="sr-only">Search agents</label>
          <Input
            id={searchId}
            type="search"
            value={query}
            placeholder="Search agents"
            onChange={(event) => setQuery(event.target.value)}
            className="h-10 pl-9 text-base md:text-sm"
          />
        </div>
      )}

      {agents.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No agents yet</p>}
      {agents.length > 0 && groups.length === 0 && (
        <p className="px-3 py-4 text-sm text-muted-foreground">No agent matches &ldquo;{query.trim()}&rdquo;.</p>
      )}

      {groups.map((group) => (
        <Fragment key={group.label}>
          <p className="px-3 pt-2 text-xs font-medium text-muted-foreground">{group.label}</p>
          <ul>
            {group.agents.map((agent) => {
              const isActive = agent.id === activeAgentId;
              return (
                <li key={agent.id}>
                  <button type="button" aria-current={isActive ? "true" : undefined} className={row} onClick={() => onPick(agent.id)}>
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="block truncate font-medium">{agent.name}</span>
                        {agent.persona && <PersonaBadge />}
                      </span>
                      {agent.description && <span className="line-clamp-2 block text-xs text-muted-foreground">{agent.description}</span>}
                      <span className="block truncate text-xs text-muted-foreground">{agent.kind === "a2a" ? "Remote agent" : agent.model}</span>
                    </span>
                    {isActive && <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </Fragment>
      ))}
    </div>
  );
}
