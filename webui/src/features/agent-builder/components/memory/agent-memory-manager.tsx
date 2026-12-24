// src/features/agent-builder/components/memory/agent-memory-manager.tsx
/**
 * Memory page content. Pick an agent (a list on wider screens, a native picker on
 * phones) to view and edit what it remembers about you. Agents with memory turned off show a hint to enable it
 * in the agent editor.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Brain } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { MemoryEditor } from "./memory-editor";

export interface MemoryAgent {
  id: string;
  name: string;
  description: string;
  memoryEnabled: boolean;
}

interface AgentMemoryManagerProps {
  agents: MemoryAgent[];
}

export function AgentMemoryManager({ agents }: AgentMemoryManagerProps) {
  const [selectedId, setSelectedId] = useState(() => (agents.find((agent) => agent.memoryEnabled) ?? agents[0])?.id ?? "");
  const selected = agents.find((agent) => agent.id === selectedId);

  if (agents.length === 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No agents yet. Create one in{" "}
          <Link href="/agent-builder/setup" className="font-medium text-primary underline-offset-4 hover:underline">
            My agents
          </Link>
          .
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
          onChange={(event) => setSelectedId(event.target.value)}
          className="h-11 w-full min-w-0 truncate rounded-lg border border-input bg-background px-2.5 text-base font-normal text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name} ({agent.memoryEnabled ? "memory on" : "memory off"})
            </option>
          ))}
        </select>
      </label>

      <Card className="h-fit max-md:hidden">
        <CardHeader>
          <CardTitle className="text-base">Agents</CardTitle>
        </CardHeader>
        <CardContent className="max-h-56 space-y-1 overflow-y-auto lg:max-h-none">
          {agents.map((agent) => (
            <button
              key={agent.id}
              type="button"
              onClick={() => setSelectedId(agent.id)}
              aria-pressed={agent.id === selectedId}
              className={cn(
                "flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                agent.id === selectedId && "bg-muted font-medium",
              )}
            >
              <span className="truncate">{agent.name}</span>
              {agent.memoryEnabled ? (
                <Badge variant="secondary">On</Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">Off</Badge>
              )}
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Not clipped on phones, so the editor's action bar can stick to the screen. */}
      {selected && (
        <Card className="min-w-0 max-md:overflow-visible">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base wrap-anywhere">
              <Brain className="size-4 shrink-0 text-primary" aria-hidden="true" />
              Memory for {selected.name}
            </CardTitle>
            <CardDescription>
              {selected.memoryEnabled
                ? "What this agent remembers about you. It is used in every chat with this agent. You can edit it, and the agent may update it during chats. Clear the text to forget everything."
                : "Memory is off for this agent. Turn on \"Remember users across chats\" in the agent's settings to let it remember you."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selected.memoryEnabled ? (
              <MemoryEditor key={selected.id} agentId={selected.id} />
            ) : (
              <Link href={`/agent-builder/setup/${selected.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline">
                Edit this agent
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
