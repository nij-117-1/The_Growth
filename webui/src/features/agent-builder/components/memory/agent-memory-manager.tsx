// src/features/agent-builder/components/memory/agent-memory-manager.tsx
/**
 * Memory page content. Pick an agent (a list on wider screens, a native picker on
 * phones) to see its switches, memory files and recent changes.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { MemoryAgentSummary } from "../../actions/memory-actions";
import type { Ability } from "../../lib/memory-text";
import { AgentMemoryPanel } from "./agent-memory-panel";
import { confirmDiscard, useUnsavedWarning, type Draft } from "./use-unsaved-warning";

interface AgentMemoryManagerProps {
  agents: MemoryAgentSummary[];
  initialAgentId?: string;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a first-run message with a real example of what an agent keeps, instead of a bare pointer to another page.
export function AgentMemoryManager({ agents: initialAgents, initialAgentId }: AgentMemoryManagerProps) {
  const [agents, setAgents] = useState(initialAgents);
  const [selectedId, setSelectedId] = useState(
    () => (agents.find((agent) => agent.id === initialAgentId) ?? agents.find((agent) => agent.on.memory) ?? agents[0])?.id ?? "",
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  useUnsavedWarning(draft);
  const selected = agents.find((agent) => agent.id === selectedId);

  function select(id: string) {
    if (id === selectedId || !confirmDiscard(draft)) return;
    setDraft(null);
    setSelectedId(id);
  }

  function changeAbility(id: string, ability: Ability, on: boolean) {
    setAgents((list) => list.map((agent) => (agent.id === id ? { ...agent, on: { ...agent.on, [ability]: on } } : agent)));
  }

  if (agents.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-3 py-10 text-center text-sm text-muted-foreground">
          <p>
            No agents yet. Turn on a built-in agent or create one in{" "}
            <Link href="/agent-builder/setup" className="font-medium text-primary underline-offset-4 hover:underline">
              My agents
            </Link>
            .
          </p>
          <p className="mx-auto max-w-md text-xs">
            Once an agent is on, it keeps short notes about you here, such as your name and goals in <span className="font-mono text-foreground">MEMORY.md</span>.
            You can read and edit them at any time.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:gap-6 lg:grid-cols-[280px_1fr]">
      <label className="grid min-w-0 gap-1.5 text-sm font-medium md:hidden">
        Agent
        <select
          value={selectedId}
          onChange={(event) => select(event.target.value)}
          className="h-11 w-full min-w-0 truncate rounded-lg border border-input bg-background px-2.5 text-base font-normal text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name} ({agent.on.memory ? "memory on" : "memory off"})
            </option>
          ))}
        </select>
      </label>

      <Card className="h-fit max-md:hidden">
        <CardHeader>
          <CardTitle className="text-base">Agents</CardTitle>
        </CardHeader>
        <CardContent className="max-h-56 space-y-1 overflow-y-auto lg:max-h-[70vh]">
          {agents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => select(agent.id)}
              aria-pressed={agent.id === selectedId}
              className={cn(
                "flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                agent.id === selectedId && "bg-muted font-medium",
              )}
            >
              <span className="truncate">{agent.name}</span>
              {agent.on.memory ? (
                <Badge variant="secondary">On</Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">Off</Badge>
              )}
            </button>
          ))}
        </CardContent>
      </Card>

      {selected && (
        <AgentMemoryPanel
          key={selected.id}
          agent={selected}
          draft={draft}
          onDraftChange={setDraft}
          onAbilityChanged={(ability, on) => changeAbility(selected.id, ability, on)}
        />
      )}
    </div>
  );
}
