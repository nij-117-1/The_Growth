/** One of the user's own agents: chat, edit, copy, delete, and choose the one chat opens with. */
"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Copy, MessageSquare, Pencil, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deletePersonalAgent, duplicatePersonalAgent, setDefaultAgent } from "../../actions/personal-actions";
import type { PersonalAgent } from "../../lib/personal-model";
import { SkillsButton } from "../skills-button";
import { TwoTapDeleteButton } from "../two-tap-delete-button";

const ICON = "size-11 md:size-8";

export function PersonalCard({ agent, isDefault, onEdit }: { agent: PersonalAgent; isDefault: boolean; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: "Could not reach the server. Try again." }));
      if (result.ok) toast.success(done);
      else toast.error(result.error);
    });
  }

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="min-w-0 space-y-1">
        <h2 className="flex items-center gap-2 font-semibold">
          <span aria-hidden="true">{agent.avatar}</span>
          <span className="truncate">{agent.name}</span>
          {agent.persona && <Badge variant="secondary" className="shrink-0 font-normal">Persona</Badge>}
          {isDefault && <Badge variant="secondary">Default</Badge>}
          <Badge variant="outline" className="ml-auto shrink-0 font-normal">Only you</Badge>
        </h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">{agent.description || agent.systemPrompt || "No instructions."}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-1">
        <Button asChild variant="outline" className="mr-auto h-11 md:h-8">
          <Link href={`/chat/agents?agent=${agent.id}`} aria-label={`Chat with ${agent.name}`}>
            <MessageSquare aria-hidden="true" /> Chat
          </Link>
        </Button>
        <SkillsButton agentId={agent.id} name={agent.name} />
        <Button variant="ghost" size="icon" className={ICON} onClick={onEdit} aria-label={`Edit ${agent.name}`} title="Edit">
          <Pencil />
        </Button>
        <Button asChild variant="ghost" size="icon" className={ICON}>
          <Link href={`/agent-builder/setup/build?mine=${agent.id}`} aria-label={`Edit ${agent.name} as cards`} title="Edit as cards">
            <Sparkles />
          </Link>
        </Button>
        <Button variant="ghost" size="icon" className={ICON} disabled={pending} onClick={() => run(() => duplicatePersonalAgent(agent.id), "Agent copied.")} aria-label={`Duplicate ${agent.name}`} title="Duplicate">
          <Copy />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className={ICON}
          disabled={pending}
          aria-pressed={isDefault}
          onClick={() => run(() => setDefaultAgent(isDefault ? "" : agent.id), isDefault ? "Chat opens with the Assistant." : `Chat opens with ${agent.name}.`)}
          aria-label={`Open chat with ${agent.name} by default`}
          title="Default in chat"
        >
          <Star className={isDefault ? "fill-current" : undefined} />
        </Button>
        <TwoTapDeleteButton
          compact
          label={`${agent.name} and its chats`}
          busy={pending}
          onConfirm={() => run(() => deletePersonalAgent(agent.id), "Agent and its chats deleted.")}
        />
      </div>
    </li>
  );
}
