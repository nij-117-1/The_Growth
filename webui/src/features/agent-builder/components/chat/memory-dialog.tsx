// src/features/agent-builder/components/chat/memory-dialog.tsx
/**
 * Dialog on the chat page with this agent's memory, profile and dashboard switches
 * and its MEMORY.md editor. An unsaved edit is kept if the browser's back button closes it.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { INDEX_FILE } from "../../lib/memory-text";
import { AbilitySwitches } from "../memory/ability-switches";
import { MemoryFileEditor } from "../memory/memory-file-editor";
import { useAgentMemory } from "../memory/use-agent-memory";
import { confirmDiscard, useUnsavedWarning, type Draft } from "../memory/use-unsaved-warning";

interface MemoryDialogProps {
  agentId: string;
  agentName: string;
  /** The user's own agent, whose settings they can open from here. */
  personal?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MemoryDialog({ agentId, agentName, personal, open, onOpenChange }: MemoryDialogProps) {
  const { data, setData, error, reload } = useAgentMemory(agentId, open);
  const [draft, setDraft] = useState<Draft | null>(null);
  useUnsavedWarning(draft);
  const index = data?.files.find((file) => file.path === INDEX_FILE);

  function changeOpen(next: boolean) {
    if (!next) {
      if (!confirmDiscard(draft)) return;
      setDraft(null);
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {/* A full screen on phones: there is an editor inside, and the keyboard takes half the height. */}
      <DialogContent className="max-h-[100svh] overflow-y-auto sm:max-w-xl max-md:left-0 max-md:top-0 max-md:h-[100dvh] max-md:max-h-[100dvh] max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:content-start max-md:rounded-none max-md:pb-[max(1rem,env(safe-area-inset-bottom))] max-md:pt-[max(1rem,env(safe-area-inset-top))]">
        <DialogHeader className="max-md:pr-12">
          <DialogTitle>Memory for {agentName}</DialogTitle>
          <DialogDescription>
            What {agentName} may remember and read about you. It is sent to the AI model, and the agent may update it during chats.
          </DialogDescription>
        </DialogHeader>
          <>
            {error ? (
              <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                <span>{error}</span>
                <Button variant="outline" size="sm" className="h-11 md:h-7" onClick={reload}>Try again</Button>
              </div>
            ) : !data ? (
              <div role="status" aria-label="Loading memory" className="flex justify-center py-8">
                <Loader2 className="animate-spin text-muted-foreground" aria-hidden="true" />
              </div>
            ) : !data.allowed.memory && !data.allowed.profile && !data.allowed.dashboard ? (
              <p className="text-sm text-muted-foreground">
                Memory is off for this agent.{" "}
                {personal && (
                  <Link href={`/agent-builder/setup/${agentId}`} className="font-medium text-primary underline underline-offset-4">
                    Turn it on in its settings
                  </Link>
                )}
              </p>
            ) : (
              <>
                <AbilitySwitches
                  agentId={agentId}
                  allowed={data.allowed}
                  on={data.on}
                  onChanged={(ability, value) => setData((current) => current && { ...current, on: { ...current.on, [ability]: value } })}
                  everywhere={data.everywhere}
                  beforeScopeChange={() => confirmDiscard(draft)}
                  onScopeChanged={() => {
                    setDraft(null);
                    reload();
                  }}
                />
                {index && (
                  <MemoryFileEditor
                    agentId={agentId}
                    path={INDEX_FILE}
                    saved={index.content}
                    draft={draft}
                    onDraftChange={setDraft}
                    onSaved={() => {
                      reload();
                      onOpenChange(false);
                    }}
                    onReload={reload}
                    placeholder={"# Memory\n- Name:\n- Preferences:"}
                    inDialog
                  />
                )}
              </>
            )}
            <Link
              href={`/agent-builder/memory?agent=${encodeURIComponent(agentId)}`}
              onClick={(event) => {
                if (!confirmDiscard(draft)) event.preventDefault();
              }}
              className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline md:min-h-0"
            >
              View and edit all files this agent can access
            </Link>
          </>
      </DialogContent>
    </Dialog>
  );
}
