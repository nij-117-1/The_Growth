/** One of the user's own agents: chat, edit, copy, delete, and choose the one chat opens with. */
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, MoreHorizontal, Pencil, Sparkles, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { relativeTime } from "@/lib/utils";
import { deletePersonalAgent, duplicatePersonalAgent, setDefaultAgent } from "../../actions/personal-actions";
import type { PersonalAgent } from "../../lib/personal-model";
import { ChatButton } from "../chat-button";
import { SkillsButton } from "../skills-button";
import { TwoTapDeleteButton } from "../two-tap-delete-button";

const ICON = "size-8";

type Action = () => Promise<{ ok: true } | { ok: false; error: string }>;

export function PersonalCard({
  agent,
  isDefault,
  lastChatAt,
}: {
  agent: PersonalAgent;
  isDefault: boolean;
  /** When the user last chatted with this agent, or null. */
  lastChatAt: string | null;
}) {
  const [pending, startTransition] = useTransition();
  // Phones keep delete in the menu. The first tap arms it, the second deletes.
  const [armed, setArmed] = useState(false);

  function run(action: Action, done: string) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: "Could not reach the server. Try again." }));
      if (result.ok) toast.success(done);
      else toast.error(result.error);
    });
  }

  const duplicate = () => run(() => duplicatePersonalAgent(agent.id), "Agent copied.");
  const toggleDefault = () =>
    run(() => setDefaultAgent(isDefault ? "" : agent.id), isDefault ? "Chat opens with the Assistant." : `Chat opens with ${agent.name}.`);
  const remove = () => run(() => deletePersonalAgent(agent.id), "Agent and its chats deleted.");

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="min-w-0 space-y-1">
        <h2 className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
          <span aria-hidden="true">{agent.avatar}</span>
          <span className="min-w-0 break-words">{agent.name}</span>
          {agent.persona && <Badge variant="secondary" className="shrink-0 font-normal">Persona</Badge>}
          {isDefault && <Badge variant="secondary" className="shrink-0">Default</Badge>}
          <Badge variant="outline" className="shrink-0 font-normal md:ml-auto">Only you</Badge>
        </h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">{agent.description || agent.systemPrompt || "No instructions."}</p>
      </div>
      <p className="mt-auto text-xs text-muted-foreground">{lastChatAt ? `You chatted ${relativeTime(lastChatAt)}` : "You have not chatted with it yet"}</p>
      <div className="flex items-center gap-1 border-t pt-3">
        <ChatButton agentId={agent.id} name={agent.name} variant="outline" className="h-11 flex-1 md:mr-auto md:h-8 md:flex-none" />
        <SkillsButton agentId={agent.id} name={agent.name} />
        <Button asChild variant="outline" className="h-11 md:h-8">
          <Link href={`/agent-builder/setup/${agent.id}`} aria-label={`Edit ${agent.name}`}>
            <Pencil aria-hidden="true" />
            Edit
          </Link>
        </Button>

        {/* Desktop: every action in reach. */}
        <div className="ml-auto flex items-center gap-1 max-md:hidden">
          <Button asChild variant="ghost" size="icon" className={ICON}>
            <Link href={`/agent-builder/setup/build?mine=${agent.id}`} aria-label={`Edit ${agent.name} as cards`} title="Edit as cards">
              <Sparkles />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className={ICON} disabled={pending} onClick={duplicate} aria-label={`Duplicate ${agent.name}`} title="Duplicate">
            <Copy />
          </Button>
          <Button variant="ghost" size="icon" className={ICON} disabled={pending} aria-pressed={isDefault} onClick={toggleDefault} aria-label={`Open chat with ${agent.name} by default`} title="Default in chat">
            <Star className={isDefault ? "fill-current" : undefined} />
          </Button>
          <TwoTapDeleteButton compact label={`${agent.name} and its chats`} busy={pending} onConfirm={remove} />
        </div>

        {/* Phones: the rest in one menu. */}
        <div className="md:hidden">
          <DropdownMenu onOpenChange={(open) => !open && setArmed(false)}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11" disabled={pending} aria-label={`More actions for ${agent.name}`}>
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-56">
              <DropdownMenuItem asChild className="min-h-11">
                <Link href={`/agent-builder/setup/build?mine=${agent.id}`}>
                  <Sparkles aria-hidden="true" />
                  Edit as cards
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={duplicate}>
                <Copy aria-hidden="true" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={toggleDefault}>
                <Star aria-hidden="true" className={isDefault ? "fill-current" : undefined} />
                {isDefault ? "Stop opening chat with this" : "Open chat with this by default"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                className="min-h-11"
                onSelect={(event) => {
                  if (armed) {
                    remove();
                    return;
                  }
                  // First tap: keep the menu open and ask for the second.
                  event.preventDefault();
                  setArmed(true);
                }}
              >
                <Trash2 aria-hidden="true" />
                {armed ? "Tap again to delete" : "Delete"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </li>
  );
}
