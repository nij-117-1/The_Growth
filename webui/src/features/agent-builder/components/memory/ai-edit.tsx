// src/features/agent-builder/components/memory/ai-edit.tsx
/**
 * "Edit with AI" for a shared file: say what to change, review the lines removed
 * and added, then apply or discard. Nothing is saved until Apply.
 */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveMemoryFile, suggestAiEdit } from "../../actions/memory-actions";
import { fileLabel, lineDiff } from "../../lib/memory-text";

interface AiEditProps {
  file: string;
  example: string;
  /** True while the manual editor has unsaved text, so the two edits can't clash. */
  blocked: boolean;
  onApplied: () => void;
}

const STYLE = {
  same: "text-muted-foreground",
  add: "bg-success/10 text-success",
  remove: "bg-destructive/10 text-destructive",
};
const MARK = { same: "  ", add: "+ ", remove: "- " };

export function AiEdit({ file, example, blocked, onApplied }: AiEditProps) {
  const [instruction, setInstruction] = useState("");
  const [proposal, setProposal] = useState<{ previous: string; next: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, startBusy] = useTransition();

  function suggest(event: FormEvent) {
    event.preventDefault();
    if (!instruction.trim()) return;
    startBusy(async () => {
      try {
        const result = await suggestAiEdit(file, instruction);
        setProposal(result.ok ? result : null);
        setError(result.ok ? "" : result.error);
      } catch {
        setError("Could not reach the AI. Try again.");
      }
    });
  }

  function apply() {
    if (!proposal) return;
    startBusy(async () => {
      try {
        const result = await saveMemoryFile(null, file, proposal.next, proposal.previous);
        if (!result.ok) return setError(result.error);
        setProposal(null);
        setInstruction("");
        setError("");
        toast.success(`${fileLabel(file)} updated`);
        onApplied();
      } catch {
        setError("Could not save. Try again.");
      }
    });
  }

  return (
    <section aria-label={`Edit ${fileLabel(file)} with AI`} className="space-y-2 rounded-lg border p-3">
      <form onSubmit={suggest} className="flex flex-col gap-2 md:flex-row">
        <Input value={instruction} onChange={(event) => setInstruction(event.target.value)} maxLength={1000} placeholder={example} aria-label="What should the AI change?" className="h-11 md:h-8 md:flex-1" />
        <Button type="submit" className="h-11 md:h-8" disabled={busy || blocked || !instruction.trim()}>
          {busy && !proposal ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          Edit with AI
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        {blocked ? "Save or discard your own edit first." : "Sends this file and your request to the AI model. You review the change before it is saved."}
      </p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {proposal && (
        <div className="space-y-2">
          <p role="status" className="text-sm font-medium">AI suggestion. Check it before applying.</p>
          <div tabIndex={0} className="max-h-72 overflow-y-auto rounded-md border font-mono text-xs whitespace-pre-wrap wrap-anywhere focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {lineDiff(proposal.previous, proposal.next).map((line, i) => (
              <div key={i} className={cn("px-2 py-0.5", STYLE[line.type])}>
                {line.type !== "same" && <span className="sr-only">{line.type === "add" ? "Added: " : "Removed: "}</span>}
                {MARK[line.type]}
                {line.text}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button className="h-11 max-md:flex-1 md:h-8" onClick={apply} disabled={busy || blocked}>
              {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
              Apply
            </Button>
            <Button variant="outline" className="h-11 max-md:flex-1 md:h-8" onClick={() => setProposal(null)} disabled={busy}>
              Discard
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
