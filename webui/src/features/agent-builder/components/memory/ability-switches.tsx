/** The three per-agent switches: memory, profile and noticeboard, and where memory is kept. */
"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { MemoryScope } from "./memory-scope";
import { setAgentAbility, setAgentMemoryScope } from "../../actions/memory-actions";
import { ABILITIES, type Abilities, type Ability } from "../../lib/memory-text";

const TEXT: Record<Ability, { label: string; help: string }> = {
  memory: { label: "Enable memory", help: "The agent keeps its own notes about you." },
  profile: { label: "Enable profile", help: "The agent reads your shared profile and the skill's subject.md." },
  dashboard: { label: "Enable noticeboard", help: "The agent reads and adds items on your noticeboard." },
};

interface AbilitySwitchesProps {
  agentId: string;
  allowed: Abilities;
  on: Abilities;
  onChanged: (ability: Ability, on: boolean) => void;
  /** Left out for a skill coach, which only has its own skill. */
  everywhere?: boolean;
  onScopeChanged: () => void;
  /** Asked first, because changing it loads other files. False keeps things as they are. */
  beforeScopeChange: () => boolean;
}

export function AbilitySwitches({ agentId, allowed, on, onChanged, everywhere, onScopeChanged, beforeScopeChange }: AbilitySwitchesProps) {
  const [pending, setPending] = useState<{ ability: Ability; value: boolean } | null>(null);
  const [busy, startBusy] = useTransition();

  function toggle(ability: Ability, value: boolean) {
    setPending({ ability, value });
    startBusy(async () => {
      try {
        const result = await setAgentAbility(agentId, ability, value);
        if (result.ok) onChanged(ability, value);
        else toast.error(result.error);
      } catch {
        toast.error("Could not save the switch. Try again.");
      }
      setPending(null);
    });
  }

  function changeScope(value: boolean) {
    if (!beforeScopeChange()) return;
    startBusy(async () => {
      try {
        const result = await setAgentMemoryScope(agentId, value);
        if (result.ok) onScopeChanged();
        else toast.error(result.error);
      } catch {
        toast.error("Could not save your choice. Try again.");
      }
    });
  }

  return (
    <div className="space-y-2">
    <div className="divide-y rounded-lg border">
      {ABILITIES.map((ability) => (
        <label key={ability} className="flex min-h-11 items-center justify-between gap-3 px-3 py-2">
          <span className="min-w-0">
            <span className="block text-sm font-medium">{TEXT[ability].label}</span>
            <span className="block text-xs text-muted-foreground">
              {allowed[ability] ? TEXT[ability].help : "The admin has not allowed this in the agent's setup."}
            </span>
          </span>
          <Switch
            checked={pending?.ability === ability ? pending.value : on[ability]}
            onCheckedChange={(value) => toggle(ability, value)}
            disabled={!allowed[ability] || busy}
          />
        </label>
      ))}
    </div>
    {everywhere !== undefined && on.memory && <MemoryScope name={`scope-${agentId}`} everywhere={everywhere} disabled={busy} onChange={changeScope} />}
    </div>
  );
}
