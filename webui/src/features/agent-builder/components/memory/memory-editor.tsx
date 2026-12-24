// src/features/agent-builder/components/memory/memory-editor.tsx
/**
 * Loads the signed-in user's memory for one agent and lets them edit and save
 * it. Used on the Memory page and in the chat dialog. Mount it with a key per
 * agent so it reloads when the agent changes.
 */
"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { VoiceTextarea } from "@/features/voice";
import { loadAgentMemory, saveAgentMemory } from "../../actions/memory-actions";

interface MemoryEditorProps {
  agentId: string;
  /** Called after a successful save. Omit on the page, where the editor stays open. */
  onDone?: () => void;
}

export function MemoryEditor({ agentId, onDone }: MemoryEditorProps) {
  const [draft, setDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, startLoading] = useTransition();
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    startLoading(async () => {
      try {
        const memory = await loadAgentMemory(agentId);
        setDraft(memory.content);
        setSaved(memory.content);
        setLoaded(true);
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "Could not load memory");
      }
    });
  }, [agentId]);

  function save() {
    startSaving(async () => {
      const result = await saveAgentMemory(agentId, draft);
      if (result.ok) {
        setSaved(draft);
        toast.success("Memory saved");
        onDone?.();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-4">
      {loadError ? (
        <p role="alert" className="text-sm text-destructive">{loadError} Close and reopen to try again.</p>
      ) : loading && !loaded ? (
        <div role="status" aria-label="Loading memory" className="flex justify-center py-8">
          <Loader2 className="animate-spin text-muted-foreground" aria-hidden="true" />
        </div>
      ) : (
        <VoiceTextarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-64 font-mono text-base md:text-sm"
          placeholder="# Memory&#10;- Name:&#10;- Preferences:"
          aria-label="Agent memory"
        />
      )}

      <DialogFooter className={onDone ? undefined : "sm:justify-between"}>
        {!onDone && (
          <Button variant="outline" className="h-11 md:h-8" onClick={() => setDraft("")} disabled={saving || !loaded}>
            Clear text
          </Button>
        )}
        <div className="flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-none">
          {onDone && (
            <Button variant="outline" className="h-11 md:h-8" onClick={onDone} disabled={saving}>
              Cancel
            </Button>
          )}
          <Button className="h-11 md:h-8" onClick={save} disabled={saving || !loaded || draft === saved}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            Save memory
          </Button>
        </div>
      </DialogFooter>
    </div>
  );
}
