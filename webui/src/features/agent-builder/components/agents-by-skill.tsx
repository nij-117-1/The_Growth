/** One skill's agents, each with a switch for this skill and a way into Chat. */
"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { setAgentSkill } from "../actions/skill-scope-actions";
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

export function AgentsBySkill({ skillId, agents }: { skillId: string; agents: SkillAgent[] }) {
  const [shown, flip] = useOptimistic(agents, (current, change: { id: string; on: boolean }) =>
    current.map((agent) => (agent.id === change.id ? { ...agent, on: change.on } : agent)),
  );
  const [pending, startTransition] = useTransition();
  const router = useRouter();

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
      <ul className="divide-y rounded-xl border bg-card">
        {agents.map((original) => {
          // Listed in the saved order, so a row does not jump while it is being switched.
          const agent = shown.find((item) => item.id === original.id) ?? original;
          return (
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
          );
        })}
      </ul>
    </section>
  );
}
