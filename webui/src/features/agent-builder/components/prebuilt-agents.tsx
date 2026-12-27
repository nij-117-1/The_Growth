// src/features/agent-builder/components/prebuilt-agents.tsx
/** The ready-made agents, by category, each with a switch for the signed-in user. */
"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { setPrebuiltAgentAction } from "../actions/prebuilt-actions";
import { coachSubjectId } from "../lib/coach-id";
import { PREBUILT_CATEGORIES, type PrebuiltCategory } from "../prebuilt/types";
import { CoachDialog } from "./coach/coach-dialog";
import { PrebuiltSettingsDialog } from "./prebuilt-settings-dialog";
import { SkillsButton } from "./skills-button";

export interface PrebuiltCard {
  id: string;
  name: string;
  description: string;
  category: PrebuiltCategory;
  enabled: boolean;
  /** True when it can change app data, after the user approves. */
  writes: boolean;
  /** Every user has it; it can't be switched off. */
  alwaysOn: boolean;
  /** The system prompt in use: the app's, or the user's own. */
  instructions: string;
  customPrompt: boolean;
  customModel: boolean;
  /** Added to every chat after the instructions. */
  standingRules: string[];
  /** Remembers the user across chats. */
  memory: boolean;
  /** Makes one more model call after each reply. */
  keyConcepts: boolean;
  tools: { name: string; description: string; asksFirst: boolean }[];
}

/** The system prompt and tools of one agent, so a user can see what it will do. */
function Details({ agent, open, onOpenChange }: { agent: PrebuiltCard; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto sm:max-w-2xl max-md:left-0 max-md:top-0 max-md:h-[100dvh] max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none">
        <DialogHeader>
          <DialogTitle>{agent.name}</DialogTitle>
          <DialogDescription>{agent.description}</DialogDescription>
        </DialogHeader>

        <section className="space-y-2" aria-labelledby={`${agent.id}-prompt`}>
          <h3 id={`${agent.id}-prompt`} className="text-sm font-semibold">System prompt</h3>
          <pre className="max-h-[40dvh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-3 font-mono text-xs leading-relaxed">
            {agent.instructions}
          </pre>
          <p className="text-xs text-muted-foreground">Added to every chat, after the text above:</p>
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
            {agent.standingRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-2" aria-labelledby={`${agent.id}-tools`}>
          <h3 id={`${agent.id}-tools`} className="text-sm font-semibold">Tools ({agent.tools.length})</h3>
          {agent.tools.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tools. It answers from the chat only.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {agent.tools.map((tool) => (
                <li key={tool.name} className="space-y-1 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="break-all font-mono text-xs font-medium">{tool.name}</code>
                    <Badge variant={tool.asksFirst ? "outline" : "secondary"}>
                      {tool.asksFirst ? "Asks before running" : "Runs without asking"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{tool.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {agent.keyConcepts && <p className="text-sm text-muted-foreground">After each reply it makes one more call to your model to list the key concepts.</p>}
        {agent.memory && <p className="text-sm text-muted-foreground">It remembers things about you across chats. You can view and edit that memory in the chat.</p>}
      </DialogContent>
    </Dialog>
  );
}

function Card({ agent }: { agent: PrebuiltCard }) {
  const [pending, startTransition] = useTransition();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  /** "on" when the settings open because the agent is being switched on. */
  const [settings, setSettings] = useState<"on" | "edit" | null>(null);
  const subjectId = coachSubjectId(agent.id);
  const [enabled, setOptimistic] = useOptimistic(agent.enabled);

  function toggle() {
    // Turning on asks for the model and prompt first; turning off is immediate.
    if (!enabled) {
      setSettings("on");
      return;
    }
    startTransition(async () => {
      setOptimistic(false);
      const result = await setPrebuiltAgentAction(agent.id, false);
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-semibold">{agent.name}</h3>
          <p className="text-sm text-muted-foreground">{agent.description}</p>
        </div>
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
          <Switch checked={enabled} onCheckedChange={toggle} disabled={pending || agent.alwaysOn} aria-label={agent.alwaysOn ? `${agent.name} is always on` : `Use ${agent.name}`} />
        </label>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{agent.writes ? "Can make changes, asks first" : "Changes nothing"}</Badge>
          {agent.customModel && <Badge variant="secondary">Own model</Badge>}
          {agent.customPrompt && <Badge variant="secondary">Edited prompt</Badge>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-11 md:h-8" onClick={() => setDetailsOpen(true)} aria-label={`Details for ${agent.name}`}>
            Details
          </Button>
          <Button variant="outline" className="h-11 md:h-8" onClick={() => setSettings("edit")} aria-label={`Model and prompt for ${agent.name}`}>
            Settings
          </Button>
          {enabled && !subjectId && !agent.alwaysOn && <SkillsButton agentId={agent.id} name={agent.name} />}
          {subjectId && (
            <Button variant="outline" className="h-11 md:h-8" onClick={() => setEditing(true)} aria-label={`Edit ${agent.name}`}>
              Edit
            </Button>
          )}
          {enabled && (
            <Button asChild variant="ghost" className="h-11 md:h-8">
              <Link href={`/chat/agents?agent=${agent.id}`} aria-label={`Chat with ${agent.name}`}>
                <MessageSquare aria-hidden="true" /> Chat
              </Link>
            </Button>
          )}
        </div>
      </div>
      <PrebuiltSettingsDialog id={agent.id} name={agent.name} turnOn={settings === "on"} open={settings !== null} onOpenChange={(open) => !open && setSettings(null)} />
      <Details agent={agent} open={detailsOpen} onOpenChange={setDetailsOpen} />
      {subjectId && <CoachDialog subjectId={subjectId} open={editing} onOpenChange={setEditing} />}
    </li>
  );
}

export function PrebuiltAgents({ agents }: { agents: PrebuiltCard[] }) {
  return (
    <section aria-labelledby="prebuilt-heading" className="space-y-4">
      <div className="space-y-1">
        <h2 id="prebuilt-heading" className="text-lg font-semibold">Prebuilt agents</h2>
        <p className="text-sm text-muted-foreground">
          All start on in Chat. Switch off the ones you do not want. They use your own AI model, and what you type and the app data they read are sent to it.
        </p>
      </div>
      {PREBUILT_CATEGORIES.map((category) => {
        const items = agents.filter((agent) => agent.category === category);
        if (items.length === 0) return null;
        return (
          <div key={category} className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">{category}</h3>
            <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {items.map((agent) => (
                <Card key={agent.id} agent={agent} />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
