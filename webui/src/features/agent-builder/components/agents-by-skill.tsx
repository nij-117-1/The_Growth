/** One skill's agents, each with a switch for this skill and a way into Chat. */
"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { setAgentSkill } from "../actions/skill-scope-actions";
import { filterAgents, type OnFilter } from "../lib/agent-filter";
import { AgentListToolbar } from "./agent-list-toolbar";
import { ChatButton } from "./chat-button";

export interface SkillAgent {
  id: string;
  name: string;
  description: string;
  source: string;
  on: boolean;
  /** True when it is limited to selected skills. */
  selected: boolean;
  /** Set when it can't be switched here, with the reason. */
  locked?: string;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a search box and an All/On/Off filter sit above the list, because a skill can have 30+ agents; the list keeps the same rows, switches and Chat buttons.
export function AgentsBySkill({ skillId, agents }: { skillId: string; agents: SkillAgent[] }) {
  const [shown, flip] = useOptimistic(agents, (current, change: { id: string; on: boolean }) =>
    current.map((agent) => (agent.id === change.id ? { ...agent, on: change.on } : agent)),
  );
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<OnFilter>("all");
  // Filtered from the optimistic list, so a switch moves between On and Off at once.
  const visible = filterAgents(shown, query, filter, (agent) => agent.on);

  function set(id: string, on: boolean) {
    startTransition(async () => {
      flip({ id, on });
      const result = await setAgentSkill(id, skillId, on).catch(() => ({ ok: false as const, error: "Could not save your choice. Try again." }));
      if (!result.ok) toast.error(result.error);
      else router.refresh();
    });
  }

  const on = shown.filter((agent) => agent.on).length;

  return (
    <section aria-labelledby="skill-agents" className="space-y-2">
      <h2 id="skill-agents" className="text-base font-semibold">
        Agents ({on} of {shown.length} on)
      </h2>
      <AgentListToolbar
        searchLabel="Search agents in this skill"
        query={query}
        onQueryChange={setQuery}
        filter={filter}
        onFilterChange={setFilter}
        shown={visible.length}
        total={shown.length}
      />
      {visible.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
          <p>No agent matches{query.trim() ? ` "${query.trim()}"` : ""}{filter === "all" ? "." : " with this filter."}</p>
          <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => { setQuery(""); setFilter("all"); }}>
            Show all agents
          </Button>
        </div>
      )}
      {visible.length > 0 && (
        <ul className="divide-y rounded-xl border bg-card">
          {visible.map((agent) => (
            <li key={agent.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium wrap-anywhere">{agent.name}</span>
                  <Badge variant="outline">{agent.source}</Badge>
                  {agent.selected && <Badge variant="secondary">Selected skills</Badge>}
                </p>
                <p className="line-clamp-2 text-sm text-muted-foreground">{agent.locked ?? agent.description}</p>
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <span className="w-7 text-muted-foreground">{agent.on ? "On" : "Off"}</span>
                <Switch checked={agent.on} disabled={pending || Boolean(agent.locked)} onCheckedChange={(value) => set(agent.id, value)} aria-label={`${agent.name} in this skill`} />
              </label>
              <div className="w-24">{agent.on && <ChatButton agentId={agent.id} name={agent.name} skillId={skillId} variant="outline" className="h-11 w-full md:h-8" />}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
