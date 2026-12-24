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
import { cn } from "@/lib/utils";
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
          className={cn(
            "min-h-64 scroll-mb-24 font-mono text-base md:text-sm",
            // Phones: the text scrolls inside the field so Save stays close.
            onDone ? "max-md:max-h-[40dvh] max-md:min-h-40" : "max-md:max-h-[55dvh]",
          )}
          placeholder="# Memory&#10;- Name:&#10;- Preferences:"
          aria-label="Agent memory"
        />
      )}

      <DialogFooter
        className={cn(
          "max-md:sticky max-md:z-10 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]",
          onDone
            ? "max-md:-bottom-4 max-md:bg-popover"
            : "sm:justify-between max-md:bottom-0 max-md:flex-row max-md:bg-card",
        )}
      >
        {!onDone && (
          <Button variant="outline" className="h-11 md:h-8" onClick={() => setDraft("")} disabled={saving || !loaded}>
            Clear text
          </Button>
        )}
        <div className={cn("flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-none", !onDone && "max-md:flex-1")}>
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
