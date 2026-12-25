// src/features/agent-builder/components/personal/personal-agents.tsx
/** The user's own agents: create, edit, copy, delete, and choose the one chat opens with. */
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, MessageSquare, Pencil, Plus, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { deletePersonalAgent, duplicatePersonalAgent, savePersonalAgent, setDefaultAgent } from "../../actions/personal-actions";
import type { PersonalAgent } from "../../lib/personal-model";
import { TwoTapDeleteButton } from "../two-tap-delete-button";
import { PersonalEditorDialog } from "./personal-editor-dialog";

interface PersonalAgentsProps {
  agents: PersonalAgent[];
  defaultAgentId: string;
  /** Opens this agent's editor on arrival, for the "Edit agent" link in chat. */
  editId?: string;
}

const ICON = "size-11 md:size-8";

export function PersonalAgents({ agents, defaultAgentId, editId }: PersonalAgentsProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<PersonalAgent | "new" | null>(() => agents.find((agent) => agent.id === editId) ?? null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, done: string) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: "Could not reach the server. Try again." }));
      if (result.ok) toast.success(done);
      else toast.error(result.error);
    });
  }

  function close() {
    setEditing(null);
    if (editId) router.replace("/agent-builder/setup", { scroll: false });
  }

  return (
    <section aria-labelledby="personal-heading" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 id="personal-heading" className="text-lg font-semibold">Your own agents</h2>
          <p className="text-sm text-muted-foreground">Your instructions and model settings, for chat only. Nobody else can see them.</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="secondary" className="h-11 md:h-9">
            <Link href="/agent-builder/setup/build">
              <Sparkles aria-hidden="true" /> Build with AI
            </Link>
          </Button>
          <Button className="h-11 md:h-9" onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" /> New agent
          </Button>
        </div>
      </div>

      {agents.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          None yet. Make one for a way of replying you want to reuse, such as a patient maths tutor or a strict editor.
        </p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {agents.map((agent) => {
            const isDefault = agent.id === defaultAgentId;
            return (
              <li key={agent.id} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
                <div className="min-w-0 space-y-1">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <span aria-hidden="true">{agent.avatar}</span>
                    <span className="truncate">{agent.name}</span>
                    {isDefault && <Badge variant="secondary">Default</Badge>}
                  </h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{agent.description || agent.systemPrompt || "No instructions."}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-1">
                  <Button asChild variant="outline" className="mr-auto h-11 md:h-8">
                    <Link href={`/chat/agents?agent=${agent.id}`} aria-label={`Chat with ${agent.name}`}>
                      <MessageSquare aria-hidden="true" /> Chat
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" className={ICON} onClick={() => setEditing(agent)} aria-label={`Edit ${agent.name}`} title="Edit">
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
          })}
        </ul>
      )}

      {editing !== null && (
        <PersonalEditorDialog
          key={editing === "new" ? "new" : editing.id}
          persona={editing === "new" ? null : editing}
          onCancel={close}
          onSave={async (draft) => {
            const result = await savePersonalAgent(editing === "new" ? null : editing.id, draft).catch(() => ({
              ok: false as const,
              error: "Could not reach the server. Try again.",
            }));
            if (!result.ok) return result.error;
            toast.success(editing === "new" ? "Agent created." : "Agent saved.");
            close();
            return null;
          }}
        />
      )}
    </section>
  );
}
