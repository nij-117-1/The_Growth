/** Suggests a ready-made set of apps and agents for one skill. Nothing is added until the person presses Add. */
"use client";

import { useState } from "react";
import { Bot, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { MasterSubjectKind } from "@/features/master-subject/types";
import { cn } from "@/lib/utils";
import type { CatalogEntry } from "../lib/catalog";
import { agentKey, appKey } from "../lib/items";
import { STARTER_PACKS, suggestPack } from "../lib/starter-packs";

export interface StarterAgent {
  id: string;
  name: string;
  description: string;
}

interface Props {
  skill: { name: string; kind: MasterSubjectKind };
  /** The skill's own coach, offered with every pack. */
  coach: StarterAgent;
  agents: StarterAgent[];
  byKey: Map<string, CatalogEntry>;
  /** Keys already on the board. */
  added: string[];
  pending: boolean;
  onApply: (packId: string, keys: string[]) => void;
}

export function StarterPacks({ skill, coach, agents, byKey, added, pending, onApply }: Props) {
  const suggested = suggestPack(skill).id;
  const [packId, setPackId] = useState(suggested);
  const [skipped, setSkipped] = useState<string[]>([]);
  const pack = STARTER_PACKS.find((item) => item.id === packId)!;

  const agentItem = (agent: StarterAgent) => ({ key: agentKey(agent.id), title: agent.name, description: agent.description, icon: Bot, type: "Agent" });
  const items = [
    agentItem(coach),
    ...pack.agents.flatMap((id) => {
      const agent = agents.find((item) => item.id === id);
      return agent ? [agentItem(agent)] : [];
    }),
    ...pack.apps.flatMap((href) => {
      const entry = byKey.get(appKey(href));
      return entry ? [{ key: entry.key, title: entry.title, description: entry.description, icon: entry.icon, type: "App" }] : [];
    }),
  ];
  const chosen = items.filter((item) => !added.includes(item.key) && !skipped.includes(item.key)).map((item) => item.key);

  return (
    <div className="space-y-3 text-left">
      <div role="group" aria-label="Starter packs" className="flex flex-wrap gap-2">
        {STARTER_PACKS.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === packId} onClick={() => setPackId(item.id)} className={cn("min-h-11 rounded-lg border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9", item.id === packId ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>
            {item.name}
            {item.id === suggested && <span className="ml-1 text-xs">(suggested)</span>}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{pack.description} Untick anything you don&apos;t want. You can add or remove later.</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const on = added.includes(item.key);
          return (
            <li key={item.key}>
              <label className="flex h-full min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3">
                {on ? (
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-label="Already added" />
                ) : (
                  <Checkbox className="mt-0.5" checked={!skipped.includes(item.key)} onCheckedChange={(value) => setSkipped((list) => (value === true ? list.filter((key) => key !== item.key) : [...list, item.key]))} />
                )}
                <item.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{item.title} <span className="text-xs font-normal text-muted-foreground">{item.type}</span></span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">{item.description}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <Button className="h-11 w-full sm:w-auto" disabled={pending || chosen.length === 0} onClick={() => onApply(packId, chosen)}>
        <Plus className="size-4" aria-hidden="true" /> Add {chosen.length} to {skill.name}
      </Button>
    </div>
  );
}
